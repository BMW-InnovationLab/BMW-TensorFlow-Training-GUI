#!/bin/bash
# Installs Docker Engine with the compose plugin, see https://docs.docker.com/engine/install/ubuntu/
sudo apt-get remove -y docker docker-engine docker.io docker-compose

./install_compose.sh

sudo groupadd -f docker
sudo usermod -aG docker "${USER}"
sudo docker run --rm hello-world
echo "Log out and back in to use docker without sudo"
