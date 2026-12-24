import os
import shutil

from application.paths.services.path_service import PathService
from domain.exceptions.export_exception import PathNotFound
from domain.models.network_information import NetworkInformation
from domain.models.paths import Paths
from domain.services.contract.abstract_tensorboard_export_service import AbstractTensorboardExportService


class TensorboardExportService(AbstractTensorboardExportService):
    """
     A class used to save tensorboard to tensorboard directory

    ...

     Attributes
    ----------
    path : Paths
        DTO containing all necessary paths

    Methods
    -------
    save_tensorboard( network_info: NetworkInformation) -> None
        save the trained model's tensorboard to tensorboard directory to be used when the model training is done
    """

    def __init__(self, path: PathService):
        self.path: Paths = path.get_paths()

    def save_tensorboard(self, network_info: NetworkInformation) -> None:
        model_tensorboard: str = os.path.join(self.path.tensorboards_dir, network_info.model_name)
        model_tensorboard_export_dir: str = self.path.log_dir
        try:
            if os.path.exists(model_tensorboard) and os.path.isdir(model_tensorboard):
                shutil.rmtree(model_tensorboard)

            # there are no eval logs after a training without evaluation
            for logs in ("eval", "train"):
                logs_dir: str = os.path.join(model_tensorboard_export_dir, logs)
                if os.path.isdir(logs_dir):
                    shutil.copytree(logs_dir, os.path.join(model_tensorboard, logs))
        except Exception as e:
            raise PathNotFound(additional_message=e.__str__(), path=model_tensorboard_export_dir)
