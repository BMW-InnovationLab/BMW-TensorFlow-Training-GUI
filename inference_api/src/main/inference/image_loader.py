import numpy as np
from PIL import Image, ImageOps

from inference.exceptions import InvalidInputData

# a small file can contain a huge image
MAX_PIXELS = 50_000_000
# other formats, for example icons, can contain an image that is larger than their header says
FORMATS = ('JPEG', 'PNG', 'BMP', 'GIF', 'WEBP', 'TIFF')


def load_image(file) -> Image.Image:
    """
    Opens an uploaded image. The size is read from the header, before the pixels are decoded.
    """
    try:
        image = Image.open(file, formats=FORMATS)
        if image.width * image.height <= MAX_PIXELS:
            # detect and draw on the image the way every viewer shows it
            image = ImageOps.exif_transpose(image)
            if image.mode.startswith('I;16'):
                # 16 bit grayscale, convert() would turn everything above 255 into white
                image = Image.fromarray((np.asarray(image) >> 8).clip(0, 255).astype(np.uint8))
            return image.convert('RGB')
    except Exception:
        raise InvalidInputData('corrupted image')
    raise InvalidInputData('the image has more than {} megapixels'.format(MAX_PIXELS // 1_000_000))
