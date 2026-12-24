from PIL import Image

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
            return image.convert('RGB')
    except Exception:
        raise InvalidInputData('corrupted image')
    raise InvalidInputData('the image has more than {} megapixels'.format(MAX_PIXELS // 1_000_000))
