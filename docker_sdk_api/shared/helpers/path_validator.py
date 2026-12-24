import os

from domain.exceptions.application_error import ApplicationError


class InvalidName(ApplicationError):
    def __init__(self, name: str = ''):
        super().__init__('Invalid Name ', repr(name))


def validate_name(name: str) -> str:
    """
    Names sent by a client are used as folder names, some of which are mounted from the host or deleted.
    Only accept a single path component so that a name can never point outside its parent folder.
    """
    if not name or name in (os.curdir, os.pardir) or any(char in name for char in '/\\\0'):
        raise InvalidName(name=name)
    return name


def safe_join(base_folder: str, name: str) -> str:
    return os.path.join(base_folder, validate_name(name))
