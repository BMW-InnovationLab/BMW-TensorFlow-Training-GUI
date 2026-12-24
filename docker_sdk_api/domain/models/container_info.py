from typing import Optional

from pydantic import BaseModel


class ContainerInfo(BaseModel):
    name: str
    model: Optional[str] = None
    dataset: Optional[str] = None
    author: Optional[str] = None
