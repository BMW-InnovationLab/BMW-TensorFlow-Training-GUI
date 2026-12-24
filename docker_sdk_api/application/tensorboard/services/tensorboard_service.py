import os
import shutil
import subprocess
import threading
from typing import Dict, List

from application.paths.services.path_service import PathService
from domain.exceptions.tensorboard_exception import *
from domain.models.container_info import ContainerInfo
from domain.models.paths import Paths
from domain.services.contract.abstract_tensorboard_service import AbstractTensorboardService
from shared.helpers.alias_provider_sql import get_tensorboard_port_from_name, delete_tensorboard_mapping
from shared.helpers.path_validator import safe_join


class TensorboardService(AbstractTensorboardService):
    """
     A class used to manage tensorboard
    ...

     Attributes
    ----------
    path : Paths
        DTO containing all necessary paths
    processes : Dict[str, subprocess.Popen]
        running tensorboards by job name, shared by all instances of this service

    Methods
    -------
    tensorboard_start(container_info: ContainerInfo) -> None
        start tensorboard using subprocess and keep track of the process
    tensorboard_stop(container_info: ContainerInfo) -> None
        kill tensorboard process
    tensorboard_delete(container_info: ContainerInfo) -> None
        delete tensorboard directory and mapping from DB

    """

    processes: Dict[str, subprocess.Popen] = {}
    lock = threading.Lock()

    def __init__(self, path: PathService):
        self.path: Paths = path.get_paths()

    def tensorboard_start(self, container_info: ContainerInfo) -> None:
        log_dir: str = safe_join(self.path.tensorboards_path, container_info.name)
        port: int = get_tensorboard_port_from_name(container_info.name)
        if port is None:
            raise TensorboardProcessNotStarted(additional_message="No tensorboard port known for " + container_info.name)
        command: List[str] = ["tensorboard", "--host", "127.0.0.1", "--logdir", log_dir, "--port", str(port)]

        try:
            with self.lock:
                self._kill(container_info.name)
                self.processes[container_info.name] = subprocess.Popen(command, stdout=subprocess.DEVNULL,
                                                                       stderr=subprocess.DEVNULL)
        except Exception as e:
            raise TensorboardProcessNotStarted(additional_message=e.__str__())

    def tensorboard_stop(self, container_info: ContainerInfo) -> None:
        with self.lock:
            self._kill(container_info.name)

    def _kill(self, name: str) -> None:
        process: subprocess.Popen = self.processes.pop(name, None)
        if process is not None:
            process.kill()
            process.wait()

    def tensorboard_delete(self, container_info: ContainerInfo) -> None:
        log_dir: str = safe_join(self.path.tensorboards_path, container_info.name)
        try:
            self.tensorboard_stop(container_info)
            shutil.rmtree(log_dir)
            delete_tensorboard_mapping(container_info.name)
        except OSError as e:
            print(e)
            raise TensorboardPathNotFound(additional_message=e.__str__(), tensorboard_path=log_dir)
