#!/bin/bash
sudo apt-get install -y jq whiptail

#files path
json_path='docker_sdk_api/assets/paths.json'
proxy_path='proxy.json'
networks_path='training_api/assets/networks.json'

#install the nvidia container toolkit, see https://docs.nvidia.com/datacenter/cloud-native/container-toolkit/latest/install-guide.html
nvidia_docker_install(){
    curl -fsSL https://nvidia.github.io/libnvidia-container/gpgkey |
        sudo gpg --dearmor --yes -o /usr/share/keyrings/nvidia-container-toolkit-keyring.gpg
    curl -fsSL https://nvidia.github.io/libnvidia-container/stable/deb/nvidia-container-toolkit.list |
        sed 's#deb https://#deb [signed-by=/usr/share/keyrings/nvidia-container-toolkit-keyring.gpg] https://#g' |
        sudo tee /etc/apt/sources.list.d/nvidia-container-toolkit.list > /dev/null
    sudo apt-get update
    sudo apt-get install -y nvidia-container-toolkit
    sudo nvidia-ctk runtime configure --runtime=docker
    sudo systemctl restart docker
}

#check if the nvidia container toolkit exist if no ask if it should be installed and then install it
check_nvidia_docker(){
    echo 'checking if the nvidia container toolkit is installed'
    if [ -x "$(command -v nvidia-ctk)" ]; then
        echo "nvidia container toolkit found" 
    else
        echo "The nvidia container toolkit was not detected do you want to install it?"
        select yn in "Yes" "No"; do
            case $yn in
                Yes ) nvidia_docker_install; break;;
                No ) exit;;
                *) echo "invalid option $REPLY";;
            esac
        done
    fi
}

# change training api image name based on architecture CPU/GPU
change_image_name(){
jq '."image_name"="'$1'"'  "$json_path" >temp.$$.json && mv temp.$$.json "$json_path"
}
# change proxy values 
change_proxy_values(){
    echo Please enter HTTP_PROXY value:
    read proxy_http
    echo Please enter HTTPS_PROXY value:
    read proxy_https
    jq '."HTTP_PROXY"="'$proxy_http'"'  "$proxy_path" >temp.$$.json && mv temp.$$.json "$proxy_path"
    jq '."HTTPS_PROXY"="'$proxy_https'"'  "$proxy_path" >temp.$$.json && mv temp.$$.json "$proxy_path"

    python3 set_proxy_args.py
}
# change proxy to null
change_proxy_null_values(){

    jq '."HTTP_PROXY"=""'  "$proxy_path" >temp.$$.json && mv temp.$$.json "$proxy_path"
    jq '."HTTPS_PROXY"=""'  "$proxy_path" >temp.$$.json && mv temp.$$.json "$proxy_path"
    python3 set_proxy_args.py
}
adjust_base_dir(){
    #Remove deleteme files
    rm -f checkpoints/.gitkeep
    rm -f checkpoints/servable/.gitkeep
    rm -f inference_api/models/.gitkeep
    rm -f tensorboards/.gitkeep

    #Adjust basedir path
    python3 adjust_basedir_path.py
}

# the containers run as the owner of this folder but never as root, files of earlier versions still belong to root
set_container_user(){
    container_user=$(stat -c %u:%g .)
    if [ "${container_user%%:*}" = 0 ]; then
        container_user=1000:1000
    fi
    { grep -v '^CONTAINER_[UG]ID=' .env 2>/dev/null
      printf 'CONTAINER_UID=%s\nCONTAINER_GID=%s\n' "${container_user%%:*}" "${container_user##*:}"; } > temp.$$.env && mv temp.$$.env .env
    sudo chown -R "$container_user" checkpoints tensorboards inference_api/models inference_api/models_hash docker_sdk_api/assets
}

CPU_docker_image="tf2_training_api_cpu"
GPU_docker_image="tf2_training_api_gpu"
#check docker
echo '----------------------------------------------'
echo 'checking if docker is installed'
if [ -x "$(command -v docker)" ]; then
    echo "docker found" 
else
    echo "Docker was not detected do you want to install it?"
    select yn in "Yes" "No"; do
        case $yn in
            Yes ) ./install_full.sh; break;;
            No ) exit;;
            *) echo "invalid option $REPLY";;
        esac
    done
fi
echo '----------------------------------------------'
#check docker compose
echo 'checking if docker compose is installed'
if docker compose version > /dev/null 2>&1; then
    echo "docker compose found"
else
    echo "Docker compose was not detected do you want to install it?"
    select yn in "Yes" "No"; do
        case $yn in
            Yes ) ./install_compose.sh; break;;
            No ) exit;;
            *) echo "invalid option $REPLY";;
        esac
    done
fi
echo '----------------------------------------------'
echo 'Please choose docker image build architecture'

PS3='Please enter your choice: '
options=("GPU" "CPU")

adjust_base_dir
set_container_user

#CPU/GPU
select opt in "${options[@]}"
do
    case $opt in
        "GPU")
            check_nvidia_docker
            change_image_name "$GPU_docker_image"
            break
            ;;
        "CPU")
            
            change_image_name "$CPU_docker_image"
            break
            ;;
        *) echo "invalid option $REPLY";;
    esac
done

#proxy
echo '----------------------------------------------'
echo "Do you want to set up proxy?"
select yn in "Yes" "No"; do
case $yn in
    Yes ) change_proxy_values; break;;
    No ) change_proxy_null_values; break;;
    *) echo "invalid option $REPLY";;
esac
done

echo '----------------------------------------------'
# select the network to be downloaded and used later
array=($(jq --raw-output 'keys_unsorted | @sh' $networks_path))
string=""
for i in "${array[@]}"
do
    if [ -z "$string" ]
    then
    string="$i '""' OFF"
    else
    string="$string $i '""' OFF"
    fi
done
string=${string//"''"/'""'}
string=${string//"'"/''}

arr=($string)
#set all values to false
temp_path='./temp-network.json'
jq 'if .? then .[]=false else . end' -c  "$networks_path" >"$temp_path"
KEY=$(whiptail --title "Please pick network to be intalled" --checklist \
"Please pick one or more networks to be intalled" 15 60 4 ${arr[@]} 3>&1 1>&2 2>&3)
exitstatus=$?
if [ $exitstatus = 0 ]; then
    keys=($KEY)
    #set selected keys to true
    for i in "${keys[@]}"
    do
        jq '.'$i'='true''  "$temp_path" >temp.$$.json && mv temp.$$.json "$temp_path"
    done
    mv "$temp_path" "$networks_path"
    echo "You've successfully completed the environment setup."
else
    echo "You chose Cancel."
fi
