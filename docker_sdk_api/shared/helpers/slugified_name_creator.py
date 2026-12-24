import re


def create_slugified_name(name: str)-> str:
    return re.sub('[^A-Za-z0-9_ -]', '', name).lower().replace(" ", "_")
