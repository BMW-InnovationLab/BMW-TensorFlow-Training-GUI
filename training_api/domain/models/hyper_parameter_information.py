from typing import Annotated, Optional

from pydantic import AfterValidator, BaseModel, Field

from shared.helpers.name_validator import FolderName


def round_to_hundreds(steps: int) -> int:
    # the Object Detection API always trains 100 steps at once
    return max(round(steps / 100) * 100, 100)


class HyperParameterInformation(BaseModel):
    """
        A class  used to store the user requested hyper parameter
    """
    num_classes: Optional[Annotated[int, Field(gt=0)]] = None
    batch_size: Optional[Annotated[int, Field(gt=0)]] = None
    learning_rate: Optional[Annotated[float, Field(gt=0, allow_inf_nan=False)]] = None
    checkpoint_name: Optional[FolderName] = None
    width: Optional[int] = None
    height: Optional[int] = None
    network_architecture: FolderName
    training_steps: Annotated[int, Field(gt=0), AfterValidator(round_to_hundreds)]
    eval_steps: int
    allow_growth: bool
    name: FolderName
