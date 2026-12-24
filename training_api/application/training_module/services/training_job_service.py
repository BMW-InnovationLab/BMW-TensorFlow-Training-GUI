import signal
import subprocess
import sys
import threading

from application.paths.services.path_service import PathService
from domain.exceptions.tensorflow_exception import TrainingAlreadyRunning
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
    start(hyper_params: HyperParameterInformation, with_evaluation: bool) -> None
        start training_job.py, its output appears in the logs of the container
    """

    def __init__(self, path: PathService):
        self.path: Paths = path.get_paths()
        self.process: subprocess.Popen = None

    def start(self, hyper_params: HyperParameterInformation, with_evaluation: bool) -> None:
        if self.process is not None and self.process.poll() is None:
            raise TrainingAlreadyRunning()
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
