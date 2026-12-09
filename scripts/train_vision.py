"""Fine-tune YOLOv8n on the Halmstad split. CPU-friendly settings.
Usage: python scripts/train_vision.py DATA_YAML EPOCHS [IMGSZ] [INIT_WEIGHTS] [RUN_NAME]
Defaults: IMGSZ 640, INIT_WEIGHTS models/yolov8n.pt (COCO), RUN_NAME halmstad."""
import sys
from pathlib import Path
from ultralytics import YOLO

root = Path(__file__).resolve().parents[1]
imgsz = int(sys.argv[3]) if len(sys.argv) > 3 else 640
init = sys.argv[4] if len(sys.argv) > 4 else str(root / "models" / "yolov8n.pt")
name = sys.argv[5] if len(sys.argv) > 5 else "halmstad"
model = YOLO(init)
model.train(data=sys.argv[1], epochs=int(sys.argv[2]), imgsz=imgsz, batch=16, workers=4, device="cpu",
            project=str(root / "data" / "runs"), name=name, exist_ok=True, plots=False,
            patience=8, seed=0, deterministic=True, verbose=True)
