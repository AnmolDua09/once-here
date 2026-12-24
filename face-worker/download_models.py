"""Download the two face models once and check they are exactly the published files."""
import hashlib
import urllib.request
from pathlib import Path

MODELS = Path(__file__).parent / "models"
BASE = "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models"
FILES = {
    # finds faces (232 KB)
    "face_detection_yunet_2023mar.onnx": (
        f"{BASE}/face_detection_yunet/face_detection_yunet_2023mar.onnx",
        "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4",
    ),
    # turns a face into 128 numbers (38.7 MB)
    "face_recognition_sface_2021dec.onnx": (
        f"{BASE}/face_recognition_sface/face_recognition_sface_2021dec.onnx",
        "0ba9fbfa01b5270c96627c4ef784da859931e02f04419c829e83484087c34e79",
    ),
}


def main() -> None:
    MODELS.mkdir(exist_ok=True)
    for name, (url, sha256) in FILES.items():
        target = MODELS / name
        if target.exists() and hashlib.sha256(target.read_bytes()).hexdigest() == sha256:
            print(f"ok       {name}")
            continue
        with urllib.request.urlopen(url, timeout=60) as response:
            data = response.read()
        if hashlib.sha256(data).hexdigest() != sha256:
            raise SystemExit(f"{name}: checksum doesn't match, so it was not saved.")
        target.write_bytes(data)
        print(f"saved    {name}")


if __name__ == "__main__":
    main()
