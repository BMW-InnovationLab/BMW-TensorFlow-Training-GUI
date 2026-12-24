import os
import signal
import subprocess
import sys
import threading

from object_detection.utils.config_util import get_configs_from_pipeline_file

from application.paths.services.path_service import PathService
from domain.exceptions.tensorflow_exception import BatchSizeNotDivisible, TrainingAlreadyRunning
from domain.models.hyper_parameter_information import HyperParameterInformation
from domain.models.paths import Paths
from domain.services.contract.abstract_training_job_service import AbstractTrainingJobService
from shared.helpers.export_folders import check_export_folders


class TrainingJobService(AbstractTrainingJobService):
    """
     A class used to run a training in the background

     Attributes
    ----------
    path : Paths
        DTO containing all necessary paths

    Methods
    -------
    check_not_running() -> None
        raise an error while a training is running, it still needs its dataset and configuration

    start(hyper_params: HyperParameterInformation, with_evaluation: bool) -> None
        start training_job.py, its output appears in the logs of the container
    """

    def __init__(self, path: PathService):
        self.path: Paths = path.get_paths()
        self.process: subprocess.Popen = None

    def check_not_running(self) -> None:
        if self.process is not None and self.process.poll() is None:
            raise TrainingAlreadyRunning()

    def _check_batch_size(self) -> None:
        # every gpu gets the same share of a batch
        gpus: int = len(os.environ.get('CUDA_VISIBLE_DEVICES', '').split(','))
        if gpus > 1:
            configuration = get_configs_from_pipeline_file(os.path.join(self.path.model_dir, 'pipeline.config'))
            batch_size: int = configuration['train_config'].batch_size
            if batch_size % gpus != 0:
                raise BatchSizeNotDivisible(batch_size=batch_size, gpus=gpus)

    def start(self, hyper_params: HyperParameterInformation, with_evaluation: bool) -> None:
        self.check_not_running()
        self._check_batch_size()
        check_export_folders(path=self.path, network=hyper_params.network_architecture, name=hyper_params.name)
        self.process = subprocess.Popen([sys.executable, '-m', 'training_job', str(with_evaluation),
                                         hyper_params.model_dump_json()])
        threading.Thread(target=self._report_failure, args=(self.process,), daemon=True).start()

    @staticmethod
    def _report_failure(process: subprocess.Popen) -> None:
        # a killed process cannot write the reason into the logs itself
        exit_code: int = process.wait()
        if exit_code == -signal.SIGKILL:
            print("Training Failed: the process was killed, most likely the machine ran out of memory", flush=True)
        elif exit_code != 0:
            print(f"Training Failed: the process ended with exit code {exit_code}", flush=True)
