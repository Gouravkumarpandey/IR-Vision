import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { checkHealth, getModelInfo } from '../services/api';

const FEATURES = [
  {
    id: 'feature-enhance',
    icon: '⚡',
    title: 'IR Enhancement',
    desc: 'CLAHE + wavelet denoising + adaptive sharpening for crisp structural detail.',
    to: '/enhance',
    gradient: 'linear-gradient(135deg, rgba(0,212,255,0.15), rgba(0,212,255,0.05))',
    border: 'rgba(0,212,255,0.3)',
  },
  {
    id: 'feature-colorize',
    icon: '🎨',
    title: 'False-Color Mapping',
    desc: '11 scientific palettes — turbo, inferno, NDVI and more for optimal interpretation.',
    to: '/colorize',
    gradient: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(124,58,237,0.05))',
    border: 'rgba(124,58,237,0.3)',
  },
  {
    id: 'feature-detect',
    icon: '🎯',
    title: 'Object Detection',
    desc: 'YOLOv8 neural network detects vehicles, people, buildings with bounding boxes.',
    to: '/detect',
    gradient: 'linear-gradient(135deg, rgba(255,124,58,0.15), rgba(255,124,58,0.05))',
    border: 'rgba(255,124,58,0.3)',
  },
  {
    id: 'feature-pipeline',
    icon: '🚀',
    title: 'Full Pipeline',
    desc: 'Upload once — enhance, colorize and detect in a single end-to-end call.',
    to: '/pipeline',
    gradient: 'linear-gradient(135deg, rgba(0,255,179,0.15), rgba(0,255,179,0.05))',
    border: 'rgba(0,255,179,0.3)',
  },
];

const TECH_STACK = [
  { label: 'Enhancement', value: 'CLAHE + Wavelet + Bilateral' },
  { label: 'Colorization', value: '11 Scientific Palettes' },
  { label: 'Detection',    value: 'YOLOv8n (COCO 80 classes)' },
  { label: 'Backend',      value: 'FastAPI + Python' },
  { label: 'Frontend',     value: 'React + Vite' },
];

export default function Dashboard() {
  const [health, setHealth] = useState(null);
  const [modelInfo, setModelInfo] = useState(null);

  useEffect(() => {
    checkHealth()
      .then(setHealth)
      .catch(() => setHealth({ status: 'error' }));
    getModelInfo()
      .then(setModelInfo)
      .catch(() => {});
  }, []);

  const isOnline = health?.status === 'ok';

  return (
    <div className="page-container fade-in">
      {/* Hero */}
      <div className="hero-card">
        <div className="hero-title">
          <span className="hero-gradient-text">IR Satellite Image</span>
          <br />Intelligence Platform
        </div>
        <p className="hero-description">
          Transform raw infrared satellite imagery into actionable intelligence.
          Enhance structural detail, apply scientific false-color palettes, and
          automatically detect objects — all in a unified, real-time pipeline.
        </p>
        <div className="hero-actions">
          <Link to="/pipeline" className="btn btn-primary btn-lg" id="hero-pipeline-btn">
            🚀 Launch Pipeline
          </Link>
          <Link to="/enhance" className="btn btn-secondary btn-lg" id="hero-enhance-btn">
            ⚡ Try Enhancement
          </Link>
        </div>
      </div>

      {/* Status Row */}
      <div className="stats-row">
        <div className="stat-chip">
          <div className="stat-chip-icon" style={{ background: 'rgba(0,212,255,0.1)' }}>🛰️</div>
          <div>
            <div className="stat-chip-value">4</div>
            <div className="stat-chip-label">API Endpoints</div>
          </div>
        </div>
        <div className="stat-chip">
          <div className="stat-chip-icon" style={{ background: 'rgba(124,58,237,0.1)' }}>🎨</div>
          <div>
            <div className="stat-chip-value">11</div>
            <div className="stat-chip-label">Color Palettes</div>
          </div>
        </div>
        <div className="stat-chip">
          <div className="stat-chip-icon" style={{ background: 'rgba(255,124,58,0.1)' }}>🎯</div>
          <div>
            <div className="stat-chip-value">{modelInfo?.classes ?? '—'}</div>
            <div className="stat-chip-label">YOLO Classes</div>
          </div>
        </div>
        <div className="stat-chip">
          <div className="stat-chip-icon" style={{ background: isOnline ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)' }}>
            {isOnline ? '✅' : '⚠️'}
          </div>
          <div>
            <div className="stat-chip-value" style={{ fontSize: '14px', marginTop: '2px' }}>
              {health === null ? 'Checking…' : isOnline ? 'Online' : 'Offline'}
            </div>
            <div className="stat-chip-label">API Status</div>
          </div>
        </div>
      </div>

      {/* Feature Cards */}
      <div className="mb-md">
        <div className="text-muted text-sm" style={{ textTransform: 'uppercase', fontWeight: 600, letterSpacing: '1.5px', marginBottom: '16px' }}>
          Core Capabilities
        </div>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <Link
              key={f.id}
              id={f.id}
              to={f.to}
              className="feature-card"
              style={{ background: f.gradient, borderColor: f.border }}
            >
              <span className="feature-icon">{f.icon}</span>
              <div className="feature-title">{f.title}</div>
              <div className="feature-desc">{f.desc}</div>
            </Link>
          ))}
        </div>
      </div>

      {/* Tech Stack */}
      <div className="card mt-lg">
        <div className="card-header">
          <div className="card-title">🔬 Technology Stack</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {TECH_STACK.map((t, i) => (
            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: i < TECH_STACK.length - 1 ? '1px solid var(--border)' : 'none' }}>
              <span className="text-secondary text-sm">{t.label}</span>
              <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--accent-cyan)', fontFamily: 'JetBrains Mono, monospace' }}>{t.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
