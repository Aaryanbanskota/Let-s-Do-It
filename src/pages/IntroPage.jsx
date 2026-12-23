import React, { useState } from 'react';
import LiveClock from '../components/LiveClock';
import CTAArrow from '../components/CTAArrow';
import ClockSettingModal from '../components/ClockSettingModal';

export default function IntroPage({ handleCTA, timezone, setTimezone, clockStyle, setClockStyle, navigate, setPage }) {
  const [clockModalOpen, setClockModalOpen] = useState(false);

  return (
    <>
      <nav className="navbar">
        <div className="nav-logo">
          <LiveClock size="nav" timezone={timezone}/>
          <span className="nav-brand">Let's-Do-It</span>
        </div>
        <div className="nav-links">
          <a href="#about" className="nav-link" onClick={(e) => { e.preventDefault(); setPage('dashboard'); }}>Dashboard</a>
          <button className="nav-link nav-link-btn" onClick={() => navigate('/support')}>Support Us</button>
        </div>
        <button className="nav-cta" onClick={handleCTA}>
          <span className="nav-cta-text">lets go</span>
          <CTAArrow/>
        </button>
      </nav>

      <section className="hero">
        <div className="hero-left">
          <div className="hero-badge">
            <span className="hero-badge-emoji">🔥</span>
            <span className="hero-badge-text">Build a 30-Day Study Streak</span>
          </div>
          <h1 className="hero-headline">Stop Planning.<br/>Start Doing.</h1>
          <p className="hero-sub">Track your study, build discipline,<br/>and become the person you promised to be.</p>
          <button className="hero-cta" onClick={handleCTA}>
            <div className="hero-cta-inner">
              <span className="hero-cta-text">The Clock Won't Wait →</span>
              <CTAArrow size={90}/>
            </div>
          </button>
        </div>
        
        <div className="hero-right">
          <div className="hero-clock-wrap">
            <div className="hero-clock-click-hint">Click to customize</div>
            <LiveClock
              size="hero"
              timezone={timezone}
              clockStyle={clockStyle}
              onClick={() => setClockModalOpen(true)}
            />
          </div>
        </div>
      </section>

      <ClockSettingModal
        open={clockModalOpen}
        onClose={() => setClockModalOpen(false)}
        timezone={timezone}
        setTimezone={setTimezone}
        clockStyle={clockStyle}
        setClockStyle={setClockStyle}
      />
    </>
  );
}
