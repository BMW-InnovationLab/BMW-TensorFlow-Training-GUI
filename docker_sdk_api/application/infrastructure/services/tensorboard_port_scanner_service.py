import os
import threading

from application.docker.services.DockerClientService import DockerClientService
from application.paths.services.path_service import PathService
from domain.exceptions.application_error import ApplicationError
from domain.exceptions.dataset_exception import DataNotFound
from domain.exceptions.infrastructure_exception import ContainerNotFound
from domain.models.container_info import ContainerInfo
from domain.models.paths import Paths
from domain.models.tensorboard_port import TensorboardPort
from domain.services.contract.abstract_tensorboard_port_scanner_service import AbstractTensorboardPortScannerService
from application.infrastructure.services.port_scanner_service import PortScannerService
from shared.helpers.alias_provider_sql import get_name_from_alias, get_tensorboard_port_from_name, \
    register_tensorboard_mapping
from shared.helpers.job_ports import JOB_PORTS
from shared.helpers.path_validator import safe_join


class TensorboardPortScannerService(AbstractTensorboardPortScannerService):
    lock = threading.Lock()

    def __init__(self, path: PathService, docker_client: DockerClientService):
        self.path: Paths = path.get_paths()
        self.client: DockerClientService = docker_client.client

    def get_tensorboard_port(self, container_info: ContainerInfo) -> TensorboardPort:
        tensorboard_port: int = None
        api_port: int = None
        try:
            for container in self.client.containers.list(ignore_removed=True):
                if (container.name == get_name_from_alias(container_info.name)):
                    tensorboard_port = int(container.ports['6006/tcp'][0]['HostPort'])
                    api_port = int(container.ports['5252/tcp'][0]['HostPort'])
            return TensorboardPort(tensorboard_port=tensorboard_port, api_port=api_port)
        except Exception:
            raise ContainerNotFound(container_name=container_info.name)

    def get_archived_tensorboard_port(self, container_info: ContainerInfo) -> int:
        try:
            with self.lock:
                tensorboard_port: int = get_tensorboard_port_from_name(container_info.name)
                if tensorboard_port not in JOB_PORTS:
                    if not os.path.isdir(safe_join(self.path.tensorboards_path, container_info.name)):
                        raise ApplicationError("This job has no tensorboard")
                    # the port is unknown or was chosen before the port range was introduced
                    used_ports = PortScannerService().get_used_ports()
                    tensorboard_port = next(port for port in JOB_PORTS if str(port) not in used_ports)
                    register_tensorboard_mapping(container_info.name, tensorboard_port)
                return tensorboard_port
        except ApplicationError:
            raise
        except Exception as e:
            raise DataNotFound(additional_message=e.__str__(), column_name="name", table_name="tensorboardTable")
