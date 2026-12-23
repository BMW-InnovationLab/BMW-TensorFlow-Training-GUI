import csv
import shutil
import subprocess
from typing import Dict

from domain.exceptions.infrastructure_exception import GpuInfoInvalid
from domain.services.contract.abstract_gpu_service import AbstractGpuService

QUERY = "index,name,utilization.gpu,memory.total,memory.used,memory.free"
MAX_LOAD = 0.4
MAX_MEMORY = 0.4


class GpuService(AbstractGpuService):

    def get_gpu_info(self) -> Dict[str, str]:
        # only the gpu image has access to nvidia-smi
        if shutil.which("nvidia-smi") is None:
            return {"-1": "CPU"}
        try:
            output: str = subprocess.run(
                ["nvidia-smi", "--query-gpu=" + QUERY, "--format=csv,noheader,nounits"],
                stdout=subprocess.PIPE, check=True, timeout=30, universal_newlines=True).stdout

            available_gpus: Dict[str, str] = {}
            for index, name, load, total, used, free in csv.reader(output.splitlines(), skipinitialspace=True):
                # a value that is not available, for example the utilization in MIG mode, is reported as [N/A]
                if "[N/A]" in (load, total, used):
                    continue
                if float(load) / 100 < MAX_LOAD and float(used) / float(total) < MAX_MEMORY:
                    available_gpus[index] = "GPU {} - {}- Available Memory: {}MB/{}MB".format(index, name, free, total)
            return available_gpus
        except Exception as e:
            raise GpuInfoInvalid(e.__str__())
