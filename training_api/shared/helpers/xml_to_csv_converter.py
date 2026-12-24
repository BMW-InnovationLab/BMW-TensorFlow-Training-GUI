import glob
import os
import defusedxml.ElementTree as ET
from typing import List, Dict, Any
import random
import pandas as pd
from pymage_size import get_image_size

"""
converts a folder containing pascal labels to a pandas dataframe

Parameters
----------
path: str
      labels path

images_path: str
      images path



Returns
-------
Pandas Dataframe
            Dataframe containing the labels.

"""


def xml_to_csv(labels_path: str, images_path: str, column_name: List[str]) -> pd.DataFrame:
    xml_list: List[Dict[str, str]] = []
    # labels without an image and images without a label are ignored
    images: Dict[str, str] = {os.path.splitext(image)[0]: image for image in os.listdir(images_path)}
    xml_files_list = [xml_file for xml_file in glob.glob(glob.escape(labels_path) + '/*.xml')
                      if os.path.splitext(os.path.basename(xml_file))[0] in images]
    random.shuffle(xml_files_list)

    for xml_file in xml_files_list:
        # not the name and size inside the label, they are outdated if the image was renamed or scaled
        image: str = images[os.path.splitext(os.path.basename(xml_file))[0]]
        width, height = get_image_size(os.path.join(images_path, image)).get_dimensions()
        for member in ET.parse(xml_file).getroot().findall('object'):
            box = member.find('bndbox')
            value: Dict[str, Any] = {
                "filename": image,
                "width": width,
                "height": height,
                "class": str(member.find('name').text),
                "xmin": float(box.find('xmin').text),
                "ymin": float(box.find('ymin').text),
                "xmax": float(box.find('xmax').text),
                "ymax": float(box.find('ymax').text)
            }
            xml_list.append(value)
    xml_df = pd.DataFrame(data=xml_list, columns=column_name)
    return xml_df
