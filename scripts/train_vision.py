"""Fine-tune YOLOv8n (COCO weights) on the Halmstad split. CPU-friendly settings.
Usage: python scripts/train_vision.py DATA_YAML EPOCHS"""
import sys
from pathlib import Path
from ultralytics import YOLO

root = Path(__file__).resolve().parents[1]
model = YOLO(str(root / "models" / "yolov8n.pt"))
model.train(data=sys.argv[1], epochs=int(sys.argv[2]), imgsz=640, batch=16, workers=4, device="cpu",
            project=str(root / "data" / "runs"), name="halmstad", exist_ok=True, plots=False,
            patience=8, seed=0, deterministic=True, verbose=True)
