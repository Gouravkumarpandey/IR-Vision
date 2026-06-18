import { useEffect, useRef, useState } from 'react';

export default function ImageComparison({ leftSrc, rightSrc, leftLabel = 'Original', rightLabel = 'Processed' }) {
  const containerRef = useRef(null);
  const [position, setPosition] = useState(50); // percent
  const dragging = useRef(false);

  useEffect(() => {
    setPosition(50);
  }, [leftSrc, rightSrc]);

  function getPercent(clientX) {
    const rect = containerRef.current.getBoundingClientRect();
    const pct = ((clientX - rect.left) / rect.width) * 100;
    return Math.min(100, Math.max(0, pct));
  }

  function onMouseDown(e) {
    dragging.current = true;
    e.preventDefault();
  }

  useEffect(() => {
    function onMouseMove(e) {
      if (!dragging.current || !containerRef.current) return;
      setPosition(getPercent(e.clientX));
    }
    function onMouseUp() { dragging.current = false; }
    function onTouchMove(e) {
      if (!dragging.current || !containerRef.current) return;
      setPosition(getPercent(e.touches[0].clientX));
    }
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    window.addEventListener('touchmove', onTouchMove);
    window.addEventListener('touchend', onMouseUp);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onMouseUp);
    };
  }, []);

  if (!leftSrc || !rightSrc) return null;

  return (
    <div
      ref={containerRef}
      className="comparison-container"
      onMouseDown={onMouseDown}
      onTouchStart={onMouseDown}
    >
      {/* Right (processed) — full width base */}
      <img src={rightSrc} alt={rightLabel} className="comparison-img" draggable={false} />

      {/* Left (original) — clipped */}
      <div className="comparison-overlay" style={{ width: `${position}%` }}>
        <img
          src={leftSrc}
          alt={leftLabel}
          style={{ width: containerRef.current?.offsetWidth + 'px' || '100%' }}
          draggable={false}
        />
      </div>

      {/* Divider */}
      <div className="comparison-divider" style={{ left: `${position}%` }}>
        <div className="comparison-handle" onMouseDown={onMouseDown} onTouchStart={onMouseDown}>
          ⇔
        </div>
      </div>

      {/* Labels */}
      <span className="comparison-label left">{leftLabel}</span>
      <span className="comparison-label right">{rightLabel}</span>
    </div>
  );
}
