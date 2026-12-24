# BMW TechOffice Munich
FROM python:3.13-slim
LABEL maintainer="BMW InnovationLab"

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1

COPY docker/requirements.txt docker/constraints.txt /tmp/
RUN pip install --no-cache-dir -c /tmp/constraints.txt -r /tmp/requirements.txt

COPY ./ /docker_sdk_api
WORKDIR /docker_sdk_api

# not needed any more, its bundled packages are often reported as vulnerable
RUN pip uninstall -y pip

# run_cpu.yml and run_gpu.yml replace it with the owner of the mounted folders
USER 1000:1000

HEALTHCHECK CMD ["python", "-c", "from http.client import HTTPConnection as C; c = C('127.0.0.1', 2222, timeout=10); c.request('GET', '/openapi.json'); exit(c.getresponse().status != 200)"]

# keep this address: whoever reaches this API controls docker on the host
CMD ["uvicorn", "main:app", "--host", "127.0.0.1", "--port", "2222"]
