import json
import urllib.request
import tarfile
import os
import shutil
import tempfile

from typing import Dict, List

"""
download and store models from TF model zoo

"""


def get_url_weight_dict() -> List[Dict]:
    """
    format
    [
    {
        "name": "resnet50",
        "selected": true,
        "url": "http://test.com/dhjd.tar"
    }
    ]
    """
    weights_lst = []
    select_all: bool = weights_dict['select_all']

    for key, value in weights_dict.items():
        json_obj = {}

        if key != "select_all":
            json_obj["name"] = key
            json_obj["selected"] = value or select_all
            json_obj["url"] = weight_to_url[key]
            weights_lst.append(json_obj)
    return weights_lst


def download_weight(weights_name: str, weight_url: str):
    print("Downloading " + str(weights_name), flush=True)

    with tempfile.TemporaryDirectory() as download_dir:
        archive = os.path.join(download_dir, "weights.tar.gz")
        urllib.request.urlretrieve(weight_url, archive)
        extract_dir = os.path.join(download_dir, "extracted")
        with tarfile.open(archive, "r:gz") as tar:
            # the training only needs the checkpoint, the exported model is more than half of the size
            members = [member for member in tar if "saved_model" not in member.name.split("/")]
            tar.extractall(extract_dir, members=members, filter="data")
        # every archive holds exactly one folder with checkpoint and pipeline.config
        [model_dir] = os.listdir(extract_dir)
        os.makedirs("/weights", exist_ok=True)
        shutil.move(os.path.join(extract_dir, model_dir), os.path.join("/weights", weights_name))


if __name__ == "__main__":
    weights_dict: Dict[str, bool] = json.load(open('assets/networks.json', 'rb'))
    weight_to_url: Dict[str, str] = json.load(open('assets/networks_url.json', 'rb'))
    weights_list = get_url_weight_dict()
    for weight_dict in weights_list:
        if weight_dict["selected"]:
            download_weight(weights_name=weight_dict["name"], weight_url=weight_dict["url"])
