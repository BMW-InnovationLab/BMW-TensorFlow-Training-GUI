import os
import threading
import time
from typing import Dict, List, Tuple

from docker.errors import NotFound

from application.paths.services.path_service import PathService
from shared.helpers.alias_provider_sql import add_alias, delete_alias, delete_tensorboard_mapping, get_alias_from_name, \
    get_name_from_alias, register_tensorboard_mapping
from domain.models.container_settings import ContainerSettings
from domain.services.contract.abstract_job_management_service import AbstractJobManagementService
from domain.models.container_info import ContainerInfo
from shared.helpers.nvidia_smi import get_gpu_uuids
from shared.helpers.path_validator import safe_join, validate_name
from shared.helpers.slugified_name_creator import create_slugified_name
from application.docker.services.DockerClientService import DockerClientService
from domain.models.paths import Paths
from domain.exceptions.job_exception import ContainerNotFound
from domain.exceptions.job_exception import JobNotStarted


# noinspection PyCompatibility
class JobManagementService(AbstractJobManagementService):
    lock = threading.Lock()

    def __init__(self, path: PathService, docker_client: DockerClientService):
        self.path: Paths = path.get_paths()
        self.client: DockerClientService = docker_client.client

    def _struct_volumes(self, container_settings: ContainerSettings) -> Dict[str, Dict[str, str]]:
        # docker creates missing bind mount sources and follows symlinks, so only accept an existing folder
        dataset_folder: str = safe_join(self.path.dataset_folder, container_settings.dataset_path)
        if os.path.islink(dataset_folder) or not os.path.isdir(dataset_folder):
            raise JobNotStarted(additional_message="Dataset not found ", container_name=container_settings.name)
        dataset_path: str = safe_join(self.path.dataset_folder_on_host, container_settings.dataset_path)
        api_folder: str = self.path.api_folder
        volumes: Dict[str, Dict[str, str]] = {dataset_path: {'bind': '/dataset', 'mode': 'ro'},
            api_folder: {'bind': '/training_api', 'mode': 'ro'},
            self.path.checkpoints_folder_on_host: {'bind': '/checkpoints', 'mode': 'rw'},
            self.path.inference_api_models_folder: {'bind': '/inference_api/models', 'mode': 'rw'},
            self.path.tensorboards_folder_on_host: {'bind': '/tensorboards', 'mode': 'rw'}}
        return volumes

    def _struct_ports(self, container_settings: ContainerSettings) -> Dict[str, Tuple[str, int]]:
        # the training api and tensorboard have no authentication, never publish them on the network
        ports: Dict[str, Tuple[str, int]] = {'6006/tcp': ('127.0.0.1', container_settings.tensorboard_port),
                                             '5252/tcp': ('127.0.0.1', container_settings.api_port)}
        return ports

    def _run_container(self, name: str, ports: Dict[str, Tuple[str, int]], volumes: Dict, **options):
        # not containers.run(), it would try to pull a missing image and report the refused pull instead
        container = self.client.containers.create(self.path.image_name, name=name, auto_remove=True, ports=ports,
                                                  volumes=volumes, network=self.path.jobs_network, tty=True,
                                                  stdin_open=True, detach=True,
                                                  security_opt=['no-new-privileges:true'],
                                                  # the owner of the mounted folders, see run_cpu.yml
                                                  user=f'{os.getuid()}:{os.getgid()}',
                                                  cap_drop=['ALL'], **options)
        container.start()
        return container

    def start_container(self, container_settings: ContainerSettings) -> None:

        validate_name(container_settings.name)
        volumes: Dict[str, Dict[str, str]] = self._struct_volumes(container_settings=container_settings)
        ports: Dict[str, Tuple[str, int]] = self._struct_ports(container_settings=container_settings)
        string_gpus: List[str] = [str(gpu) for gpu in container_settings.gpus]
        slugified_name: str = create_slugified_name(container_settings.name)

        with self.lock:
            if any(get_alias_from_name(container.name) == container_settings.name
                   for container in self.client.containers.list(ignore_removed=True)):
                raise JobNotStarted(additional_message="A job with this name is already running ",
                                    container_name=container_settings.name)

            gpus_string: str = None
            if self.path.image_name.endswith('cpu') and string_gpus[0] == "-1":
                container_name: str = "object_detection_CPU_" + slugified_name
            else:
                try:
                    gpus_string: str = get_gpu_uuids(string_gpus)
                except Exception as e:
                    raise JobNotStarted(additional_message=e.__str__(), container_name=container_settings.name)
                container_name: str = "object_detection_GPU_" + str("_".join(string_gpus)) + "_" + slugified_name

            try:
                gpu_options: Dict = {} if gpus_string is None else {
                    'runtime': 'nvidia',
                    # Docker Desktop shows every gpu to the container, with CUDA_VISIBLE_DEVICES tensorflow
                    # only uses the chosen ones
                    'environment': {'NVIDIA_VISIBLE_DEVICES': gpus_string, 'CUDA_VISIBLE_DEVICES': gpus_string}}
                container = self._run_container(name=container_name, ports=ports, volumes=volumes, **gpu_options)
                try:
                    add_alias(name=container_name, alias=container_settings.name,
                              model=container_settings.network_architecture,
                              author=container_settings.author, dataset=container_settings.dataset_path)
                    register_tensorboard_mapping(container_settings.name, container_settings.tensorboard_port)
                except Exception:
                    container.kill()
                    raise
            except Exception as e:
                raise JobNotStarted(additional_message=e.__str__())
        time.sleep(12)
        self._check_still_running(container, container_settings.name)

    def _check_still_running(self, container, alias: str) -> None:
        try:
            container.reload()
            if container.status == 'running':
                return
        except NotFound:
            pass
        with self.lock:
            # the job may have been stopped and started again in the meantime
            if container.name not in [running.name for running in self.client.containers.list(ignore_removed=True)]:
                delete_alias(alias)
                self._release_port(alias)
        raise JobNotStarted(additional_message="The training container stopped while it was starting ",
                            container_name=alias)

    def _release_port(self, alias: str) -> None:
        # without an exported tensorboard nothing is left that needs the port
        if not os.path.isdir(safe_join(self.path.tensorboards_path, alias)):
            delete_tensorboard_mapping(alias)

    def stop_container(self, container_info: ContainerInfo) -> None:

        for container in self.client.containers.list(ignore_removed=True):
            if container.name == get_name_from_alias(container_info.name):
                container.kill()
                delete_alias(container_info.name)
                self._release_port(container_info.name)
                return
        raise ContainerNotFound(additional_message="Job Not Killed ", container_name=container_info.name)
