import { NavLink, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { checkHealth } from '../services/api';

const NAV = [
  { to: '/',         label: 'Dashboard', icon: '🏠' },
  { to: '/enhance',  label: 'Enhance',   icon: '⚡', badge: 'CLAHE' },
  { to: '/colorize', label: 'Colorize',  icon: '🎨', badge: '11 palettes' },
  { to: '/detect',   label: 'Detect',    icon: '🎯', badge: 'YOLOv8' },
  { to: '/pipeline', label: 'Pipeline',  icon: '🚀', badge: 'E2E' },
];

export default function Sidebar() {
  const [online, setOnline] = useState(null);
  const location = useLocation();

  useEffect(() => {
    checkHealth()
      .then(() => setOnline(true))
      .catch(() => setOnline(false));
  }, []);

  return (
    <nav className="sidebar" role="navigation" aria-label="Main navigation">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="sidebar-logo-icon">🛰️</div>
        <div className="sidebar-logo-text">
          <span className="sidebar-logo-title">IR Vision</span>
          <span className="sidebar-logo-sub">ISRO Platform</span>
        </div>
      </div>

      {/* Nav */}
      <div className="sidebar-nav">
        <div className="nav-section-label">Navigation</div>
        {NAV.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/'}
            id={`nav-${item.label.toLowerCase()}`}
            className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
            {item.badge && (
              <span className="nav-badge">{item.badge}</span>
            )}
          </NavLink>
        ))}
      </div>

      {/* Footer */}
      <div className="sidebar-footer">
        <div className="sidebar-status">
          <div className={`status-dot ${online === false ? 'offline' : ''}`} />
          <span>
            {online === null ? 'Checking API…' : online ? 'API Connected' : 'API Offline'}
          </span>
        </div>
        <div style={{ marginTop: '8px', fontSize: '10px', color: 'var(--text-muted)' }}>
          FastAPI · YOLOv8 · OpenCV
        </div>
      </div>
    </nav>
  );
}
