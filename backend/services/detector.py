"""
Object Detection Service (YOLOv8)
==================================
Wraps Ultralytics YOLOv8 for object detection on IR or colorized images.
Uses a singleton pattern to load the model once at app startup.

Detection classes (COCO subset most relevant to satellite/aerial imagery):
  - vehicle classes: car, truck, bus, motorcycle, bicycle, airplane, boat, train
  - infrastructure: traffic light, stop sign
  - people: person
"""
from __future__ import annotations

import logging
from typing import Union

import cv2
import numpy as np

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Lazy singleton loader
# ---------------------------------------------------------------------------

_model = None
_model_name: str = "yolov8n.pt"  # nano — fast, small


def load_model(model_name: str = "yolov8n.pt") -> None:
    """
    Load the YOLOv8 model into the module-level singleton.
    Called once during FastAPI lifespan startup.
    """
    global _model, _model_name
    try:
        from ultralytics import YOLO
        _model_name = model_name
        logger.info(f"Loading YOLO model: {model_name}")
        _model = YOLO(model_name)
        logger.info("YOLO model loaded successfully.")
    except Exception as exc:
        logger.error(f"Failed to load YOLO model: {exc}")
        _model = None


def get_model():
    """Return the loaded model; lazy-loads if not yet loaded."""
    global _model
    if _model is None:
        load_model()
    if _model is None:
        raise RuntimeError("Detection model could not be loaded.")
    return _model


# ---------------------------------------------------------------------------
# Detection result schema
# ---------------------------------------------------------------------------

def _build_detection_result(box, class_names: Union[dict, list]) -> dict:
    """Convert a single YOLO box to a structured dict.
    
    class_names can be a dict {id: name} (as returned by model.names)
    or a list where index == class_id.
    """
    xyxy = box.xyxy[0].cpu().numpy().astype(int).tolist()
    conf = float(box.conf[0].cpu().numpy())
    cls_id = int(box.cls[0].cpu().numpy())
    # model.names is always dict {int: str} in Ultralytics
    if isinstance(class_names, dict):
        cls_name = class_names.get(cls_id, f"class_{cls_id}")
    else:
        cls_name = class_names[cls_id] if cls_id < len(class_names) else f"class_{cls_id}"
    return {
        "class_id": cls_id,
        "class_name": cls_name,
        "confidence": round(conf, 4),
        "bbox": {
            "x1": xyxy[0], "y1": xyxy[1],
            "x2": xyxy[2], "y2": xyxy[3],
            "width": xyxy[2] - xyxy[0],
            "height": xyxy[3] - xyxy[1],
        },
    }


# ---------------------------------------------------------------------------
# Color palette for bounding boxes
# ---------------------------------------------------------------------------

_COLORS = [
    (0, 212, 255),   # cyan
    (255, 100, 0),   # orange
    (0, 255, 128),   # mint
    (180, 0, 255),   # purple
    (255, 220, 0),   # yellow
    (0, 128, 255),   # blue
    (255, 50, 100),  # pink
    (0, 255, 220),   # teal
]


def _get_color(class_id: int) -> tuple:
    return _COLORS[class_id % len(_COLORS)]


# ---------------------------------------------------------------------------
# Detection + annotation
# ---------------------------------------------------------------------------

def detect_objects(
    bgr: np.ndarray,
    confidence_threshold: float = 0.25,
    iou_threshold: float = 0.45,
    draw_boxes: bool = True,
) -> tuple:
    """
    Run YOLOv8 inference on an image.

    Parameters
    ----------
    bgr : np.ndarray
        Input image in BGR format.
    confidence_threshold : float
        Minimum confidence to accept a detection.
    iou_threshold : float
        NMS IoU threshold.
    draw_boxes : bool
        Whether to draw bounding boxes on the returned image.

    Returns
    -------
    annotated : np.ndarray
        Image with drawn detections (copy of input if no detections).
    detections : list[dict]
        List of detection dicts with class, confidence, bbox.
    """
    model = get_model()

    results = model.predict(
        source=bgr,
        conf=confidence_threshold,
        iou=iou_threshold,
        verbose=False,
        device="cpu",
    )

    detections: list[dict] = []
    annotated = bgr.copy()

    if not results or results[0].boxes is None:
        return annotated, detections

    result = results[0]
    class_names = model.names

    for box in result.boxes:
        det = _build_detection_result(box, class_names)
        detections.append(det)

        if draw_boxes:
            color = _get_color(det["class_id"])
            b = det["bbox"]
            x1, y1, x2, y2 = b["x1"], b["y1"], b["x2"], b["y2"]

            # Draw filled semi-transparent rectangle
            overlay = annotated.copy()
            cv2.rectangle(overlay, (x1, y1), (x2, y2), color, -1)
            annotated = cv2.addWeighted(annotated, 0.85, overlay, 0.15, 0)

            # Draw border
            cv2.rectangle(annotated, (x1, y1), (x2, y2), color, 2)

            # Draw label
            label = f"{det['class_name']} {det['confidence']:.0%}"
            font = cv2.FONT_HERSHEY_SIMPLEX
            font_scale = 0.55
            thickness = 1
            (tw, th), baseline = cv2.getTextSize(label, font, font_scale, thickness)

            label_y1 = max(y1 - th - baseline - 4, 0)
            label_y2 = label_y1 + th + baseline + 4

            cv2.rectangle(annotated, (x1, label_y1), (x1 + tw + 6, label_y2), color, -1)
            cv2.putText(
                annotated, label,
                (x1 + 3, label_y1 + th + 1),
                font, font_scale, (0, 0, 0), thickness, cv2.LINE_AA,
            )

    logger.info(f"Detected {len(detections)} objects.")
    return annotated, detections


def get_model_info() -> dict:
    """Return metadata about the loaded model."""
    if _model is None:
        return {"loaded": False, "model": None}
    return {
        "loaded": True,
        "model": _model_name,
        "classes": len(_model.names),
        "class_names": list(_model.names.values()),
    }
