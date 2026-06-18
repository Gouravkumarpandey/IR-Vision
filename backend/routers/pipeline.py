"""
POST /pipeline
Full end-to-end pipeline: Enhance → Colorize → Detect in a single request.
"""
from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from services.enhancer import enhance_with_params
from services.colorizer import colorize_image
from services.detector import detect_objects
from utils.image_utils import (
    bytes_to_numpy,
    get_image_info,
    numpy_to_base64,
    resize_for_display,
    validate_image_size,
)

router = APIRouter(prefix="/pipeline", tags=["Pipeline"])


@router.post(
    "",
    summary="Full IR Processing Pipeline",
    description=(
        "End-to-end pipeline: uploads a raw IR image, enhances it, "
        "colorizes it, then runs object detection — all in one call."
    ),
)
async def run_pipeline(
    file: UploadFile = File(..., description="Raw IR image file"),
    # Enhancement params
    clahe_clip: float = Form(3.0, ge=0.5, le=10.0),
    gamma: float = Form(1.0, ge=0.3, le=3.0),
    sharpen_amount: float = Form(1.5, ge=0.0, le=5.0),
    denoise: bool = Form(True),
    # Colorization params
    palette: str = Form("turbo"),
    stretch: bool = Form(True),
    # Detection params
    confidence: float = Form(0.25, ge=0.05, le=0.95),
    iou: float = Form(0.45, ge=0.1, le=0.9),
    run_detection: bool = Form(True, description="Run object detection (set False to skip)"),
) -> JSONResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    bgr = bytes_to_numpy(raw)
    validate_image_size(bgr)
    original_info = get_image_info(bgr)

    # ── Stage 1: Enhance ──────────────────────────────────────────────────
    enhanced = enhance_with_params(
        bgr,
        clahe_clip=clahe_clip,
        gamma=gamma,
        sharpen_amount=sharpen_amount,
        denoise=denoise,
    )

    # ── Stage 2: Colorize ─────────────────────────────────────────────────
    colorized = colorize_image(enhanced, palette=palette, stretch=stretch)

    # ── Stage 3: Detect ───────────────────────────────────────────────────
    detections: list[dict] = []
    annotated = colorized.copy()
    class_counts: dict[str, int] = {}

    if run_detection:
        annotated, detections = detect_objects(
            colorized, confidence_threshold=confidence, iou_threshold=iou
        )
        for d in detections:
            name = d["class_name"]
            class_counts[name] = class_counts.get(name, 0) + 1

    # ── Encode all stages ─────────────────────────────────────────────────
    def _b64(arr):
        return numpy_to_base64(resize_for_display(arr, max_dim=1024))

    return JSONResponse({
        "success": True,
        "stages": {
            "original":  _b64(bgr),
            "enhanced":  _b64(enhanced),
            "colorized": _b64(colorized),
            "annotated": _b64(annotated),
        },
        "detections": detections,
        "summary": {
            "total": len(detections),
            "by_class": class_counts,
        },
        "metadata": {
            **original_info,
            "palette": palette,
            "confidence_threshold": confidence,
            "run_detection": run_detection,
        },
    })
