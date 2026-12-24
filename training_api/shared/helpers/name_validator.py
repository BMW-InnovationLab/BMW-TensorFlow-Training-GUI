import os
from typing import Annotated

from pydantic import AfterValidator


def validate_name(name: str) -> str:
    """
    Names sent by a client are used as folder names in the mounted folders, some of which are deleted and replaced.
    Only accept a single path component so that a name can never point outside its parent folder.
    """
    if not name or name in (os.curdir, os.pardir) or any(char in name for char in '/\\\0'):
        raise ValueError('Invalid name')
    return name


FolderName = Annotated[str, AfterValidator(validate_name)]
