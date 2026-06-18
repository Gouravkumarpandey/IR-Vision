"""
POST /colorize
Accepts a (optionally enhanced) IR image and returns a false-color RGB image.
"""
from __future__ import annotations

from fastapi import APIRouter, File, Form, UploadFile, HTTPException
from fastapi.responses import JSONResponse

from services.colorizer import colorize_image, get_available_palettes
from utils.image_utils import (
    bytes_to_numpy,
    numpy_to_base64,
    resize_for_display,
    validate_image_size,
    get_image_info,
)

router = APIRouter(prefix="/colorize", tags=["Colorization"])


@router.get("/palettes", summary="List available color palettes")
async def list_palettes() -> JSONResponse:
    """Return all available colorization palettes with descriptions."""
    return JSONResponse({"palettes": get_available_palettes()})


@router.post(
    "",
    summary="Colorize IR Image",
    description=(
        "Apply false-color palette mapping to transform a grayscale/IR image "
        "into a colorized RGB image for improved visual interpretation."
    ),
)
async def colorize(
    file: UploadFile = File(..., description="IR/grayscale image file"),
    palette: str = Form("turbo", description="Color palette name"),
    stretch: bool = Form(True, description="Apply percentile histogram stretch"),
    blend: float = Form(0.0, ge=0.0, le=1.0, description="Blend factor with original (0=pure color, 1=gray)"),
) -> JSONResponse:
    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")

    bgr = bytes_to_numpy(raw)
    validate_image_size(bgr)
    original_info = get_image_info(bgr)

    # Apply colorization
    colorized = colorize_image(bgr, palette=palette, stretch=stretch, blend_original=blend)

    display = resize_for_display(colorized, max_dim=1024)
    original_display = resize_for_display(bgr, max_dim=1024)

    return JSONResponse({
        "success": True,
        "original": numpy_to_base64(original_display),
        "colorized": numpy_to_base64(display),
        "metadata": {
            **original_info,
            "palette": palette,
            "stretch": stretch,
            "blend": blend,
        },
    })
