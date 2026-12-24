from abc import ABC, abstractmethod

from domain.models.hyper_parameter_information import HyperParameterInformation


class AbstractTrainingJobService(ABC):

    @abstractmethod
    def start(self, hyper_params: HyperParameterInformation, with_evaluation: bool) -> None: pass
