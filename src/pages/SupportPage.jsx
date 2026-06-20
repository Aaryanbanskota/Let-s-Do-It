import React from 'react';

export default function SupportPage({ navigate }) {
  return (
    <div className="support-page">
      <nav className="navbar">
        <div className="nav-logo clickable-logo" onClick={() => navigate('/')} title="Back">
          <span className="admin-back-arrow">←</span>
          <span className="nav-brand">Support Us</span>
        </div>
      </nav>

      <main className="support-main">
        <div className="support-hero">
          <h1>Support the Movement</h1>
          <p>We are dedicated to building distraction-free tools that help you build habits and conquer goals. Consider backing our work to unlock future enhancements!</p>
          <h1>Support the Movement</h1>
          <p>Let's-Do-It is a free tool for everyone. If it helped you focus, consider supporting its development!</p>
        </div>

        <div className="support-cards">
          {/* Kofi Card */}
          <div className="support-card">
            <h2>Buy Us a Coffee</h2>
            <p>Fuel the late-night coding sessions and server costs.</p>
            <a href="https://ko-fi.com" target="_blank" rel="noreferrer" className="support-premium-btn">Kofi Link →</a>
          </div>

          {/* Github Card */}
          <div className="support-card">
            <h2>GitHub Star</h2>
            <p>Star the repository to help others find this project.</p>
            <a href="https://github.com" target="_blank" rel="noreferrer" className="support-premium-btn">GitHub Repo →</a>
          </div>

          {/* Developer Logs */}
          <div className="support-card">
            <h2>Developer Logs</h2>
            <p>See what's being built behind the scenes.</p>
            <button onClick={() => navigate('/dev-logs')} className="support-premium-btn" style={{ border: 'none', cursor: 'pointer' }}>View Dev Logs →</button>
          </div>
        </div>
      </main>
    </div>
  );
}
