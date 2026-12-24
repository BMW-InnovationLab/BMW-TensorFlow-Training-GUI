import os
from typing import List

from domain.exceptions.export_exception import ExportFolderNotWritable
from domain.models.paths import Paths


def check_export_folders(path: Paths, network: str, name: str) -> None:
    """
    Raises an error if the trained model could not be saved, the export would only notice it after the training
    """
    for target in (os.path.join(path.checkpoints_dir, network, name),
                   os.path.join(path.servable_dir, network, name + '.zip'),
                   os.path.join(path.inference_model_dir, name + '-' + network),
                   os.path.join(path.tensorboards_dir, name)):
        # an earlier job with this name is replaced, so its folders have to be writable as well
        folders: List[str] = [target] if os.path.isdir(target) else []
        folders += [os.path.join(parent, folder) for parent, children, _ in os.walk(target) for folder in children]
        existing: str = os.path.dirname(target)
        while not os.path.isdir(existing):
            existing = os.path.dirname(existing)
        for folder in [existing] + folders:
            if not os.access(folder, os.W_OK | os.X_OK):
                raise ExportFolderNotWritable(path=folder)
