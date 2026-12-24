"""Photo -> faces -> embeddings. Everything runs on this computer; nothing is uploaded."""
from dataclasses import dataclass
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()  # iPhone HEIC photos

MODELS = Path(__file__).parent / "models"
MAX_SIDE = 2560  # same as the web app's uploads, so results here carry over
DETECT_SIDES = (640, 1920)  # small copy finds close-ups, large copy finds faces in group photos
MIN_FACE_PX = 32  # smaller faces are too blurry to recognise reliably


@dataclass
class Face:
    box: tuple[int, int, int, int]  # x, y, width, height
    embedding: np.ndarray  # 128 numbers, length 1


def load_photo(path: Path) -> np.ndarray:
    with Image.open(path) as image:
        image = ImageOps.exif_transpose(image).convert("RGB")
        image.thumbnail((MAX_SIDE, MAX_SIDE))
        return cv2.cvtColor(np.asarray(image), cv2.COLOR_RGB2BGR)


def merge_detections(rows: np.ndarray, overlap: float = 0.4) -> np.ndarray:
    """The same face is often found in both copies: keep the most confident one."""
    if len(rows) == 0:
        return rows
    keep = cv2.dnn.NMSBoxes(rows[:, :4].tolist(), rows[:, 14].tolist(), 0.0, overlap)
    return rows[np.asarray(keep).flatten()]


class FaceEngine:
    def __init__(self) -> None:
        detector = MODELS / "face_detection_yunet_2023mar.onnx"
        recognizer = MODELS / "face_recognition_sface_2021dec.onnx"
        if not (detector.exists() and recognizer.exists()):
            raise SystemExit("Models missing. Run: python download_models.py")
        self._detector = cv2.FaceDetectorYN.create(str(detector), "", (320, 320), 0.8, 0.3, 5000)
        self._recognizer = cv2.FaceRecognizerSF.create(str(recognizer), "")

    def _detect(self, photo: np.ndarray) -> np.ndarray:
        height, width = photo.shape[:2]
        found = []
        for side in DETECT_SIDES:
            scale = min(1.0, side / max(height, width))
            size = (max(1, round(width * scale)), max(1, round(height * scale)))
            self._detector.setInputSize(size)
            _, rows = self._detector.detect(cv2.resize(photo, size, interpolation=cv2.INTER_AREA))
            if rows is not None:
                rows = rows.copy()
                rows[:, :14] /= scale  # box and 5 landmarks, back to full-size coordinates
                found.append(rows)
        return merge_detections(np.vstack(found)) if found else np.empty((0, 15), np.float32)

    def find_faces(self, photo: np.ndarray) -> list[Face]:
        faces = []
        for row in self._detect(photo):
            if min(row[2], row[3]) < MIN_FACE_PX:
                continue
            vector = self._recognizer.feature(self._recognizer.alignCrop(photo, row)).flatten()
            faces.append(Face(tuple(int(v) for v in row[:4]), vector / np.linalg.norm(vector)))
        return faces
