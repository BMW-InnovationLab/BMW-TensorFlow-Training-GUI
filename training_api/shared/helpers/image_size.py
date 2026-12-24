import os
from typing import Tuple

from PIL import ExifTags, Image, UnidentifiedImageError

# TensorFlow decodes the images during the training and does not support more. MPO are jpeg files with a second picture
JPEG_FORMATS = ('JPEG', 'MPO')
FORMATS = JPEG_FORMATS + ('PNG', 'BMP')
# What Pillow tries, some other formats decode the whole image. GIF, WebP and TIFF get a message of their own
OPEN_FORMATS = ('JPEG', 'PNG', 'BMP', 'GIF', 'WEBP', 'TIFF')


def get_image_size(path: str) -> Tuple[int, int]:
    """
    Returns the width and height of an image and refuses images that would stop or spoil the training
    """
    name: str = os.path.basename(path)
    try:
        with Image.open(path, formats=OPEN_FORMATS) as image:
            image_format, size = image.format, image.size
            # reading it from a png would decode the whole image
            orientation = image.getexif().get(ExifTags.Base.Orientation) if image_format in JPEG_FORMATS else None
    except UnidentifiedImageError:
        raise ValueError(f"{name} is not a valid JPEG, PNG or BMP image ")
    if image_format not in FORMATS:
        raise ValueError(f"{name} is a {image_format} image, only JPEG, PNG and BMP can be used for a training ")
    # viewers show such an image rotated, but the training does not, so the labels may not fit to it
    if orientation in range(2, 9):
        raise ValueError(f"{name} is stored rotated (EXIF orientation {orientation}). "
                         f"Save all images upright and check their labels ")
    return size
