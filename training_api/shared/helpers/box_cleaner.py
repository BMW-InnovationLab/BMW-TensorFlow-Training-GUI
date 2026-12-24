import pandas as pd


def clean_boxes(labels: pd.DataFrame) -> pd.DataFrame:
    """
    Limits the boxes to their image and removes those without an area, both would stop the training of some networks
    """
    swapped = labels[(labels['xmin'] > labels['xmax']) | (labels['ymin'] > labels['ymax'])]
    if not swapped.empty:
        raise ValueError(f"The label of {swapped.iloc[0]['filename']} contains a box with swapped corners ")
    boxes = labels.copy()
    for column, size in (('xmin', 'width'), ('xmax', 'width'), ('ymin', 'height'), ('ymax', 'height')):
        boxes[column] = boxes[column].clip(lower=0, upper=boxes[size])
    boxes = boxes[(boxes['xmin'] < boxes['xmax']) & (boxes['ymin'] < boxes['ymax'])]
    if len(boxes) < len(labels):
        print(f"{len(labels) - len(boxes)} boxes without an area or outside of their image are ignored", flush=True)
    if boxes.empty:
        raise ValueError("The dataset contains no labeled objects ")
    return boxes
