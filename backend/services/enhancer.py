"""
IR Image Enhancer Service
=========================
Applies a multi-stage classical CV pipeline to improve structural detail,
contrast, and sharpness of infrared satellite images:

  1. Grayscale conversion (uses luminance channel for processing)
  2. CLAHE  — Contrast Limited Adaptive Histogram Equalization
  3. Bilateral filter — edge-preserving denoising
  4. Unsharp masking — edge sharpening
  5. Gamma correction — tonal control
  6. Wavelet-based noise suppression (optional high-quality mode)
"""
from __future__ import annotations

import cv2
import numpy as np
import pywt
from dataclasses import dataclass
from typing import Literal, Tuple


# ---------------------------------------------------------------------------
# Configuration dataclass
# ---------------------------------------------------------------------------

@dataclass
class EnhancerConfig:
    clahe_clip_limit: float = 3.0
    clahe_tile_grid: Tuple[int, int] = (8, 8)
    bilateral_d: int = 9
    bilateral_sigma_color: float = 75.0
    bilateral_sigma_space: float = 75.0
    unsharp_blur_kernel: int = 5
    unsharp_amount: float = 1.5
    gamma: float = 1.0          # 1.0 = no change; <1 brighter, >1 darker
    wavelet_denoise: bool = True
    wavelet_threshold: float = 8.0
    output_colorspace: Literal["gray", "bgr"] = "bgr"


# ---------------------------------------------------------------------------
# Core enhancement functions
# ---------------------------------------------------------------------------

def _apply_clahe(gray: np.ndarray, cfg: EnhancerConfig) -> np.ndarray:
    """Apply CLAHE to a single-channel uint8 image."""
    clahe = cv2.createCLAHE(
        clipLimit=cfg.clahe_clip_limit,
        tileGridSize=cfg.clahe_tile_grid,
    )
    return clahe.apply(gray)


def _bilateral_denoise(gray: np.ndarray, cfg: EnhancerConfig) -> np.ndarray:
    """Edge-preserving bilateral filter."""
    return cv2.bilateralFilter(
        gray,
        d=cfg.bilateral_d,
        sigmaColor=cfg.bilateral_sigma_color,
        sigmaSpace=cfg.bilateral_sigma_space,
    )


def _unsharp_mask(gray: np.ndarray, cfg: EnhancerConfig) -> np.ndarray:
    """Unsharp masking to enhance fine structures."""
    k = cfg.unsharp_blur_kernel
    if k % 2 == 0:
        k += 1
    blurred = cv2.GaussianBlur(gray, (k, k), 0)
    sharpened = cv2.addWeighted(gray, 1.0 + cfg.unsharp_amount, blurred, -cfg.unsharp_amount, 0)
    return np.clip(sharpened, 0, 255).astype(np.uint8)


def _gamma_correction(gray: np.ndarray, gamma: float) -> np.ndarray:
    """Apply gamma correction via a LUT."""
    if abs(gamma - 1.0) < 1e-3:
        return gray
    inv_gamma = 1.0 / gamma
    table = np.array(
        [((i / 255.0) ** inv_gamma) * 255 for i in range(256)],
        dtype=np.uint8,
    )
    return cv2.LUT(gray, table)


def _wavelet_denoise(gray: np.ndarray, threshold: float) -> np.ndarray:
    """
    Soft wavelet thresholding on the detail sub-bands.
    Uses db4 wavelet at level 2.
    """
    img_f = gray.astype(np.float32)
    coeffs = pywt.wavedec2(img_f, wavelet="db4", level=2)
    # Threshold all detail coefficients
    denoised_coeffs = [coeffs[0]]
    for detail in coeffs[1:]:
        denoised_detail = tuple(
            pywt.threshold(d, value=threshold, mode="soft") for d in detail
        )
        denoised_coeffs.append(denoised_detail)
    reconstructed = pywt.waverec2(denoised_coeffs, wavelet="db4")
    # Clip and return as uint8
    reconstructed = np.clip(reconstructed, 0, 255).astype(np.uint8)
    # Crop to original size if wavelet padding added pixels
    return reconstructed[: gray.shape[0], : gray.shape[1]]


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def enhance_image(bgr: np.ndarray, cfg: EnhancerConfig | None = None) -> np.ndarray:
    """
    Full enhancement pipeline.

    Parameters
    ----------
    bgr : np.ndarray
        Input image in BGR format (HxWx3 or HxW grayscale).
    cfg : EnhancerConfig, optional
        Pipeline configuration. Uses defaults if None.

    Returns
    -------
    np.ndarray
        Enhanced image (BGR 3-channel).
    """
    if cfg is None:
        cfg = EnhancerConfig()

    # Work in grayscale
    if bgr.ndim == 3:
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
    else:
        gray = bgr.copy()

    # Stage 1: Wavelet denoising (pre-CLAHE for better results)
    if cfg.wavelet_denoise:
        gray = _wavelet_denoise(gray, cfg.wavelet_threshold)

    # Stage 2: CLAHE
    gray = _apply_clahe(gray, cfg)

    # Stage 3: Bilateral smoothing
    gray = _bilateral_denoise(gray, cfg)

    # Stage 4: Unsharp masking
    gray = _unsharp_mask(gray, cfg)

    # Stage 5: Gamma correction
    gray = _gamma_correction(gray, cfg.gamma)

    # Output as 3-channel BGR
    if cfg.output_colorspace == "bgr":
        return cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
    return gray


def enhance_with_params(
    bgr: np.ndarray,
    clahe_clip: float = 3.0,
    gamma: float = 1.0,
    sharpen_amount: float = 1.5,
    denoise: bool = True,
) -> np.ndarray:
    """Convenience wrapper with named parameters (used by the router)."""
    cfg = EnhancerConfig(
        clahe_clip_limit=clahe_clip,
        gamma=gamma,
        unsharp_amount=sharpen_amount,
        wavelet_denoise=denoise,
    )
    return enhance_image(bgr, cfg)
