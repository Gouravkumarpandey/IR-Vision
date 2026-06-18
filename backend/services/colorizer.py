"""
IR Image Colorizer Service
===========================
Transforms a grayscale / IR image into a false-color RGB image using
scientifically-established colormaps (the same approach used by NASA, ESA,
and ISRO for satellite product visualization).

Available palettes
------------------
  turbo    — Google's perceptually uniform rainbow (best for IR)
  inferno  — matplotlib perceptually uniform (dark → fire)
  plasma   — matplotlib perceptually uniform (cool-to-warm)
  hot      — classic thermal imaging (black → red → yellow → white)
  viridis  — matplotlib perceptually uniform (blue-green-yellow)
  jet      — classic scientific rainbow
  ocean    — blue tones (water/ice emphasis)
  ndvi     — vegetation emphasis (brown → green)
"""
from __future__ import annotations

from typing import Literal

import cv2
import numpy as np

# ---------------------------------------------------------------------------
# Palette registry
# ---------------------------------------------------------------------------

PALETTES: dict[str, int] = {
    "turbo": cv2.COLORMAP_TURBO,
    "inferno": cv2.COLORMAP_INFERNO,
    "plasma": cv2.COLORMAP_PLASMA,
    "hot": cv2.COLORMAP_HOT,
    "viridis": cv2.COLORMAP_VIRIDIS,
    "jet": cv2.COLORMAP_JET,
    "ocean": cv2.COLORMAP_OCEAN,
    "cool": cv2.COLORMAP_COOL,
    "rainbow": cv2.COLORMAP_RAINBOW,
    "bone": cv2.COLORMAP_BONE,
}

PaletteName = Literal[
    "turbo", "inferno", "plasma", "hot", "viridis",
    "jet", "ocean", "cool", "rainbow", "bone",
]


# ---------------------------------------------------------------------------
# Histogram stretch
# ---------------------------------------------------------------------------

def _stretch_histogram(gray: np.ndarray, percentile_low: float = 1.0, percentile_high: float = 99.0) -> np.ndarray:
    """
    Linear contrast stretch: clip at given percentiles, then rescale to 0-255.
    Removes sensor noise spikes and improves colormap utilization.
    """
    lo = np.percentile(gray, percentile_low)
    hi = np.percentile(gray, percentile_high)
    if hi - lo < 1:
        return gray
    stretched = np.clip((gray.astype(np.float32) - lo) / (hi - lo) * 255.0, 0, 255)
    return stretched.astype(np.uint8)


# ---------------------------------------------------------------------------
# NDVI-style custom palette (vegetation green emphasis)
# ---------------------------------------------------------------------------

def _build_ndvi_lut() -> np.ndarray:
    """
    Build a custom LUT: low values → arid brown, mid → transitional,
    high values → dense green vegetation.
    """
    lut = np.zeros((256, 1, 3), dtype=np.uint8)
    for i in range(256):
        t = i / 255.0
        if t < 0.3:
            # Bare soil / urban: dark brown → light tan
            r = int(80 + t / 0.3 * 100)
            g = int(50 + t / 0.3 * 60)
            b = int(30 + t / 0.3 * 40)
        elif t < 0.6:
            # Sparse vegetation: tan → yellow-green
            tt = (t - 0.3) / 0.3
            r = int(180 - tt * 80)
            g = int(110 + tt * 80)
            b = int(70 - tt * 30)
        else:
            # Dense vegetation: yellow-green → deep green
            tt = (t - 0.6) / 0.4
            r = int(100 - tt * 70)
            g = int(190 + tt * 45)
            b = int(40 - tt * 10)
        lut[i, 0] = [b, g, r]  # BGR order for OpenCV
    return lut


_NDVI_LUT = _build_ndvi_lut()


# ---------------------------------------------------------------------------
# Core colorization
# ---------------------------------------------------------------------------

def colorize_image(
    bgr: np.ndarray,
    palette: PaletteName = "turbo",
    stretch: bool = True,
    blend_original: float = 0.0,
) -> np.ndarray:
    """
    Apply false-color colorization to an IR/grayscale image.

    Parameters
    ----------
    bgr : np.ndarray
        Input BGR image (will be converted to grayscale internally).
    palette : PaletteName
        The colormap to apply.
    stretch : bool
        Apply percentile histogram stretching before colorization.
    blend_original : float
        0.0 = pure colorized, 1.0 = pure original gray-as-BGR.
        Values in between blend the two.

    Returns
    -------
    np.ndarray
        Colorized BGR image.
    """
    # Convert to grayscale
    if bgr.ndim == 3:
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    else:
        gray = bgr.copy()

    # Histogram stretching
    if stretch:
        gray = _stretch_histogram(gray)

    # Apply colormap
    if palette == "ndvi":
        # Build a 3-channel image by applying the NDVI LUT per pixel
        # _NDVI_LUT shape: (256, 1, 3) BGR
        flat = gray.flatten()
        colored_flat = _NDVI_LUT[flat, 0, :]        # shape (N, 3)
        colored = colored_flat.reshape(gray.shape[0], gray.shape[1], 3).astype(np.uint8)
    else:
        cv_cmap = PALETTES.get(palette, cv2.COLORMAP_TURBO)
        colored = cv2.applyColorMap(gray, cv_cmap)

    # Optional blend with grayscale
    if blend_original > 0.0:
        gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
        colored = cv2.addWeighted(colored, 1.0 - blend_original, gray_bgr, blend_original, 0)

    return colored


def get_available_palettes() -> list[dict]:
    """Return palette metadata for the frontend selector."""
    palettes = [
        {"id": "turbo",   "name": "Turbo",   "description": "Best overall IR visualization (perceptually uniform)"},
        {"id": "inferno", "name": "Inferno",  "description": "Dark-to-fire thermal — high temp emphasis"},
        {"id": "plasma",  "name": "Plasma",   "description": "Cool-to-warm, great for temperature gradients"},
        {"id": "hot",     "name": "Hot",      "description": "Classic thermal camera look"},
        {"id": "viridis", "name": "Viridis",  "description": "Blue-green-yellow, accessibility-friendly"},
        {"id": "jet",     "name": "Jet",      "description": "Traditional scientific rainbow"},
        {"id": "ocean",   "name": "Ocean",    "description": "Blue tones — water & ice emphasis"},
        {"id": "cool",    "name": "Cool",     "description": "Cyan-to-magenta — cold region emphasis"},
        {"id": "rainbow", "name": "Rainbow",  "description": "Full spectrum rainbow"},
        {"id": "bone",    "name": "Bone",     "description": "Bluish grayscale — structural details"},
        {"id": "ndvi",    "name": "NDVI",     "description": "Vegetation emphasis — brown to green"},
    ]
    return palettes
