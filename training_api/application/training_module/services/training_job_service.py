import subprocess
import sys

from domain.exceptions.tensorflow_exception import TrainingAlreadyRunning
from domain.models.hyper_parameter_information import HyperParameterInformation
from domain.services.contract.abstract_training_job_service import AbstractTrainingJobService


class TrainingJobService(AbstractTrainingJobService):
    """
     A class used to run a training in the background

    Methods
    -------
    start(hyper_params: HyperParameterInformation, with_evaluation: bool) -> None
        start training_job.py, its output appears in the logs of the container
    """

    def __init__(self):
        self.process: subprocess.Popen = None

    def start(self, hyper_params: HyperParameterInformation, with_evaluation: bool) -> None:
        if self.process is not None and self.process.poll() is None:
            raise TrainingAlreadyRunning()
        self.process = subprocess.Popen([sys.executable, '-m', 'training_job', str(with_evaluation),
                                         hyper_params.model_dump_json()])
