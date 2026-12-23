from typing import List

from pydantic import BaseModel, Field

from shared.helpers.job_ports import FIRST_JOB_PORT, LAST_JOB_PORT


class ContainerSettings(BaseModel):
    name: str
    network_architecture: str
    dataset_path: str
    gpus: List[int] = Field(min_length=1)
    tensorboard_port: int = Field(ge=FIRST_JOB_PORT, le=LAST_JOB_PORT)
    api_port: int = Field(ge=FIRST_JOB_PORT, le=LAST_JOB_PORT)
    author: str
