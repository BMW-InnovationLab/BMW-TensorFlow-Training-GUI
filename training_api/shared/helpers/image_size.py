import os
from typing import Tuple

from PIL import ExifTags, Image, UnidentifiedImageError

# TensorFlow decodes the images during the training and does not support more. MPO are jpeg files with a second picture
JPEG_FORMATS = ('JPEG', 'MPO')
FORMATS = JPEG_FORMATS + ('PNG', 'BMP')
# What Pillow tries, some other formats decode the whole image. GIF, WebP and TIFF get a message of their own
OPEN_FORMATS = ('JPEG', 'PNG', 'BMP', 'GIF', 'WEBP', 'TIFF')

# only the header is read here, so large images are no problem
Image.MAX_IMAGE_PIXELS = None


def get_image_size(path: str) -> Tuple[int, int]:
    """
    Returns the width and height of an image and refuses images that would stop or spoil the training
    """
    name: str = os.path.basename(path)
    try:
        with Image.open(path, formats=OPEN_FORMATS) as image:
            image_format, size, mode = image.format, image.size, image.mode
            # looking for it in a png without it would decode the whole image
            has_exif: bool = image_format in JPEG_FORMATS or 'exif' in image.info
            orientation = image.getexif().get(ExifTags.Base.Orientation) if has_exif else None
    except UnidentifiedImageError:
        raise ValueError(f"{name} is not a valid JPEG, PNG or BMP image ")
    if image_format not in FORMATS:
        raise ValueError(f"{name} is a {image_format} image, only JPEG, PNG and BMP can be used for a training ")
    if image_format == 'BMP' and mode in ('P', '1'):
        raise ValueError(f"{name} is a BMP image with a colour palette, its colours would be wrong in the training. "
                         f"Save it as PNG ")
    # viewers show such an image rotated, but the training does not, so the labels may not fit to it
    if orientation in range(2, 9):
        raise ValueError(f"{name} is stored rotated (EXIF orientation {orientation}). "
                         f"Save it upright and check its labels. If they fit to the stored image, "
                         f"only remove the orientation from the file ")
    return size
