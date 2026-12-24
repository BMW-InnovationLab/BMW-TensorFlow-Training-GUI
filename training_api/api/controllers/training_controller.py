from fastapi import APIRouter, HTTPException
from containers import Services
from domain.exceptions.application_error import ApplicationError
from domain.models.api_response import ApiResponse
from domain.models.hyper_parameter_information import HyperParameterInformation

training_job_service = Services.training_job_service()
router = APIRouter()


def _start_training(hyper_params: HyperParameterInformation, with_evaluation: bool) -> ApiResponse:
    try:
        training_job_service.start(hyper_params=hyper_params, with_evaluation=with_evaluation)
        return ApiResponse(success=True)
    except ApplicationError as e:
        print(e.__str__())
        raise HTTPException(status_code=400, detail=e.__str__())
    except Exception as e:
        raise HTTPException(status_code=500, detail=e.__str__())


"""
Starts the training in the background and export the resulting model

Parameters
----------
hyper_params: HyperParameterInformation
                object of type HyperParameterInformation containing the hyper parameters for the training

Returns
-------
str
    Success Message
"""


@router.post('/')
async def start_training(hyper_params: HyperParameterInformation):
    return _start_training(hyper_params=hyper_params, with_evaluation=False)


"""
Starts the training and evaluation in the background and export the resulting model

Parameters
----------
hyper_params: HyperParameterInformation
                object of type HyperParameterInformation containing the hyper parameters for the training

Returns
-------
str
    Success Message
"""


@router.post('/eval')
async def start_eval(hyper_params: HyperParameterInformation):
    return _start_training(hyper_params=hyper_params, with_evaluation=True)
