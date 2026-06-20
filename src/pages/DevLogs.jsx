import React from 'react';
import LiveClock from '../components/LiveClock';

export default function DevLogs({ navigate }) {
  const handleGoBack = () => {
    window.history.back();
  };

  const logs = [
    {
      version: 'v1.2.0',
      date: 'June 20, 2026',
      title: 'UI Modularization & Performance',
      description: 'Extracted monolithic CSS files into component-scoped and page-scoped stylesheets under the new css/ folder to improve styling structure and maintainability.',
      badge: 'Enhancement',
      badgeColor: '#499966'
    },
    {
      version: 'v1.1.0',
      date: 'June 18, 2026',
      title: 'Interactive Focus Settings',
      description: 'Introduced an automatic location tracker to detect user timezone instantly. Redesigned the clock customizer to support 6 classic and modern analog clock designs.',
      badge: 'Feature',
      badgeColor: '#FF8C00'
    },
    {
      version: 'v1.0.0',
      date: 'June 10, 2026',
      title: 'Distraction-Free Habit Platform',
      description: 'Initial release of Let\'s-Do-It. Built focus tracking, daily goals, a visual books shelf widget, streak mechanics, and canvas drawing overlays for PDFs.',
      badge: 'Release',
      badgeColor: '#00FFFF'
    }
  ];

  return (
    <div className="support-page">
      <nav className="navbar" style={{ padding: '24px 80px' }}>
        <div className="nav-logo clickable-logo" onClick={() => navigate('/')}>
          <LiveClock size="nav" />
          <span className="nav-brand">Let's-Do-It</span>
        </div>
        <div>
          <button 
            onClick={handleGoBack}
            className="support-premium-btn" 
            style={{ 
              cursor: 'pointer', 
              margin: 0,
              background: 'rgba(255, 255, 255, 0.08)',
              border: '1px solid rgba(255, 255, 255, 0.15)',
              padding: '10px 24px'
            }}
          >
            ← Go Back
          </button>
        </div>
      </nav>

      <main className="support-main" style={{ maxWidth: 800, padding: '40px 20px 120px' }}>
        <div className="support-hero" style={{ marginBottom: 48 }}>
          <h1 style={{ fontSize: 42 }}>Developer Logs</h1>
          <p>Stay updated with our latest features, design updates, and structural enhancements as we build the ultimate distraction-free study tool.</p>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {logs.map((log, idx) => (
            <div 
              key={idx}
              className="support-card-premium"
              style={{
                alignItems: 'flex-start',
                textAlign: 'left',
                padding: '32px',
                borderRadius: '20px',
                gap: '12px',
                position: 'relative'
              }}
            >
              <div style={{ display: 'flex', width: '100%', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 13, fontWeight: 700, opacity: 0.6, letterSpacing: 0.5 }}>{log.date}</span>
                <span 
                  style={{ 
                    padding: '4px 12px', 
                    borderRadius: '12px', 
                    fontSize: 11, 
                    fontWeight: 800, 
                    color: '#fff', 
                    background: log.badgeColor,
                    textTransform: 'uppercase'
                  }}
                >
                  {log.badge}
                </span>
              </div>
              <h2 style={{ fontSize: 24, margin: 0, color: '#fff' }}>{log.title} <span style={{ fontSize: 16, opacity: 0.5, fontWeight: 400 }}>{log.version}</span></h2>
              <p style={{ fontSize: 15, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6, margin: 0 }}>{log.description}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
