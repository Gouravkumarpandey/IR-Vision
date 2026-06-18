"""
ISRO IR Image Processing API
==============================
FastAPI application entry point.

Endpoints
---------
  POST /enhance          — structural enhancement of IR images
  POST /colorize         — false-color palette colorization
  POST /colorize/palettes — list available palettes
  POST /detect           — YOLOv8 object detection
  GET  /detect/model-info — loaded model info
  POST /pipeline         — full end-to-end pipeline
  GET  /health           — health check
  GET  /docs             — Swagger UI (auto-generated)
  GET  /redoc            — ReDoc (auto-generated)
"""
from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from routers import enhance, colorize, detect, pipeline
from services.detector import load_model

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)-8s | %(name)s — %(message)s",
)
logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Lifespan: load model once at startup
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("🚀 Starting IR Processing API — loading YOLO model...")
    load_model("yolov8n.pt")
    logger.info("✅ Startup complete.")
    yield
    logger.info("🛑 Shutting down IR Processing API.")


# ---------------------------------------------------------------------------
# App factory
# ---------------------------------------------------------------------------

app = FastAPI(
    title="ISRO IR Image Processing API",
    description=(
        "End-to-end framework for infrared satellite image enhancement, "
        "false-color colorization, and automated object detection. "
        "Built for improved situational awareness and computer vision pipelines."
    ),
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS — allow React dev server
# ---------------------------------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # Vite dev
        "http://localhost:3000",  # CRA dev (fallback)
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------

app.include_router(enhance.router)
app.include_router(colorize.router)
app.include_router(detect.router)
app.include_router(pipeline.router)


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------

@app.get("/health", tags=["System"], summary="Health check")
async def health() -> JSONResponse:
    from services.detector import get_model_info
    model_info = get_model_info()
    return JSONResponse({
        "status": "ok",
        "model_loaded": model_info.get("loaded", False),
        "model": model_info.get("model"),
        "version": "1.0.0",
    })


@app.get("/", tags=["System"], include_in_schema=False)
async def root() -> JSONResponse:
    return JSONResponse({
        "message": "ISRO IR Image Processing API",
        "docs": "/docs",
        "health": "/health",
    })
