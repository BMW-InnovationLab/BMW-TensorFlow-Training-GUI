# TechOffice MUNICH - Author Marc Kamradt
ARG PYTHON_IMAGE=python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f

# TensorFlow Object Detection API at a fixed commit. Upstream no longer keeps it compatible with
# new TensorFlow versions, object_detection.patch contains the changes needed since TensorFlow 2.16.
FROM ${PYTHON_IMAGE} AS object_detection
ARG TF_MODELS_COMMIT=fb25c876d54f6e333ccfeb962642e64a87d5cc33
RUN apt-get update && apt-get install -y --no-install-recommends git
# the protobuf version in constraints.txt must not be older than the one of this protoc
RUN pip install --no-cache-dir grpcio-tools==1.86.1
COPY docker/object_detection.patch /tmp/object_detection.patch
WORKDIR /models
RUN git init -q . && \
    git remote add origin https://github.com/tensorflow/models.git && \
    git sparse-checkout set --cone research/object_detection official/modeling official/legacy/image_classification && \
    git fetch -q --depth 1 --filter=blob:none origin ${TF_MODELS_COMMIT} && \
    git checkout -q FETCH_HEAD && \
    git apply /tmp/object_detection.patch && \
    python -m grpc_tools.protoc -Iresearch --python_out=research research/object_detection/protos/*.proto && \
    mkdir /object_detection_api && mv research/object_detection official /object_detection_api/

FROM ${PYTHON_IMAGE}
ENV PYTHONUNBUFFERED=1
# the logs are shown in the GUI, which does not know the color codes of a terminal
ENV NO_COLOR=1
ENV TF_CPP_MIN_LOG_LEVEL=0
# the Object Detection API only works with Keras 2 (tf-keras), not with Keras 3
ENV TF_USE_LEGACY_KERAS=1
ENV PYTHONPATH=/object_detection_api
# the default GPU allocator of TensorFlow 2.22 fails with CUDA_ERROR_UNKNOWN on Docker Desktop (WSL 2)
ENV TF_GPU_ALLOCATOR=cuda_malloc_async

COPY docker/constraints.txt docker/requirements-no-deps.txt docker/GPU/requirements.txt /tmp/
# The tensorflow/tensorflow:2.22.1-gpu image is not usable: it contains CUDA 12.3 and cuDNN 8, but
# TensorFlow 2.22.1 needs CUDA 12.5 and cuDNN 9, so it would silently train on the CPU.
RUN pip install --no-cache-dir -c /tmp/constraints.txt "tensorflow[and-cuda]==2.22.1"
# --no-deps: tf-keras would install the tensorflow package on top of tensorflow-cpu,
# lvis would install the opencv build that needs desktop libraries
RUN pip install --no-cache-dir --no-deps -r /tmp/requirements-no-deps.txt && \
    pip install --no-cache-dir -c /tmp/constraints.txt -r /tmp/requirements.txt
COPY --from=object_detection /object_detection_api /object_detection_api

# download the weights before copying the sources, so that a code change does not download them again
COPY assets/networks.json assets/networks_url.json /tmp/weights/assets/
COPY shared/helpers/weights_crawler.py /tmp/weights/
WORKDIR /tmp/weights
# some archives contain files only their owner may read
RUN mkdir -p /weights && python weights_crawler.py && chmod -R a+rX /weights

COPY ./ /training_api
WORKDIR /training_api

# not needed any more, its bundled packages are often reported as vulnerable
RUN pip uninstall -y pip

# the docker_sdk starts the jobs with its own user, so any user has to be able to write here
RUN mkdir /assets && chmod 1777 /assets
ENV HOME=/tmp
USER 1000:1000

# only connects, a request would show up in the logs of the training job
HEALTHCHECK CMD ["python", "-c", "import socket; socket.create_connection(('127.0.0.1', 5252), 10)"]

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "5252", "--no-use-colors"]
