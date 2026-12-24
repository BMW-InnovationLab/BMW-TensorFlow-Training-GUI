# Tensorflow GPU Inference API

This is a repository for an object detection inference API using the Tensorflow framework.

This repo is based on [Tensorflow Object Detection API](https://github.com/tensorflow/models/tree/master/research/object_detection).

The inference REST API works on CPU and GPU. It's only supported on Linux Operating systems.

Models trained using our training tensorflow repository can be deployed in this API. Several object detection models can be loaded and used at the same time.

![predict image](./docs/4.gif)

## Prerequisites

- Ubuntu 22.04 or later
- Docker Engine 28 or later
- For GPU: NVIDIA Drivers and the NVIDIA Container Toolkit

### Check for prerequisites

To check if you have docker-ce installed:

```sh
docker --version
```

To check if you have the NVIDIA Container Toolkit installed:

```sh
nvidia-ctk --version
```

**To check your nvidia drivers version, open your terminal and type the command `nvidia-smi`**

![img](./docs/nvidia-smi.gif)

### Install prerequisites

Use the following command in the root of the repository to install docker on Ubuntu:

```sh
./install_full.sh
```

Install the NVIDIA Drivers and the NVIDIA Container Toolkit for GPU by following the [official docs](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html)

## Build The Docker Image

In order to build the project run the following command from the project's root directory:    


- For GPU Build:  

```sh
docker build -t tf2_inference_api_gpu -f docker/dockerfile-gpu .
```

- For CPU Build:

```
docker build -t tf2_inference_api_cpu -f docker/dockerfile .
```



### Behind a proxy


- For GPU Build:  

```sh
docker build --build-arg http_proxy='' --build-arg https_proxy='' -t tf2_inference_api_gpu -f docker/dockerfile-gpu .
```

- For CPU Build:

```
docker build --build-arg http_proxy='' --build-arg https_proxy='' -t tf2_inference_api_cpu -f docker/dockerfile .
```

## Run the docker container

To run the API, go to the API's directory and run the following:

#### Using Linux based docker:


- For GPU:

```sh
docker run --gpus '"device=<- gpu numbers seperated by commas ex:"0,1,2" ->"' --user "$(id -u):$(id -g)" -itv $(pwd)/models:/models -v $(pwd)/models_hash:/models_hash -p 127.0.0.1:<docker_host_port>:4343 tf2_inference_api_gpu
```

- For CPU:

```sh
docker run --user "$(id -u):$(id -g)" -itv $(pwd)/models:/models -v $(pwd)/models_hash:/models_hash -p 127.0.0.1:<docker_host_port>:4343 tf2_inference_api_cpu
```

The <docker_host_port> can be any unique port of your choice.

The API file will be run automatically, and the service will listen to http requests on the chosen port.



## API Endpoints

To see all available endpoints, open your favorite browser and navigate to:

```
http://127.0.0.1:<docker_host_port>/docs
```
The API has no login. It only answers requests to `localhost` and `127.0.0.1` and refuses requests that other websites send through your browser. To use it from another machine, forward the port through SSH or put a reverse proxy with TLS and authentication in front of it that sends `Host: 127.0.0.1`.

Images with more than 50 megapixels are rejected.

The 'predict_batch' endpoint is not shown on swagger. The list of files input is not yet supported.

**P.S: If you are using custom endpoints like /load, /detect, and /get_labels, you should always use the /load endpoint first and then use /detect or /get_labels**

### Endpoints summary

#### /load (GET)

Loads all available models and returns every model with it's hashed value. Loaded models are stored and aren't loaded again

![load model](./docs/1.gif)

#### /detect (POST)

Performs inference on specified model, image, and returns bounding-boxes

![detect image](./docs/3.gif)

#### /get_labels (POST)

Returns all of the specified model labels with their hashed values

![get model labels](./docs/2.gif)

#### /models/{model_name}/predict_image (POST)

Performs inference on specified model, image, draws bounding boxes on the image, and returns the actual image as response

![predict image](./docs/4.gif)

#### /models (GET)

Lists all available models

#### /models/{model_name}/load (GET)

Loads the specified model. Loaded models are stored and aren't loaded again

#### /models/{model_name}/predict (POST)

Performs inference on specified model, image, and returns bounding boxes.

#### /models/{model_name}/labels (GET)

Returns all of the specified model labels

#### /models/{model_name}/config (GET)

Returns the specified model's configuration

#### /models/{model_name}/predict_batch (POST)

Performs inference on specified model and a list of images, and returns bounding boxes

**P.S: Custom endpoints like /load, /detect, and /get_labels should be used in a chronological order. First you have to call /load, and then call /detect or /get_labels**

## Model structure

The folder "models" contains subfolders of all the models to be loaded.
Inside each subfolder there should be a:

- pb file (frozen_inference_graph.pb): contains the model weights

- pbtxt file (object-detection.pbtxt): contains model classes

- config.json (This is a json file containing information about the model)

  ```json
    {
        "inference_engine_name": "tensorflow2_detection",//for tf2 models or "tensorflow_detection for tf1 models"
        "confidence": 60,
        "predictions": 15,
        "number_of_classes": 2,
        "framework": "tensorflow",
        "type": "detection",
        "network": "inception"
    }
  ```
  P.S:
  - You can change confidence and predictions values while running the API
  - The API will return bounding boxes with a confidence higher than the "confidence" value. A high "confidence" can show you only accurate predictions
    - The "predictions" value specifies the maximum number of bounding boxes in the API response

## Benchmarking

<table>
    <thead align="center">
        <tr>
            <th></th>
            <th>Windows</th>
            <th colspan=3>Ubuntu</th>
        </tr>
    </thead>
    <thead align="center">
        <tr>
            <th>Network\Hardware</th>
            <th>Intel Xeon CPU 2.3 GHz</th>
            <th>Intel Xeon CPU 2.3 GHz</th>
            <th>Intel Xeon CPU 3.60 GHz</th>
            <th>GeForce GTX 1080</th>
        </tr>
    </thead>
    <tbody align="center">
        <tr>
            <td>ssd_fpn</td>
            <td>0.867 seconds/image</td>
            <td>1.016 seconds/image</td>
            <td>0.434 seconds/image</td>
            <td>0.0658 seconds/image</td>
        </tr>
        <tr>
            <td>frcnn_resnet_50</td>
            <td>4.029 seconds/image</td>
            <td>4.219 seconds/image</td>
            <td>1.994 seconds/image</td>
            <td>0.148 seconds/image</td>
        </tr>
        <tr>
            <td>ssd_mobilenet</td>
            <td>0.055 seconds/image</td>
            <td>0.106 seconds/image</td>
            <td>0.051 seconds/image</td>
            <td>0.052 seconds/image</td>
        </tr>
        <tr>
            <td>frcnn_resnet_101</td>
            <td>4.469 seconds/image</td>
            <td>4.985 seconds/image</td>
            <td>2.254 seconds/image</td>
            <td>0.364 seconds/image</td>
        </tr>
        <tr>
            <td>ssd_resnet_50</td>
            <td>1.34 seconds/image</td>
            <td>1.462 seconds/image</td>
            <td>0.668 seconds/image</td>
            <td>0.091 seconds/image</td>
        </tr>
        <tr>
            <td>ssd_inception</td>
            <td>0.094 seconds/image</td>
            <td>0.15 seconds/image</td>
            <td>0.074 seconds/image</td>
            <td>0.0513 seconds/image</td>
        </tr>
    </tbody>
</table>

## Acknowledgment

[inmind.ai](https://inmind.ai)

[robotron.de](https://robotron.de)

Joe Sleiman, inmind.ai , Beirut, Lebanon

Antoine Charbel, inmind.ai, Beirut, Lebanon

Hadi koubeissy, inmind.ai,Beirut,Lebanon