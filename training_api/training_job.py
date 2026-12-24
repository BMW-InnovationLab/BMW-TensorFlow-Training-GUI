"""
Runs one training and exports the model, started by the TrainingJobService:

    python -m training_job <with_evaluation> <hyper parameters as json>

Every training gets its own process because TensorFlow only releases the GPU memory when the process ends.
"""
import os
import shutil
import sys

from containers import Manager, Services
from domain.models.hyper_parameter_information import HyperParameterInformation
from domain.models.network_information import NetworkInformation
from domain.models.paths import Paths


def remove_previous_training(path: Paths) -> None:
    # a training resumes from the checkpoints it finds, after a finished training it would do nothing
    shutil.rmtree(path.export_dir, ignore_errors=True)
    for entry in os.scandir(path.model_dir):
        if entry.is_dir():
            shutil.rmtree(entry.path)
        elif entry.name != 'pipeline.config':
            os.remove(entry.path)


def run(with_evaluation: bool, hyper_params: HyperParameterInformation) -> None:
    remove_previous_training(Services.path_provider().get_paths())
    # before the evaluation starts in parallel, tensorflow does not allow it after the first use of a gpu
    Services.model_trainer_service().configure_memory_growth(allow_growth=hyper_params.allow_growth)
    if with_evaluation:
        Manager.train_eval_continuously_manager().train_eval_continuously(hyper_params=hyper_params)
    else:
        Services.model_trainer_service().train(hyper_params=hyper_params)
    Manager.export_manager().save_trained_model(
        network_info=NetworkInformation(network_architecture=hyper_params.network_architecture,
                                        model_name=hyper_params.name))


if __name__ == '__main__':
    run(with_evaluation=sys.argv[1] == 'True',
        hyper_params=HyperParameterInformation.model_validate_json(sys.argv[2]))
