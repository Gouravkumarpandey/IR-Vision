"""
POST /enhance
Accepts an IR/grayscale image, returns the structurally enhanced version.
"""
from __future__ import annotations

from fastapi import APIRouter, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse

from services.enhancer import enhance_with_params
from utils.image_utils import (
    bytes_to_numpy,
    get_image_info,
    numpy_to_base64,
    resize_for_display,
    validate_image_size,
)

router = APIRouter(prefix="/enhance", tags=["Enhancement"])


@router.post(
    "",
    summary="Enhance IR Image",
    description=(
        "Apply multi-stage classical CV enhancement to an infrared image: "
        "wavelet denoising → CLAHE → bilateral filtering → unsharp masking → gamma correction."
    ),
)
async def enhance(
    file: UploadFile = File(..., description="IR image file (PNG/JPG/TIFF)"),
    clahe_clip: float = Form(3.0, ge=0.5, le=10.0, description="CLAHE clip limit"),
    gamma: float = Form(1.0, ge=0.3, le=3.0, description="Gamma correction (1.0 = none)"),
    sharpen_amount: float = Form(1.5, ge=0.0, le=5.0, description="Unsharp mask strength"),
    denoise: bool = Form(True, description="Enable wavelet denoising"),
) -> JSONResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    bgr = bytes_to_numpy(raw)
    validate_image_size(bgr)

    original_info = get_image_info(bgr)

    # Run enhancement pipeline
    enhanced = enhance_with_params(
        bgr,
        clahe_clip=clahe_clip,
        gamma=gamma,
        sharpen_amount=sharpen_amount,
        denoise=denoise,
    )

    # Resize for fast transport if large
    display = resize_for_display(enhanced, max_dim=1024)
    original_display = resize_for_display(bgr, max_dim=1024)

    return JSONResponse({
        "success": True,
        "original": numpy_to_base64(original_display),
        "enhanced": numpy_to_base64(display),
        "metadata": {
            **original_info,
            "params": {
                "clahe_clip": clahe_clip,
                "gamma": gamma,
                "sharpen_amount": sharpen_amount,
                "denoise": denoise,
            },
        },
    })
