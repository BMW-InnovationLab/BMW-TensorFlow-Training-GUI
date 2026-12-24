import csv
import subprocess
from typing import List


def query_gpus(fields: str) -> List[List[str]]:
    """
    Returns one row per gpu with the requested fields, see nvidia-smi --help-query-gpu
    """
    output: str = subprocess.run(["nvidia-smi", "--query-gpu=" + fields, "--format=csv,noheader,nounits"],
                                 stdout=subprocess.PIPE, check=True, timeout=30, universal_newlines=True).stdout
    return list(csv.reader(output.splitlines(), skipinitialspace=True))


def get_gpu_uuids(indexes: List[str]) -> str:
    uuids = {index: uuid for index, uuid in query_gpus("index,uuid")}
    missing = [index for index in indexes if index not in uuids]
    if missing:
        raise ValueError("GPU {} not found ".format(", ".join(missing)))
    return ",".join(uuids[index] for index in indexes)
