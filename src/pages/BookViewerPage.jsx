import React, { useState, useEffect, useRef } from 'react';
import { lsGet, lsSet, todayStr, yesterdayStr } from '../utils/helpers';

export default function BookViewerPage({ navigate }) {
  const query = new URLSearchParams(window.location.search);
  const fileUrl = query.get('file');
  const bookTitle = query.get('title') || 'Book Viewer';

  const [isTabActive, setIsTabActive] = useState(true);
  const [trackingStarted, setTrackingStarted] = useState(false);
  const [secondsToStart, setSecondsToStart] = useState(30);

  // Annotations state
  const [tool, setTool] = useState('pan'); // 'pan' | 'pencil' | 'textbox' | 'arrow' | 'eraser'
  const [isErasing, setIsErasing] = useState(false);
  const [annotations, setAnnotations] = useState(() => lsGet(`ldi_notes_${fileUrl}`, []));
  const [currentPath, setCurrentPath] = useState(null);
  const [arrowStart, setArrowStart] = useState(null);
  const [currentArrow, setCurrentArrow] = useState(null);
  // Eraser cursor live position
  const [eraserPos, setEraserPos] = useState(null);

  const overlayRef = useRef(null);
  const ERASER_RADIUS = 28;

  // Sync annotations to localStorage
  useEffect(() => {
    if (fileUrl) {
      lsSet(`ldi_notes_${fileUrl}`, annotations);
    }
  }, [annotations, fileUrl]);

  // Monitor tab focus, blur, and document visibility
  useEffect(() => {
    const handleVisibility = () => {
      setIsTabActive(document.visibilityState === 'visible');
    };
    const handleFocus = () => setIsTabActive(true);
    const handleBlur = () => setIsTabActive(false);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Hidden background tracking timer
  useEffect(() => {
    let timer;
    if (isTabActive) {
      timer = setInterval(() => {
        setSecondsToStart(prev => {
          if (prev <= 1) {
            setTrackingStarted(true);
            
            // Accumulate daily study session time
            const sessionKey = `ldi_session_${todayStr()}`;
            const session = lsGet(sessionKey, { totalMs: 0, goalReached: false });
            session.totalMs += 1000;
            const goalMin = lsGet('ldi_goal_minutes', 120);
            const goalMs = goalMin * 60 * 1000;
            if (session.totalMs >= goalMs && !session.goalReached) {
              session.goalReached = true;
              
              // Secure daily study streak
              const prevStreak = lsGet('ldi_streak', { count: 0, lastGoalDate: null });
              const today = todayStr(), yest = yesterdayStr();
              let newCount;
              if (prevStreak.lastGoalDate === today) newCount = prevStreak.count;
              else if (prevStreak.lastGoalDate === yest) newCount = prevStreak.count + 1;
              else newCount = 1;
              lsSet('ldi_streak', { count: newCount, lastGoalDate: today });
            }
            lsSet(sessionKey, session);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isTabActive]);

  if (!fileUrl) {
    return (
      <div className="book-viewer-page">
        <nav className="navbar">
          <div className="nav-logo clickable-logo" onClick={() => navigate('/')} title="Back">
            <span className="admin-back-arrow">←</span>
            <span className="nav-brand">Viewer Error</span>
          </div>
        </nav>
        <main className="support-main">
          <div style={{ padding: 40, textAlign: 'center', color: '#fff' }}>
            <h1>No book resource selected.</h1>
            <button className="support-premium-btn" style={{ cursor: 'pointer', marginTop: 20 }} onClick={() => navigate('/')}>
              Back to Dashboard
            </button>
          </div>
        </main>
      </div>
    );
  }

  const getCoords = (e) => {
    if (!overlayRef.current) return { x: 0, y: 0 };
    const rect = overlayRef.current.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  // Point-to-segment distance helper for arrow erasing
  const pointToSegmentDist = (px, py, x1, y1, x2, y2) => {
    const dx = x2 - x1, dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  };

  const eraseAtCoords = (coords) => {
    const { x, y } = coords;
    setAnnotations(prev => prev.filter(a => {
      // ── Pencil: erase if any point is within radius
      if (a.type === 'pencil') {
        for (const p of a.points) {
          if (Math.hypot(p.x - x, p.y - y) < ERASER_RADIUS) return false;
        }
        return true;
      }
      // ── Arrow: erase if cursor is close to the line segment
      if (a.type === 'arrow') {
        return pointToSegmentDist(x, y, a.x1, a.y1, a.x2, a.y2) >= ERASER_RADIUS;
      }
      // ── Textbox: erase if cursor lands inside the box bounds (approx 160×80)
      if (a.type === 'textbox') {
        const boxW = 160, boxH = 80;
        return !(x >= a.x - 8 && x <= a.x + boxW + 8 && y >= a.y - 8 && y <= a.y + boxH + 8);
      }
      return true;
    }));
  };

  const handleMouseDown = (e) => {
    if (tool === 'pan') return;
    const coords = getCoords(e);
    
    if (tool === 'eraser') {
      setIsErasing(true);
      eraseAtCoords(coords);
    } else if (tool === 'pencil') {
      setCurrentPath({ type: 'pencil', points: [coords] });
    } else if (tool === 'arrow') {
      setArrowStart(coords);
      setCurrentArrow({ type: 'arrow', x1: coords.x, y1: coords.y, x2: coords.x, y2: coords.y });
    } else if (tool === 'textbox') {
      const newBox = { type: 'textbox', x: coords.x, y: coords.y, text: '', id: Date.now() };
      setAnnotations([...annotations, newBox]);
      setTool('pan');
    }
  };

  const handleMouseMove = (e) => {
    const coords = getCoords(e);

    // Always track eraser cursor position when eraser is active
    if (tool === 'eraser') {
      setEraserPos(coords);
      if (isErasing) eraseAtCoords(coords);
      return;
    }

    if (tool === 'pan') return;

    if (tool === 'pencil' && currentPath) {
      setCurrentPath({
        ...currentPath,
        points: [...currentPath.points, coords]
      });
    } else if (tool === 'arrow' && arrowStart) {
      setCurrentArrow({
        ...currentArrow,
        x2: coords.x,
        y2: coords.y
      });
    }
  };

  const handleMouseLeave = () => {
    setEraserPos(null);
    if (isErasing) setIsErasing(false);
  };

  const handleMouseUp = () => {
    if (tool === 'eraser') {
      setIsErasing(false);
    } else if (tool === 'pencil' && currentPath) {
      setAnnotations([...annotations, currentPath]);
      setCurrentPath(null);
    } else if (tool === 'arrow' && currentArrow) {
      setAnnotations([...annotations, currentArrow]);
      setArrowStart(null);
      setCurrentArrow(null);
    }
  };


  return (
    <div className="book-viewer-page">
      <nav className="navbar" style={{ padding: '16px 40px' }}>
        <div className="nav-logo clickable-logo" onClick={() => navigate('/')} title="Back">
          <span className="admin-back-arrow">←</span>
          <span className="nav-brand">{bookTitle}</span>
          <span className={`viewer-status-indicator ${trackingStarted ? 'active' : 'warmup'} ${isTabActive ? '' : 'paused'}`}>
            {!isTabActive 
              ? '⏸ Tracker Paused' 
              : trackingStarted 
                ? '⚡ Focus Active' 
                : `⏱ Warmup: ${secondsToStart}s`}
          </span>
        </div>

        {/* Annotations Toolbar */}
        <div className="viewer-annotations-toolbar">
          <button 
            className={`toolbar-btn ${tool === 'pan' ? 'active' : ''}`} 
            onClick={() => setTool('pan')} 
            title="Read / Scroll Mode"
          >
            ✋ Read
          </button>
          <button 
            className={`toolbar-btn ${tool === 'pencil' ? 'active' : ''}`} 
            onClick={() => setTool('pencil')} 
            title="Freehand Pencil Drawing"
          >
            ✏️ Pencil
          </button>
          <button 
            className={`toolbar-btn ${tool === 'textbox' ? 'active' : ''}`} 
            onClick={() => setTool('textbox')} 
            title="Place Text Note Box"
          >
            🔲 Text Box
          </button>
          <button 
            className={`toolbar-btn ${tool === 'arrow' ? 'active' : ''}`} 
            onClick={() => setTool('arrow')} 
            title="Draw Arrow Pointer"
          >
            ↗ Arrow
          </button>
          <button 
            className={`toolbar-btn ${tool === 'eraser' ? 'active' : ''}`} 
            onClick={() => setTool('eraser')} 
            title="Erase pencil strokes, arrows & text boxes"
          >
            🧽 Eraser
          </button>
          <button 
            className="toolbar-btn btn-clear" 
            onClick={() => { if (window.confirm('Clear all annotations on this book?')) setAnnotations([]); }}
            title="Wipe Annotations"
          >
            🗑 Clear
          </button>
        </div>

        <button className="support-premium-btn" style={{ cursor: 'pointer', margin: 0 }} onClick={() => navigate('/')}>
          Close
        </button>
      </nav>

      <main className="viewer-container">
        <div className="viewer-content-wrapper" style={{ position: 'relative' }}>
          {(() => {
            const lowerUrl = fileUrl.toLowerCase();
            const isImage = /\.(jpeg|jpg|gif|png|webp|svg)$/i.test(lowerUrl);
            
            if (isImage) {
              return (
                <div className="image-viewer-wrapper">
                  <img src={fileUrl} alt={bookTitle} className="img-viewer-resource" />
                </div>
              );
            } else {
              // Transform Google Drive links to embeddable preview links
              let embedUrl = fileUrl;
              if (embedUrl.includes('drive.google.com/file/d/') && embedUrl.includes('/view')) {
                embedUrl = embedUrl.replace(/\/view.*$/, '/preview');
              }
              
              return (
                <iframe 
                  src={embedUrl} 
                  title={bookTitle}
                  className="pdf-iframe-viewer"
                  allow="fullscreen"
                />
              );
            }
          })()}

          {/* Annotations Interactive Overlay Canvas */}
          <div 
            ref={overlayRef}
            className={`annotation-overlay-container ${tool !== 'pan' ? 'drawing-active' : ''} ${tool === 'eraser' ? 'eraser-active' : ''}`}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleMouseDown}
            onTouchMove={handleMouseMove}
            onTouchEnd={handleMouseUp}
          >
            <svg className="annotation-svg-overlay">
              <defs>
                <marker id="arrow-marker" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 0 L 10 5 L 0 10 z" fill="#FF8C00" />
                </marker>
              </defs>
              
              {/* Pencil strokes */}
              {annotations.filter(a => a.type === 'pencil').map((path, idx) => (
                <path
                  key={`pencil-${idx}`}
                  d={`M ${path.points.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                  fill="none"
                  stroke="#FF8C00"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              ))}

              {currentPath && (
                <path
                  d={`M ${currentPath.points.map(p => `${p.x} ${p.y}`).join(' L ')}`}
                  fill="none"
                  stroke="#FF8C00"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}

              {/* Arrow pointers */}
              {annotations.filter(a => a.type === 'arrow').map((arrow, idx) => (
                <line
                  key={`arrow-${idx}`}
                  x1={arrow.x1}
                  y1={arrow.y1}
                  x2={arrow.x2}
                  y2={arrow.y2}
                  stroke="#FF8C00"
                  strokeWidth="3"
                  markerEnd="url(#arrow-marker)"
                />
              ))}

              {currentArrow && (
                <line
                  x1={currentArrow.x1}
                  y1={currentArrow.y1}
                  x2={currentArrow.x2}
                  y2={currentArrow.y2}
                  stroke="#FF8C00"
                  strokeWidth="3"
                  markerEnd="url(#arrow-marker)"
                />
              )}
              {/* Live eraser cursor ring */}
              {tool === 'eraser' && eraserPos && (
                <g style={{pointerEvents:'none'}}>
                  <circle
                    cx={eraserPos.x} cy={eraserPos.y} r={ERASER_RADIUS}
                    fill="rgba(255,255,255,0.06)"
                    stroke="rgba(255,255,255,0.7)"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <circle cx={eraserPos.x} cy={eraserPos.y} r="3" fill="rgba(255,255,255,0.9)"/>
                </g>
              )}
            </svg>

            {/* Absolute-positioned Edit Text Boxes */}
            {annotations.filter(a => a.type === 'textbox').map(box => (
              <div 
                key={box.id} 
                style={{
                  position: 'absolute',
                  left: box.x,
                  top: box.y,
                  pointerEvents: 'auto', // override overlay disable
                  zIndex: 20
                }}
                className="annotation-textbox-wrapper"
              >
                <textarea
                  value={box.text}
                  onChange={(e) => {
                    setAnnotations(annotations.map(a => a.id === box.id ? { ...a, text: e.target.value } : a));
                  }}
                  placeholder="Annotate..."
                  className="annotation-textarea"
                />
                <button 
                  className="annotation-delete-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAnnotations(annotations.filter(a => a.id !== box.id));
                  }}
                  title="Remove note"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
