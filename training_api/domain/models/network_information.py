from typing import Optional

from pydantic import BaseModel

from shared.helpers.name_validator import FolderName


class NetworkInformation(BaseModel):
    """
        A class  used to store network architecture and model name
    """
    network_architecture: FolderName
    model_name: Optional[FolderName] = None
