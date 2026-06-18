import { useEffect, useState } from 'react';
import ImageUpload from '../components/ImageUpload';
import StepProgress from '../components/StepProgress';
import PaletteSelector from '../components/PaletteSelector';
import { runPipeline, getPalettes } from '../services/api';

const STAGE_LABELS = {
  original:  { label: 'Original IR',   icon: '🛰️' },
  enhanced:  { label: 'Enhanced',       icon: '⚡' },
  colorized: { label: 'Colorized',      icon: '🎨' },
  annotated: { label: 'Detected',       icon: '🎯' },
};

const BADGE_COLORS = [
  '#00d4ff','#7c3aed','#ff7c3a','#00ffb3','#f59e0b','#3b82f6','#ef4444','#22c55e',
];

export default function Pipeline() {
  const [file, setFile] = useState(null);
  const [palettes, setPalettes] = useState([]);
  const [selectedPalette, setSelectedPalette] = useState('turbo');
  const [runDetection, setRunDetection] = useState(true);
  const [confidence, setConfidence] = useState(0.25);
  const [claheClip, setClaheClip] = useState(3.0);
  const [gamma, setGamma] = useState(1.0);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [activeStage, setActiveStage] = useState('annotated');

  useEffect(() => {
    getPalettes().then(setPalettes).catch(console.error);
  }, []);

  async function handleRun() {
    if (!file) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setStep(1);

    try {
      // Simulate step animation
      const stepTimer = setInterval(() => {
        setStep(prev => {
          if (prev >= 3) { clearInterval(stepTimer); return 3; }
          return prev + 1;
        });
      }, 800);

      const data = await runPipeline(file, {
        claheClip, gamma,
        palette: selectedPalette,
        confidence,
        runDetection,
      });

      clearInterval(stepTimer);
      setStep(4); // done
      setResult(data);
      setActiveStage(runDetection ? 'annotated' : 'colorized');
    } catch (err) {
      setStep(0);
      setError(err.response?.data?.detail || err.message || 'Pipeline failed');
    } finally {
      setLoading(false);
    }
  }

  function downloadStage(stageKey) {
    if (!result?.stages?.[stageKey]) return;
    const link = document.createElement('a');
    link.href = result.stages[stageKey];
    link.download = `isro_${stageKey}.png`;
    link.click();
  }

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h1>🚀 Full Pipeline</h1>
        <p>End-to-end processing in a single request. Upload a raw IR image and watch it transform through enhancement → colorization → object detection.</p>
      </div>

      {/* Progress */}
      {(loading || step > 0) && <StepProgress currentStep={step} />}

      <div className="grid-2">
        {/* Left: Config */}
        <div className="control-panel">
          <div className="card">
            <div className="card-header">
              <div className="card-title">📂 Input Image</div>
            </div>
            <ImageUpload onFileSelect={setFile} label="Upload Raw IR Satellite Image" />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">⚡ Enhancement</div>
            </div>
            <div className="control-panel">
              <div className="form-group">
                <label className="form-label">CLAHE Clip — {claheClip.toFixed(1)}</label>
                <input id="pipeline-clahe" type="range" min="0.5" max="10" step="0.5" value={claheClip}
                  onChange={e => setClaheClip(parseFloat(e.target.value))} className="form-range" />
              </div>
              <div className="form-group">
                <label className="form-label">Gamma — {gamma.toFixed(2)}</label>
                <input id="pipeline-gamma" type="range" min="0.3" max="3.0" step="0.1" value={gamma}
                  onChange={e => setGamma(parseFloat(e.target.value))} className="form-range" />
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">🎨 Colorization Palette</div>
            </div>
            <PaletteSelector palettes={palettes} selected={selectedPalette} onChange={setSelectedPalette} />
          </div>

          <div className="card">
            <div className="card-header">
              <div className="card-title">🎯 Detection</div>
            </div>
            <div className="control-panel">
              <label className="form-toggle">
                <div
                  id="run-detection-toggle"
                  className={`toggle-switch ${runDetection ? 'on' : ''}`}
                  onClick={() => setRunDetection(!runDetection)}
                  role="switch"
                  aria-checked={runDetection}
                />
                <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Run Object Detection</span>
              </label>

              {runDetection && (
                <div className="form-group">
                  <label className="form-label">Confidence — {Math.round(confidence * 100)}%</label>
                  <input id="pipeline-confidence" type="range" min="0.05" max="0.95" step="0.05" value={confidence}
                    onChange={e => setConfidence(parseFloat(e.target.value))} className="form-range" />
                </div>
              )}
            </div>
          </div>

          <button
            id="pipeline-run-btn"
            className="btn btn-primary btn-lg w-full"
            onClick={handleRun}
            disabled={!file || loading}
          >
            {loading
              ? <><div className="btn-spinner" /> Processing Pipeline…</>
              : '🚀 Run Full Pipeline'}
          </button>

          {error && <div className="alert alert-error">⚠️ {error}</div>}
        </div>

        {/* Right: Results */}
        <div className="control-panel">
          {result ? (
            <>
              {/* Stage selector tabs */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {Object.entries(STAGE_LABELS).map(([key, { label, icon }]) => (
                  result.stages[key] && (
                    <button
                      key={key}
                      id={`stage-tab-${key}`}
                      className={`btn btn-sm ${activeStage === key ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setActiveStage(key)}
                    >
                      {icon} {label}
                    </button>
                  )
                ))}
              </div>

              {/* Active stage image */}
              <div className="card">
                <div className="card-header">
                  <div className="card-title">
                    {STAGE_LABELS[activeStage]?.icon} {STAGE_LABELS[activeStage]?.label}
                  </div>
                  <button
                    id={`download-stage-${activeStage}`}
                    className="btn btn-secondary btn-sm"
                    onClick={() => downloadStage(activeStage)}
                  >
                    ⬇ Download
                  </button>
                </div>
                <div className="result-panel">
                  <img
                    src={result.stages[activeStage]}
                    alt={activeStage}
                    className="result-panel-img"
                  />
                </div>
              </div>

              {/* 2×2 thumbnail grid */}
              <div className="pipeline-stages">
                {Object.entries(STAGE_LABELS).map(([key, { label, icon }]) => (
                  result.stages[key] && (
                    <div
                      key={key}
                      className="result-panel"
                      style={{ cursor: 'pointer', opacity: activeStage === key ? 1 : 0.6, transition: 'opacity 0.2s' }}
                      onClick={() => setActiveStage(key)}
                      id={`stage-thumb-${key}`}
                    >
                      <div className="result-panel-header">{icon} {label}</div>
                      <img src={result.stages[key]} alt={label} style={{ width: '100%', height: '80px', objectFit: 'cover' }} />
                    </div>
                  )
                ))}
              </div>

              {/* Detection summary */}
              {result.summary.total > 0 && (
                <div className="card">
                  <div className="card-title mb-md">🎯 Detected Objects ({result.summary.total})</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                    {Object.entries(result.summary.by_class).map(([cls, count], i) => (
                      <span key={cls} style={{
                        padding: '4px 12px',
                        borderRadius: 'var(--radius-full)',
                        fontSize: '12px',
                        fontWeight: 700,
                        background: BADGE_COLORS[i % BADGE_COLORS.length] + '22',
                        border: `1px solid ${BADGE_COLORS[i % BADGE_COLORS.length]}55`,
                        color: BADGE_COLORS[i % BADGE_COLORS.length],
                        textTransform: 'capitalize',
                      }}>
                        {cls} × {count}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card" style={{ flex: 1 }}>
              <div className="result-panel">
                <div className="result-panel-placeholder">
                  <div className="result-panel-placeholder-icon">🚀</div>
                  <div>Configure and launch the pipeline</div>
                  <div className="text-muted text-sm">All 4 processing stages will appear here</div>
                  <div style={{ marginTop: '16px', display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' }}>
                    {['🛰️ Original', '⚡ Enhanced', '🎨 Colorized', '🎯 Detected'].map(s => (
                      <span key={s} style={{ padding: '4px 10px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-full)', fontSize: '11px', color: 'var(--text-muted)' }}>{s}</span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
