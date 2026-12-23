import React, { useState, useEffect, useRef } from 'react';
import LiveClock from '../components/LiveClock';
import CTAArrow from '../components/CTAArrow';
import ClockSettingModal from '../components/ClockSettingModal';

export default function TestIntroPage({ handleCTA, timezone, setTimezone, clockStyle, setClockStyle, navigate, setPage }) {
  const [clockModalOpen, setClockModalOpen] = useState(false);

  // Refs for positions and elements
  const heroClockPlaceholderRef = useRef(null);
  const aboutClockPlaceholderRef = useRef(null);
  const floatingClockRef = useRef(null);

  useEffect(() => {
    const handleScrollAndResize = () => {
      const heroPlaceholder = heroClockPlaceholderRef.current;
      const aboutPlaceholder = aboutClockPlaceholderRef.current;
      const floatingClock = floatingClockRef.current;
      if (!heroPlaceholder || !aboutPlaceholder || !floatingClock) return;

      // Get viewport-relative positions of the placeholders
      const heroRect = heroPlaceholder.getBoundingClientRect();
      const aboutRect = aboutPlaceholder.getBoundingClientRect();

      const scrollY = window.scrollY;
      const scrollX = window.scrollX;
      const windowHeight = window.innerHeight;

      // Compute page-relative coordinates of the center of both placeholders (remains constant on scroll)
      const pageHeroX = heroRect.left + scrollX + heroRect.width / 2;
      const pageHeroY = heroRect.top + scrollY + heroRect.height / 2;

      const pageAboutX = aboutRect.left + scrollX + aboutRect.width / 2;
      const pageAboutY = aboutRect.top + scrollY + aboutRect.height / 2;

      // Calculate progress
      const maxScroll = document.documentElement.scrollHeight - windowHeight;
      const progress = Math.min(Math.max(scrollY / Math.max(maxScroll, 1), 0), 1);

      // Linearly interpolate page coordinates
      const currentLocPageX = pageHeroX + (pageAboutX - pageHeroX) * progress;
      const currentLocPageY = pageHeroY + (pageAboutY - pageHeroY) * progress;

      // Scale down slightly as it reaches the About section
      const targetScale = 1 - (progress * 0.35); // shrink to 65% of original hero size

      // Directly update DOM styles to bypass React render cycle (60fps/120fps buttery smooth scroll)
      floatingClock.style.left = `${currentLocPageX}px`;
      floatingClock.style.top = `${currentLocPageY}px`;
      floatingClock.style.transform = `translate(-50%, -50%) scale(${targetScale})`;
      floatingClock.style.pointerEvents = progress > 0.8 ? 'none' : 'auto';
      floatingClock.style.opacity = '1';

      // Update placeholder opacity
      aboutPlaceholder.style.opacity = progress > 0.6 ? '0' : (1 - (progress * 1.66)).toString();
    };

    window.addEventListener('scroll', handleScrollAndResize);
    window.addEventListener('resize', handleScrollAndResize);
    // Trigger initial calculation
    setTimeout(handleScrollAndResize, 100);

    return () => {
      window.removeEventListener('scroll', handleScrollAndResize);
      window.removeEventListener('resize', handleScrollAndResize);
    };
  }, []);


  return (
    <div style={{ position: 'relative', width: '100%' }}>
      {/* Dynamic Floating Scroll-driven Clock */}
      <div 
        ref={floatingClockRef}
        style={{
          position: 'absolute',
          opacity: 0, // hidden initially to prevent layout jumps
          transform: 'translate(-50%, -50%)',
          transformOrigin: 'center center',
          zIndex: 50,
          transition: 'transform 0.05s ease-out, left 0.05s ease-out, top 0.05s ease-out'
        }}
      >
        <LiveClock
          size="hero"
          timezone={timezone}
          clockStyle={clockStyle}
          onClick={() => setClockModalOpen(true)}
        />
      </div>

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

      {/* Hero Section */}
      <section className="hero" style={{ minHeight: '100vh', paddingBottom: '50px' }}>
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
          {/* Invisible placeholder to establish space and calculate center */}
          <div 
            ref={heroClockPlaceholderRef} 
            style={{ 
              width: 640, 
              height: 640, 
              maxWidth: '100%', 
              maxHeight: '100%',
              borderRadius: '50%'
            }} 
          />
        </div>
      </section>

      {/* About Us Section */}
      <section 
        className="about-us-section" 
        style={{ 
          minHeight: '100vh', 
          background: 'linear-gradient(180deg, #222325 0%, #151618 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '100px 80px',
          gap: '80px',
          borderTop: '1px solid rgba(255, 255, 255, 0.05)'
        }}
      >
        <div 
          style={{ 
            flex: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'center' 
          }}
        >
          {/* Target placeholder on the left for the clock */}
          <div 
            ref={aboutClockPlaceholderRef} 
            style={{ 
              width: 420, 
              height: 420, 
              borderRadius: '50%',
              border: '2px dashed rgba(255, 140, 0, 0.15)',
              background: 'rgba(255, 140, 0, 0.02)',
              position: 'relative',
              transition: 'opacity 0.15s ease-out'
            }} 
          />
        </div>

        <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', gap: '28px' }}>
          <div 
            style={{ 
              fontSize: '14px', 
              fontWeight: 800, 
              color: '#FF8C00', 
              letterSpacing: '2px', 
              textTransform: 'uppercase' 
            }}
          >
            Who We Are
          </div>
          <h2 
            style={{ 
              fontSize: '56px', 
              fontWeight: 800, 
              lineHeight: 1.15,
              color: '#fff' 
            }}
          >
            Conquer Your Time,<br/>Master Your Focus.
          </h2>
          <p 
            style={{ 
              fontSize: '18px', 
              color: 'rgba(255, 255, 255, 0.65)', 
              lineHeight: 1.7 
            }}
          >
            Let's-Do-It is a student-first, builder-first focus platform designed to replace endless procrastination with action. By combining daily visual feedback from analog clocks with visual habits and streaks, we help you align your time with your goals.
          </p>
          <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '32px', fontWeight: 800, color: '#499966' }}>100%</span>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>Distraction Free</span>
            </div>
            <div style={{ width: '1px', background: 'rgba(255,255,255,0.1)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <span style={{ fontSize: '32px', fontWeight: 800, color: '#FF8C00' }}>30+ Days</span>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.4)', fontWeight: 700 }}>Streak Support</span>
            </div>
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
    </div>
  );
}
