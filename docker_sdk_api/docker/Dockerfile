# BMW TechOffice Munich
FROM python:3.13-slim
LABEL maintainer="BMW InnovationLab"

ENV PYTHONUNBUFFERED=1 PYTHONDONTWRITEBYTECODE=1

COPY docker/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt

COPY ./ /docker_sdk_api
WORKDIR /docker_sdk_api

# keep this address: whoever reaches this API controls docker on the host
CMD ["uvicorn", "main:app", "--host", "127.0.0.1", "--port", "2222"]
