import socket
from typing import List

from domain.services.contract.abstract_port_scanner_service import AbstractPortScannerService
from shared.helpers.alias_provider_sql import get_all_ports
from shared.helpers.job_ports import JOB_PORTS


class PortScannerService(AbstractPortScannerService):

    def get_used_ports(self) -> List[str]:

        used_ports: List[str] = get_all_ports()

        for port in JOB_PORTS:
            with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
                if sock.connect_ex(('127.0.0.1', port)) == 0:
                    used_ports.append(str(port))

        return used_ports
