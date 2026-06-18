import { useState } from 'react';
import ImageUpload from '../components/ImageUpload';
import ImageComparison from '../components/ImageComparison';
import { enhanceImage } from '../services/api';

export default function Enhance() {
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  // Params
  const [claheClip, setClaheClip] = useState(3.0);
  const [gamma, setGamma] = useState(1.0);
  const [sharpenAmount, setSharpenAmount] = useState(1.5);
  const [denoise, setDenoise] = useState(true);

  async function handleEnhance() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await enhanceImage(file, { claheClip, gamma, sharpenAmount, denoise });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Enhancement failed');
    } finally {
      setLoading(false);
    }
  }

  function downloadResult() {
    if (!result?.enhanced) return;
    const link = document.createElement('a');
    link.href = result.enhanced;
    link.download = 'enhanced_ir.png';
    link.click();
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>⚡ IR Enhancement</h1>
        <p>Apply multi-stage structural enhancement to infrared satellite images. Wavelet denoising, CLAHE, bilateral filtering, and edge sharpening in one pipeline.</p>
      </div>

      <div className="grid-2">
        {/* Left: Controls */}
        <div className="control-panel">
          <div className="card">
            <div className="card-header">
              <div className="card-title">📂 Input Image</div>
            </div>
            <ImageUpload onFileSelect={setFile} label="Upload IR / Grayscale Image" />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">⚙️ Parameters</div>
            </div>

            <div className="control-panel">
              <div className="form-group">
                <label className="form-label">CLAHE Clip Limit — {claheClip.toFixed(1)}</label>
                <input
                  id="clahe-clip-slider"
                  type="range" min="0.5" max="10" step="0.5"
                  value={claheClip}
                  onChange={(e) => setClaheClip(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>Subtle (0.5)</span><span>Strong (10)</span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Gamma Correction — {gamma.toFixed(2)}</label>
                <input
                  id="gamma-slider"
                  type="range" min="0.3" max="3.0" step="0.1"
                  value={gamma}
                  onChange={(e) => setGamma(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>Bright (0.3)</span><span>Dark (3.0)</span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Sharpening Amount — {sharpenAmount.toFixed(1)}</label>
                <input
                  id="sharpen-slider"
                  type="range" min="0" max="5" step="0.5"
                  value={sharpenAmount}
                  onChange={(e) => setSharpenAmount(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>None (0)</span><span>Max (5)</span>
                </div>
              </div>

              <label className="form-toggle" htmlFor="denoise-toggle">
                <div
                  id="denoise-toggle"
                  className={`toggle-switch ${denoise ? 'on' : ''}`}
                  onClick={() => setDenoise(!denoise)}
                  role="switch"
                  aria-checked={denoise}
                />
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Wavelet Denoising
                </span>
              </label>
            </div>

            <button
              id="enhance-submit-btn"
              className="btn btn-primary w-full mt-lg"
              onClick={handleEnhance}
              disabled={!file || loading}
            >
              {loading ? <><div className="btn-spinner" /> Processing…</> : '⚡ Enhance Image'}
            </button>
          </div>

          {error && (
            <div className="alert alert-error">⚠️ {error}</div>
          )}
        </div>

        {/* Right: Results */}
        <div className="control-panel">
          {result ? (
            <>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">🔍 Before / After Comparison</div>
                  <button id="enhance-download-btn" className="btn btn-secondary btn-sm" onClick={downloadResult}>
                    ⬇ Download
                  </button>
                </div>
                <ImageComparison
                  leftSrc={result.original}
                  rightSrc={result.enhanced}
                  leftLabel="Original"
                  rightLabel="Enhanced"
                />
              </div>

              <div className="card">
                <div className="card-title mb-md">📊 Image Metadata</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    ['Dimensions', `${result.metadata.width} × ${result.metadata.height} px`],
                    ['Channels', result.metadata.channels],
                    ['CLAHE Clip', result.metadata.params.clahe_clip],
                    ['Gamma', result.metadata.params.gamma],
                    ['Sharpen', result.metadata.params.sharpen_amount],
                    ['Denoising', result.metadata.params.denoise ? 'On' : 'Off'],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                      <span className="text-secondary">{k}</span>
                      <span className="text-mono" style={{ color: 'var(--accent-cyan)' }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="card" style={{ flex: 1 }}>
              <div className="result-panel">
                <div className="result-panel-placeholder">
                  <div className="result-panel-placeholder-icon">⚡</div>
                  <div>Upload an IR image and click <strong>Enhance Image</strong></div>
                  <div className="text-muted text-sm">Results will appear here with a comparison slider</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
