"""
Image utility functions — PIL ↔ NumPy ↔ base64 conversion helpers.
"""
from __future__ import annotations

import base64
import io
from typing import Tuple

import cv2
import numpy as np
from PIL import Image, UnidentifiedImageError
from fastapi import HTTPException


# ---------------------------------------------------------------------------
# Conversion helpers
# ---------------------------------------------------------------------------

def pil_to_numpy(image: Image.Image) -> np.ndarray:
    """Convert a PIL Image to an OpenCV-compatible NumPy array (BGR)."""
    rgb = np.array(image.convert("RGB"))
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)


def numpy_to_pil(array: np.ndarray) -> Image.Image:
    """Convert an OpenCV BGR NumPy array to a PIL Image (RGB)."""
    if array.ndim == 2:
        return Image.fromarray(array, mode="L")
    rgb = cv2.cvtColor(array, cv2.COLOR_BGR2RGB)
    return Image.fromarray(rgb)


def pil_to_base64(image: Image.Image, fmt: str = "PNG") -> str:
    """Encode a PIL Image to a base64 string."""
    buffer = io.BytesIO()
    image.save(buffer, format=fmt)
    encoded = base64.b64encode(buffer.getvalue()).decode("utf-8")
    return f"data:image/{fmt.lower()};base64,{encoded}"


def numpy_to_base64(array: np.ndarray, fmt: str = "PNG") -> str:
    """Encode a NumPy array (BGR) to a base64 string."""
    pil = numpy_to_pil(array)
    return pil_to_base64(pil, fmt)


def bytes_to_numpy(raw: bytes) -> np.ndarray:
    """Decode raw image bytes to a NumPy array (BGR)."""
    arr = np.frombuffer(raw, dtype=np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_UNCHANGED)
    if img is None:
        raise HTTPException(status_code=400, detail="Cannot decode image — unsupported format.")
    # Normalize to BGR 3-channel
    if img.ndim == 2:
        img = cv2.cvtColor(img, cv2.COLOR_GRAY2BGR)
    elif img.shape[2] == 4:
        img = cv2.cvtColor(img, cv2.COLOR_BGRA2BGR)
    return img


def bytes_to_pil(raw: bytes) -> Image.Image:
    """Decode raw bytes to a PIL Image."""
    try:
        return Image.open(io.BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError, Exception) as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}")


def resize_for_display(
    array: np.ndarray, max_dim: int = 1024
) -> np.ndarray:
    """Downscale an image so its longest side ≤ max_dim (preserves aspect ratio)."""
    h, w = array.shape[:2]
    longest = max(h, w)
    if longest <= max_dim:
        return array
    scale = max_dim / longest
    new_w = int(w * scale)
    new_h = int(h * scale)
    return cv2.resize(array, (new_w, new_h), interpolation=cv2.INTER_AREA)


def validate_image_size(array: np.ndarray, max_pixels: int = 20_000_000) -> None:
    """Reject unreasonably large images to prevent OOM."""
    h, w = array.shape[:2]
    if h * w > max_pixels:
        raise HTTPException(
            status_code=413,
            detail=f"Image too large ({w}×{h}). Max {max_pixels:,} pixels.",
        )


def get_image_info(array: np.ndarray) -> dict:
    """Return basic metadata about an image array."""
    h, w = array.shape[:2]
    channels = 1 if array.ndim == 2 else array.shape[2]
    return {"width": w, "height": h, "channels": channels}
