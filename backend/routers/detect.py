"""
POST /detect
Accepts an image (IR or colorized), runs YOLOv8 detection, returns annotated
image + structured detection list.
"""
from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from services.detector import detect_objects, get_model_info
from utils.image_utils import (
    bytes_to_numpy,
    get_image_info,
    numpy_to_base64,
    resize_for_display,
    validate_image_size,
)

router = APIRouter(prefix="/detect", tags=["Detection"])


@router.get("/model-info", summary="Get loaded model information")
async def model_info() -> JSONResponse:
    """Return metadata about the currently loaded detection model."""
    return JSONResponse(get_model_info())


@router.post(
    "",
    summary="Detect Objects in Image",
    description=(
        "Run YOLOv8 object detection on an infrared or colorized image. "
        "Returns annotated image with bounding boxes and a JSON list of detections."
    ),
)
async def detect(
    file: UploadFile = File(..., description="Image file for detection"),
    confidence: float = Form(0.25, ge=0.05, le=0.95, description="Min confidence threshold"),
    iou: float = Form(0.45, ge=0.1, le=0.9, description="NMS IoU threshold"),
) -> JSONResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    bgr = bytes_to_numpy(raw)
    validate_image_size(bgr)
    original_info = get_image_info(bgr)

    # Run detection
    annotated, detections = detect_objects(bgr, confidence_threshold=confidence, iou_threshold=iou)

    display = resize_for_display(annotated, max_dim=1024)
    original_display = resize_for_display(bgr, max_dim=1024)

    # Summary stats
    class_counts: dict[str, int] = {}
    for d in detections:
        name = d["class_name"]
        class_counts[name] = class_counts.get(name, 0) + 1

    return JSONResponse({
        "success": True,
        "original": numpy_to_base64(original_display),
        "annotated": numpy_to_base64(display),
        "detections": detections,
        "summary": {
            "total": len(detections),
            "by_class": class_counts,
        },
        "metadata": {
            **original_info,
            "confidence_threshold": confidence,
            "iou_threshold": iou,
        },
    })
