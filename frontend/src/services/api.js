import axios from 'axios';

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 120000, // 2 min for large images
});

// ── Helpers ──────────────────────────────────────────────────────────────────

function buildFormData(file, params = {}) {
  const fd = new FormData();
  fd.append('file', file);
  Object.entries(params).forEach(([key, val]) => {
    fd.append(key, val);
  });
  return fd;
}

// ── Health ────────────────────────────────────────────────────────────────────

export async function checkHealth() {
  const res = await api.get('/health');
  return res.data;
}

// ── Palettes ──────────────────────────────────────────────────────────────────

export async function getPalettes() {
  const res = await api.get('/colorize/palettes');
  return res.data.palettes;
}

// ── Model Info ────────────────────────────────────────────────────────────────

export async function getModelInfo() {
  const res = await api.get('/detect/model-info');
  return res.data;
}

// ── Enhance ───────────────────────────────────────────────────────────────────

export async function enhanceImage(file, params = {}) {
  const fd = buildFormData(file, {
    clahe_clip: params.claheClip ?? 3.0,
    gamma: params.gamma ?? 1.0,
    sharpen_amount: params.sharpenAmount ?? 1.5,
    denoise: params.denoise ?? true,
  });
  const res = await api.post('/enhance', fd);
  return res.data;
}

// ── Colorize ──────────────────────────────────────────────────────────────────

export async function colorizeImage(file, params = {}) {
  const fd = buildFormData(file, {
    palette: params.palette ?? 'turbo',
    stretch: params.stretch ?? true,
    blend: params.blend ?? 0.0,
  });
  const res = await api.post('/colorize', fd);
  return res.data;
}

// ── Detect ────────────────────────────────────────────────────────────────────

export async function detectObjects(file, params = {}) {
  const fd = buildFormData(file, {
    confidence: params.confidence ?? 0.25,
    iou: params.iou ?? 0.45,
  });
  const res = await api.post('/detect', fd);
  return res.data;
}

// ── Pipeline ──────────────────────────────────────────────────────────────────

export async function runPipeline(file, params = {}) {
  const fd = buildFormData(file, {
    clahe_clip: params.claheClip ?? 3.0,
    gamma: params.gamma ?? 1.0,
    sharpen_amount: params.sharpenAmount ?? 1.5,
    denoise: params.denoise ?? true,
    palette: params.palette ?? 'turbo',
    stretch: params.stretch ?? true,
    confidence: params.confidence ?? 0.25,
    iou: params.iou ?? 0.45,
    run_detection: params.runDetection ?? true,
  });
  const res = await api.post('/pipeline', fd);
  return res.data;
}

export default api;
