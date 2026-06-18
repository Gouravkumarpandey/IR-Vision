import { useEffect, useState } from 'react';
import ImageUpload from '../components/ImageUpload';
import ImageComparison from '../components/ImageComparison';
import PaletteSelector from '../components/PaletteSelector';
import { colorizeImage, getPalettes } from '../services/api';

export default function Colorize() {
  const [file, setFile] = useState(null);
  const [palettes, setPalettes] = useState([]);
  const [selectedPalette, setSelectedPalette] = useState('turbo');
  const [stretch, setStretch] = useState(true);
  const [blend, setBlend] = useState(0.0);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    getPalettes().then(setPalettes).catch(console.error);
  }, []);

  async function handleColorize() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await colorizeImage(file, { palette: selectedPalette, stretch, blend });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.detail || err.message || 'Colorization failed');
    } finally {
      setLoading(false);
    }
  }

  function downloadResult() {
    if (!result?.colorized) return;
    const link = document.createElement('a');
    link.href = result.colorized;
    link.download = `colorized_${selectedPalette}.png`;
    link.click();
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>🎨 False-Color Colorization</h1>
        <p>Transform grayscale infrared imagery using scientifically-established colormaps. Choose from 11 palettes used in satellite remote sensing products.</p>
      </div>

      <div className="grid-2">
        {/* Left */}
        <div className="control-panel">
          <div className="card">
            <div className="card-header">
              <div className="card-title">📂 Input Image</div>
            </div>
            <ImageUpload onFileSelect={setFile} label="Upload IR / Grayscale Image" />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">🖌️ Color Palette</div>
            </div>
            {palettes.length > 0 ? (
              <PaletteSelector
                palettes={palettes}
                selected={selectedPalette}
                onChange={setSelectedPalette}
              />
            ) : (
              <div className="text-muted text-sm">Loading palettes…</div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">⚙️ Options</div>
            </div>
            <div className="control-panel">
              <label className="form-toggle">
                <div
                  className={`toggle-switch ${stretch ? 'on' : ''}`}
                  id="stretch-toggle"
                  onClick={() => setStretch(!stretch)}
                  role="switch"
                  aria-checked={stretch}
                />
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                  Histogram Stretch (recommended)
                </span>
              </label>

              <div className="form-group">
                <label className="form-label">Gray Blend — {Math.round(blend * 100)}%</label>
                <input
                  id="blend-slider"
                  type="range" min="0" max="1" step="0.05"
                  value={blend}
                  onChange={(e) => setBlend(parseFloat(e.target.value))}
                  className="form-range"
                />
                <div className="flex justify-between text-xs text-muted">
                  <span>Pure Color (0%)</span><span>Grayscale (100%)</span>
                </div>
              </div>
            </div>

            <button
              id="colorize-submit-btn"
              className="btn btn-primary w-full mt-lg"
              onClick={handleColorize}
              disabled={!file || loading}
            >
              {loading ? <><div className="btn-spinner" /> Colorizing…</> : '🎨 Colorize Image'}
            </button>
          </div>

          {error && <div className="alert alert-error">⚠️ {error}</div>}
        </div>

        {/* Right */}
        <div className="control-panel">
          {result ? (
            <>
              <div className="card">
                <div className="card-header">
                  <div className="card-title">🔍 Before / After</div>
                  <button id="colorize-download-btn" className="btn btn-secondary btn-sm" onClick={downloadResult}>
                    ⬇ Download
                  </button>
                </div>
                <ImageComparison
                  leftSrc={result.original}
                  rightSrc={result.colorized}
                  leftLabel="Infrared"
                  rightLabel={selectedPalette.toUpperCase()}
                />
              </div>

              <div className="card">
                <div className="card-title mb-md">📊 Colorization Info</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {[
                    ['Palette',    result.metadata.palette],
                    ['Dimensions', `${result.metadata.width} × ${result.metadata.height} px`],
                    ['Stretch',    result.metadata.stretch ? 'Enabled' : 'Disabled'],
                    ['Gray Blend', `${Math.round(result.metadata.blend * 100)}%`],
                  ].map(([k, v]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: '13px' }}>
                      <span className="text-secondary">{k}</span>
                      <span className="text-mono" style={{ color: 'var(--accent-cyan)', textTransform: 'capitalize' }}>{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="card" style={{ flex: 1 }}>
              <div className="result-panel">
                <div className="result-panel-placeholder">
                  <div className="result-panel-placeholder-icon">🎨</div>
                  <div>Select a palette and click <strong>Colorize Image</strong></div>
                  <div className="text-muted text-sm">Drag the slider to compare with original</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
