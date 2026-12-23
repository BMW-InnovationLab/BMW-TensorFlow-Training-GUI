from pydantic import BaseModel, conint
from typing import List


class ContainerSettings(BaseModel):
    name: str
    network_architecture: str
    dataset_path: str
    gpus: List[int]
    tensorboard_port: conint(ge=1024, le=65535)
    api_port: conint(ge=1024, le=65535)
    author: str
