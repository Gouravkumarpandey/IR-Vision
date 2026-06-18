import { useState } from 'react';
import ImageUpload from '../components/ImageUpload';
import { detectObjects } from '../services/api';

const BADGE_COLORS = [
  '#00d4ff', '#7c3aed', '#ff7c3a', '#00ffb3',
  '#f59e0b', '#3b82f6', '#ef4444', '#22c55e',
];

function classColor(classId) {
  return BADGE_COLORS[classId % BADGE_COLORS.length];
}

export default function Detect() {
  const [file, setFile] = useState(null);
  const [confidence, setConfidence] = useState(0.25);
  const [iou, setIou] = useState(0.45);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function handleDetect() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await detectObjects(file, { confidence, iou });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Detection failed');
    } finally {
      setLoading(false);
    }
  }

  function downloadAnnotated() {
    if (!result?.annotated) return;
    const link = document.createElement('a');
    link.href = result.annotated;
    link.download = 'detected_objects.png';
    link.click();
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>🎯 Object Detection</h1>
        <p>YOLOv8 neural network identifies and localizes objects — vehicles, buildings, people — in infrared or colorized satellite imagery.</p>
      </div>

      <div className="grid-2">
        {/* Controls */}
        <div className="control-panel">
          <div className="card">
            <div className="card-header">
              <div className="card-title">📂 Input Image</div>
            </div>
            <ImageUpload onFileSelect={setFile} label="Upload IR or Colorized Image" />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">⚙️ Detection Parameters</div>
            </div>
            <div className="control-panel">
              <div className="form-group">
                <label className="form-label">Confidence Threshold — {Math.round(confidence * 100)}%</label>
                <input
                  id="confidence-slider"
                  type="range" min="0.05" max="0.95" step="0.05"
                  value={confidence}
                  onChange={(e) => setConfidence(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>Sensitive (5%)</span><span>Strict (95%)</span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">NMS IoU Threshold — {Math.round(iou * 100)}%</label>
                <input
                  id="iou-slider"
                  type="range" min="0.1" max="0.9" step="0.05"
                  value={iou}
                  onChange={(e) => setIou(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>Tight (10%)</span><span>Loose (90%)</span>
                </div>
              </div>
            </div>

            <button
              id="detect-submit-btn"
              className="btn btn-primary w-full mt-lg"
              onClick={handleDetect}
              disabled={!file || loading}
            >
              {loading ? <><div className="btn-spinner" /> Detecting…</> : '🎯 Run Detection'}
            </button>
          </div>

          {error && <div className="alert alert-error">⚠️ {error}</div>}

          {result && (
            <div className="card">
              <div className="card-header">
                <div className="card-title">📊 Summary</div>
              </div>
              <div className="stats-row" style={{ marginBottom: 0 }}>
                <div className="stat-chip">
                  <div className="stat-chip-icon" style={{ background: 'rgba(0,212,255,0.1)' }}>🎯</div>
                  <div>
                    <div className="stat-chip-value">{result.summary.total}</div>
                    <div className="stat-chip-label">Objects Found</div>
                  </div>
                </div>
                <div className="stat-chip">
                  <div className="stat-chip-icon" style={{ background: 'rgba(124,58,237,0.1)' }}>🏷️</div>
                  <div>
                    <div className="stat-chip-value">{Object.keys(result.summary.by_class).length}</div>
                    <div className="stat-chip-label">Unique Classes</div>
                  </div>
                </div>
              </div>

              {Object.keys(result.summary.by_class).length > 0 && (
                <div style={{ marginTop: '12px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {Object.entries(result.summary.by_class).map(([cls, count], i) => (
                    <span key={cls} style={{
                      padding: '4px 10px',
                      borderRadius: 'var(--radius-full)',
                      fontSize: '11px',
                      fontWeight: 700,
                      background: classColor(i) + '22',
                      border: `1px solid ${classColor(i)}55`,
                      color: classColor(i),
                      textTransform: 'capitalize',
                    }}>
                      {cls} × {count}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Results */}
        <div className="control-panel">
          <div className="card" style={{ flex: 1 }}>
            <div className="card-header">
              <div className="card-title">🖼️ Annotated Output</div>
              {result && (
                <button id="detect-download-btn" className="btn btn-secondary btn-sm" onClick={downloadAnnotated}>
                  ⬇ Download
                </button>
              )}
            </div>
            <div className="result-panel">
              {loading && (
                <div className="loading-overlay">
                  <div className="spinner" />
                  <div className="loading-text">Running YOLOv8 inference…</div>
                </div>
              )}
              {result ? (
                <img src={result.annotated} alt="Detection result" className="result-panel-img" />
              ) : (
                <div className="result-panel-placeholder">
                  <div className="result-panel-placeholder-icon">🎯</div>
                  <div>Detection results will appear here</div>
                  <div className="text-muted text-sm">Bounding boxes drawn on detected objects</div>
                </div>
              )}
            </div>
          </div>

          {/* Detection list */}
          {result && result.detections.length > 0 && (
            <div className="card">
              <div className="card-title mb-md">
                🗂️ Detections ({result.detections.length})
              </div>
              <div className="detection-grid">
                {result.detections.map((d, i) => (
                  <div key={i} className="detection-item" id={`detection-item-${i}`}>
                    <span
                      className="detection-class-badge"
                      style={{
                        background: classColor(d.class_id) + '22',
                        border: `1px solid ${classColor(d.class_id)}55`,
                        color: classColor(d.class_id),
                      }}
                    >
                      {d.class_name}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div style={{ height: '3px', borderRadius: '99px', background: 'var(--border)', overflow: 'hidden' }}>
                        <div className="conf-bar" style={{ width: `${d.confidence * 100}%` }} />
                      </div>
                    </div>
                    <span className="detection-conf">{Math.round(d.confidence * 100)}%</span>
                    <span className="detection-bbox">
                      {d.bbox.width}×{d.bbox.height}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {result && result.detections.length === 0 && (
            <div className="alert alert-info">
              ℹ️ No objects detected above {Math.round(confidence * 100)}% confidence. Try lowering the threshold.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
