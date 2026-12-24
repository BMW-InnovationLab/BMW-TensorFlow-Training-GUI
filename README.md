

# Tensorflow 2 Object Detection Training GUI for Linux

Updated for Tensorflow 2.22 and CUDA 12!!!

This repository allows you to get started with training a State-of-the-art Deep Learning model with little to no configuration needed!  You provide your labeled dataset and you can start the training right away and monitor it with TensorBoard. 
You can even test your model with our built-in Inference REST API. Training with TensorFlow has never been so easy.

You can also use our [BMW-Labeltool-lite](https://github.com/BMW-InnovationLab/BMW-Labeltool-Lite.git) to label your dataset. The images and labels can be used directly for training. 

- This repository is based on [Tensorflow Object Detection API](https://github.com/tensorflow/models/tree/master/research/object_detection)
- The tensorflow version used in this repo is **2.22.1**
- All supported networks in this project are taken from the [tensorflow model zoo](https://github.com/tensorflow/models/blob/master/research/object_detection/g3doc/tf2_detection_zoo.md)
- All training are made using pre-trained network weights.
- The pre-trained weights that you can use out of the box are based on the COCO dataset. 
- The app was tested with **Google Chrome** and it is recommended to use Chrome when training.
- This repository support training on both **CPU** and on multiple **GPU** (up to 2 GPUs)



​	

![](./documentation_images/0.gif)





## Prerequisites 



- Ubuntu 22.04 or later
- Docker Engine 28 or later (older versions let other machines of the same network reach ports that are published on `127.0.0.1`)
- Docker Compose plugin (`docker compose`, the old `docker-compose` 1.x does not work)
- For GPU training: NVIDIA Drivers (version 525 or later, needed by CUDA 12) and the NVIDIA Container Toolkit


## Setting Up Project Requirements Automated

**This step is recommended to be able to run the solution correctly.**

The setup script will check and adjust all the requirements needed based on the user input.

- Run the following command 

  `chmod +x setup_solution_parameters.sh && source setup_solution_parameters.sh`

  - The script will check if docker and docker compose are installed and if not, it will install them.

    ![](./documentation_images/docker-not-found.png)

  - You will be prompted to choose **build architecture GPU/CPU** for the training solution. 

    ![](./documentation_images/gpu-cpu.png)

    - If you chose GPU the script will check if the NVIDIA Container Toolkit is installed and if not, it will install it.


  - You will be prompted to choose if you want to set up a proxy

    ![](./documentation_images/proxy.png)

  - You will be prompted to select all the pre-trained weights network that you want to be downloaded during the docker image build (use the up/down arrow to go up and down, space to select/unselect, enter to submit your selection and esc to quit)
  
    ![](./documentation_images/network-to-be-downloaded.png)


## Setting Up Project Requirements Manually

#### How to check for prerequisites

**To check if you have docker-ce installed:** 

​		    	      `docker --version`

**To check if you have docker compose installed:**

​     			     `docker compose version`

**To check if you have the NVIDIA Container Toolkit installed:**

​     			     `nvidia-ctk --version`

**To check your nvidia drivers version, open your terminal and type the command `nvidia-smi`**

![](./documentation_images/nvidiasmi.png)



#### Installing Prerequisites

- If you have neither docker nor docker compose use the following  command 

  ​			`chmod +x install_full.sh && source install_full.sh`

- If you have docker ce installed and wish only to update it and install docker compose,  use the following command 

  ​			`chmod +x install_compose.sh && source install_compose.sh`

- Install the NVIDIA Drivers and the NVIDIA Container Toolkit for GPU training by following the [official docs](https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html), including the step `sudo nvidia-ctk runtime configure --runtime=docker`
- Make sure that the `.gitkeep` files in  `datasets`, `checkpoints`, `tensorboards` and `inference_api/models` folder are deleted. (.gitkeep files are placeholder 
  files  used for git)
  
- Make sure that the `base_dir` field in  `docker_sdk_api/assets/paths.json` is correct (it must match the path of the root of the repo on your machine).	

  ![](./documentation_images/basedir.png)

- The containers do not run as root, but as the user with the id `1000`. If the folder of the repository belongs to another user on Linux (except root), write its ids into a file named `.env` in the root of the repository (the setup script does this for you):

  ```sh
  printf 'CONTAINER_UID=%s\nCONTAINER_GID=%s\n' "$(stat -c %u .)" "$(stat -c %g .)" > .env
  ```

- Make sure that the `image_name` field in  `docker_sdk_api/assets/paths.json` is correct (it must match your chosen architecture for the training 
  `tf2_training_api_cpu` or `tf2_training_api_gpu`).	

  ![](./documentation_images/image_name.png)


If you are behind a proxy:

  - Enter you proxy settings in the `<base-dir>/proxy.json ` file

    ![](./documentation_images/proxy_json.gif)


  - Enter the following command:

    ```sh
      python3 set_proxy_args.py
    ```




## Dataset Folder Structure

The following is an example of how a dataset should be structured. Please put all your datasets in the datasets folder.

```sh
├──datasets/
    ├──sample_dataset/
        ├── images
        │   ├── img_1.jpg
        │   └── img_2.jpg
        ├── labels
        │   ├── json
        │   │   ├── img_1.json
        │   │   └── img_2.json
        │   └── pascal
        │       ├── img_1.xml
        │       └── img_2.xml
        └── objectclasses.json
```

**PS: you don't need to have both json and pascal folders. Either one is enough**

- The images have to be JPEG, PNG or BMP files (BMP without a colour palette).
- Photos of a phone or camera are often stored rotated and only turned by the viewer (EXIF orientation). The training would not turn them, so they are refused: save them upright and check that their labels fit. If the labels were made for the stored, unrotated image, only remove the orientation from the file.

- If you want to label your images, you can use our [BMW-LabelTool-Lite](https://github.com/BMW-InnovationLab/BMW-Labeltool-Lite) which is a free, open-source image annotation tool.
  This tool supports our JSON label format

#### Objectclasses.json file example

  You must include in your dataset an objectclasses.json file with a similar structure to the example below:

  ![](./documentation_images/objclasses.png)

## Midweight and Heavyweight Solution

**Midweight:** Downloading specific supported  online pre-trained weights during the docker image build.<br>
 To do that, open the json file `training_api/assets/networks.json` and change the values of the networks you wish to download to **true**. 

![](./documentation_images/Midweight.png)



**Heavyweight (default):** Downloading all the supported  online pre-trained weights during the docker image build. <br>
 To do that, open the json file `training_api/assets/networks.json` and change the value of **"select_all"** to **true**.


![](./documentation_images/Heavyweight.png)

**PS: if you don’t download the weights during the build,  you won’t be able to use the network during the training unless you rebuild the solution with the proper network chosen.**

All the training are made using the pre-trained network weight based on coco dataset.




## Build the Solution
If you wish want to deploy the training workflow in GPU mode, please write the following command from the repository's root directory

```sh
docker compose -f build_gpu.yml build
```
If you wish want to deploy the training workflow in CPU mode, please write the following command from the repository's root directory

```sh
docker compose -f build_cpu.yml build 
```


## Run the Solution

If you wish want to deploy the training workflow in GPU mode, please write the following command

```sh
docker compose -f run_gpu.yml up
```
If you wish to deploy the training workflow in CPU mode, please write the following command

```sh
docker compose -f run_cpu.yml up
```



After a successful run you should see something like the following:

## ![](./documentation_images/done.png)


## Usage

- If the app is deployed on your machine:  open your web browser and type the following: `localhost:4200` or `127.0.0.1:4200`


- If the app is deployed on a different machine: the app only listens on the loopback interface of that machine (see [Security](#security)), so forward the ports through SSH and then open `localhost:4200` in your web browser:

  ```sh
  ssh -L 4200:127.0.0.1:4200 -L 4343:127.0.0.1:4343 <user>@<machine_ip>
  ```



#### 1- Preparing Dataset

Prepare your dataset for training

 

## ![](./documentation_images/1.gif)

------



#### 2- Specifying General Settings

Specify the general parameters for you docker container



## ![](./documentation_images/2.gif)


------

#### 3- Specifying Hyperparameters

Specify the hyperparameters for the training job



## ![](./documentation_images/3.gif)


------
#### 4- Specifying Hyperparameters advanced 

Specify the advanced hyperparameters for the training job



## ![](./documentation_images/4.gif)

------

#### 5- Checking training logs

Check your training logs to get better insights on the progress of the training



## ![](./documentation_images/5.gif)

------

#### 6- Monitoring the training

Monitor the training using Tensorboard



![](./documentation_images/6.gif)


------

#### 7- Checking the status of the job 

Check the status to know when the job is completed successfully



![](./documentation_images/7.gif)


------

#### 8-  Downloading and test with Swagger


Download your mode and easily test it with the built-in inference API using Swagger




![](./documentation_images/8.gif)


------
#### 9- Stopping and Delete the model's container


Delete the container's job to stop an ongoing job or to remove the container of a finished job. (Finished jobs are always available to download)




![](./documentation_images/9.gif)


------
#### 10- Visualizing graphs and metrics of Deleted Jobs


Visualize graphs and metrics of Deleted Jobs with Tensorboard



![](./documentation_images/10.gif)


------



## Training and Tensorboard Tips

Check our [tips document](./docs/Tips.md) to have (1) (a better insight on training models based on our expertise) and (2) (a benchmark of the inference speed).

Our [tensorboard document](./docs/Tensorboard.md) helps you find your way more easily while navigating tensorboard



## Guidelines

- In advanced configuration mode, be careful while making the changes because it can cause errors while training. If that happens, stop the job and try again.

  - the **paths** in `fine_tune_checkpoint` should be entered **manually** when you choose **train from checkpoint**

  - Scroll down to find **fine_tune_checkpoint** and replace **<name-of-the-checkpoint>**  with your **network-name** and  **checkpoint name**:

    - **fine_tune_checkpoint** :

      ```json
      fine_tune_checkpoint: "/checkpoints/<network-name>/<name-of-the-checkpoint>/ckpt-0"
      ```
      ![](./documentation_images/advanced-config.png)



- The suggested learning rate fits the default batch size of 1 and is at most `0.01`. The original networks were trained with batches of 16 to 128 images and learning rates up to `0.16`, so a higher learning rate only makes sense together with a much larger batch size (8 is still too small for `0.04`). If the learning rate is too high, the model hardly finds anything, or the job does not finish and the reason is shown in its logs.

- A model that was only trained for a short time finds objects with a low confidence. The inference API hides everything below the `confidence` in the `config.json` of the model (60 %), so lower this value if it returns no boxes.

- In general settings, choose carefully the container name because choosing a name used by another container will cause errors.

  ![](./documentation_images/name-error.png)

- When you try to monitor the job using tensorboard the page may not open, wait for some seconds and refresh the page.

- When you leave tensorboard open for a long time, it might freeze. When encountered with such issue simply closing tensorboard tab in the browser and reopening it will solve the problem. 

<br><br>

## Security

The docker-sdk starts and stops training containers, so whoever can reach it controls Docker on the host. None of the services has a login, which is why:

- Every service (GUI `4200`, docker-sdk `2222`, inference API `4343`, training jobs and their Tensorboards) only listens on `127.0.0.1`. The GUI reaches the other services through its own `/proxy/<port>/` path, so only port `4200` (and `4343` for Swagger) has to be forwarded. **Do not change these addresses to `0.0.0.0`**: ports published by Docker bypass `ufw`.
- The Docker socket is not mounted into the docker-sdk. A [socket proxy](https://github.com/wollomatic/socket-proxy) without network access only forwards the Docker API calls that are needed, and only allows bind mounts from the folders of this repository. It does not filter other container options such as `privileged` or volumes with their own mount options, so the docker-sdk must still be treated as a privileged service.
- Requests that another website sends through your browser are refused, and the GUI cannot be shown in a frame of another website. This does not apply to the Tensorboards on their own ports, they have no such check.
- The docker-sdk, the inference API, the GUI and the training jobs run as a normal user without any root capabilities. Only the socket proxy runs as root, because the Docker socket belongs to root. The account on the host with the user id of the containers (`1000`, or `CONTAINER_UID` in `.env`) can reach the docker-sdk process and therefore controls Docker as well, so it has to be yours.
- The training jobs run in their own Docker network and cannot reach each other. Only start training images and datasets you trust: pages of a running job, such as its Tensorboard, are shown under the address of the GUI.
- The Tensorboard of a deleted job answers every local request for as long as it is open. Delete it, or restart the docker-sdk, if the logged images are confidential.
- `docker compose` has to be started from the root of the repository, and `base_dir` in `docker_sdk_api/assets/paths.json` has to match that path. Otherwise the socket proxy rejects the job.

If several people need access without SSH, put a reverse proxy with TLS and authentication in front of `127.0.0.1:4200`. It has to send `Host: 127.0.0.1`, remove the `Origin` header and pass `Sec-Fetch-Site` on unchanged, for example with nginx:

```nginx
proxy_pass http://127.0.0.1:4200;
proxy_set_header Host 127.0.0.1;
proxy_set_header Origin "";
```

### Updating from an earlier version

- Let running jobs finish or stop them before you update. Jobs that were started by an earlier version use ports the GUI no longer forwards.
- Build all images again (see [Build the Solution](#build-the-solution)), the sources do not work with the old images. Repeat this from time to time with `--pull --no-cache` to get the security updates of the base images. The Python packages keep the versions of the `constraints.txt` files.
- Earlier versions ran as root. Give the files they created to the user of the containers once, after the old jobs have ended and from the root folder of the repository. On Linux (the setup script does this for you, use `1000:1000` if the repository belongs to root):

  ```sh
  sudo chown -R "$(stat -c %u:%g .)" checkpoints tensorboards inference_api/models inference_api/models_hash docker_sdk_api/assets
  ```

  With Docker Desktop on Windows, in the PowerShell and after building the images:

  ```powershell
  docker run --rm --user 0 -v "${PWD}:/repository" -w /repository tf2_docker_sdk_api chown -R 1000:1000 checkpoints tensorboards inference_api/models inference_api/models_hash docker_sdk_api/assets
  ```

<br><br>

## Change Docker-sdk default port

To change the docker-sdk default port `2222` to any other port of your choice:

- change the uvicorn port and the port of the health check inside `docker_sdk_api/docker/Dockerfile` to the port of your choice

  ![](./documentation_images/docker-sdk-port.png)

- rebuild the docker-sdk image using the following commend in the root of the repo:

  - `docker compose -f build_cpu.yml build docker_sdk` (or `build_gpu.yml`)

- replace `2222` in the `location` of `gui/nginx/default.conf`, the GUI only forwards to this port and to the ports of the jobs (20000-20999)

- change the `baseEndPoint : <port-of-your-choice` inside `gui/src/environments/environment.ts ` and `gui/src/environments/environment.prod.ts` 

  ![](./documentation_images/enviroment.prod.port.png)

  ![](./documentation_images/enviroment.port.png)

- rebuild the GUI image using the following comment in the root of the repo:

  - `docker compose -f build_cpu.yml build user_interface` (or `build_gpu.yml`)

- after this you can run the solution as following: `docker compose -f run_cpu.yml up` (or `run_gpu.yml`)

<br><br>

## Known Issues

You might face some errors in some cases during the training. Most common ones are:

- `Job Not Started: ... No such image: <image-name>` the training image does not exist. Build the solution for the architecture (`CPU/GPU`) that is set as `image_name` in `docker_sdk_api/assets/paths.json`, see **Setting Up Project Requirements**.
- `Job Not Started: ... 403 Client Error ... Forbidden` the socket proxy refused the request, usually because `base_dir` in `docker_sdk_api/assets/paths.json` is not the folder `docker compose` was started from.
- `Job Not Started: A job with this name is already running` choose another name or stop the running job first.
- `The trained model could not be saved, the container may not write to ...`, `Permission denied` or `attempt to write a readonly database`: the folders do not belong to the user of the containers, see `.env` in the setup and [Updating from an earlier version](#updating-from-an-earlier-version).
- `Dataset Not Valid` this error means that you dataset structure is not valid or the images/labels formate are not supported.
- Training job not started after general settings step: One of the main reason is that the paths are not adjusted in `docker_sdk_api/assets/paths.json` field `base_dir`. You can solve this issue by running `./setup_solution_parameters.sh` and choosing the training version you want to use `GPU/CPU`.

## Citing

If you use this repository in your research, consider citing it using the following Bibtex entry:

```
@misc{bmwtrainingtool,
  author = {BMW TechOffice MUNICH},
  title = {TensorFlow Training GUI},
  howpublished = {\url{https://github.com/BMW-InnovationLab/BMW-TensorFlow-Training-GUI}},
  year = {2022},
}
```

## Acknowledgments

- Hadi Koubeissy, [inmind.ai](https://inmind.ai/), Beirut, Lebanon

- Ismail Shehab, [inmind.ai](https://inmind.ai/), Beirut, Lebanon

- Joe Sleiman, [inmind.ai](https://inmind.ai/), Beirut, Lebanon

- Jimmy Tekli, BMW Innovation Lab, Munich, Germany

- [Chafic Abou Akar](https://github.com/chaficii), BMW TechOffice, Munich, Germany
