import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import Enhance from './pages/Enhance';
import Colorize from './pages/Colorize';
import Detect from './pages/Detect';
import Pipeline from './pages/Pipeline';

const PAGE_TITLES = {
  '/':         { title: 'Dashboard',        sub: 'ISRO IR Intelligence Platform' },
  '/enhance':  { title: '⚡ Enhancement',    sub: 'Structural IR image enhancement' },
  '/colorize': { title: '🎨 Colorization',   sub: 'False-color palette mapping' },
  '/detect':   { title: '🎯 Detection',      sub: 'YOLOv8 object detection' },
  '/pipeline': { title: '🚀 Full Pipeline',  sub: 'End-to-end IR processing' },
};

function TopBar() {
  const location = useLocation();
  const info = PAGE_TITLES[location.pathname] || PAGE_TITLES['/'];
  return (
    <div className="topbar">
      <div>
        <div className="topbar-title">{info.title}</div>
        <div className="topbar-subtitle">{info.sub}</div>
      </div>
      <div className="topbar-spacer" />
      <div className="topbar-chip">
        🛰️ ISRO IR Platform v1.0
      </div>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-layout scanline-effect">
      <Sidebar />
      <div className="main-content">
        <TopBar />
        <Routes>
          <Route path="/"         element={<Dashboard />} />
          <Route path="/enhance"  element={<Enhance />} />
          <Route path="/colorize" element={<Colorize />} />
          <Route path="/detect"   element={<Detect />} />
          <Route path="/pipeline" element={<Pipeline />} />
        </Routes>
      </div>
    </div>
  );
}
