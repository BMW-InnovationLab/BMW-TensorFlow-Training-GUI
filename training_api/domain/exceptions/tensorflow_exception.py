from domain.exceptions.application_error import ApplicationError


class TensorflowInternalError(ApplicationError):
    def __init__(self, additional_message: str = ''):
        super().__init__('Tensorflow Internal Error ', additional_message)


class TrainingAlreadyRunning(ApplicationError):
    def __init__(self, additional_message: str = ''):
        super().__init__('A training is already running in this container ', additional_message)


class BatchSizeNotDivisible(ApplicationError):
    def __init__(self, additional_message: str = '', batch_size: int = 0, gpus: int = 0):
        super().__init__('The batch size {} is not divisible by the number of GPUs ({}) '.format(batch_size, gpus),
                         additional_message)
