import { useState, useEffect, useRef } from 'react';
import LiveClock from '../components/LiveClock';
import { lsGet, lsSet, todayStr, yesterdayStr, countries } from '../utils/helpers';

export default function FocusZone({ navigate, timezone }) {
  const sessionKey = `ldi_session_${todayStr()}`;
  const goalMin = lsGet('ldi_goal_minutes', 120);
  const goalMs = goalMin * 60 * 1000;
  
  const [totalMs, setTotalMs] = useState(() => lsGet(sessionKey, {totalMs:0}).totalMs);
  const [goalReached, setGoalReached] = useState(() => lsGet(sessionKey, {goalReached:false}).goalReached);
  const baseMsRef = useRef(totalMs);
  const startRef = useRef(null);

  // Settings
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [customizerOpen, setCustomizerOpen] = useState(false);
  const [hideTimeLeft, setHideTimeLeft] = useState(() => lsGet('ldi_hide_time', false));
  const [hideTaskCard, setHideTaskCard] = useState(() => lsGet('ldi_hide_task_card', false));
  const [hideTabs, setHideTabs] = useState(() => lsGet('ldi_hide_tabs', false));
  const [clockType, setClockType] = useState(() => lsGet('ldi_clock_type', 'analog'));

  // YT-Frame widget state
  const [ytUrl, setYtUrl] = useState(() => lsGet('ldi_yt_url', ''));
  const [ytInputUrl, setYtInputUrl] = useState('');
  const [showYtInput, setShowYtInput] = useState(false);

  // Music player state
  const [musicUrl, setMusicUrl] = useState(() => lsGet('ldi_music_url', ''));
  const [musicInputUrl, setMusicInputUrl] = useState('');
  const [musicInputOpen, setMusicInputOpen] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const audioRef = useRef(null);

  // Master Controller state
  const [showMasterCtrl, setShowMasterCtrl] = useState(() => lsGet('ldi_show_master_ctrl', true));
  const [ytScale, setYtScale] = useState(() => lsGet('ldi_yt_scale', 1));
  const [masterCtrlOpen, setMasterCtrlOpen] = useState(false);
  const ytIframeRef = useRef(null);

  // Timezone overriding
  const initialCountry = countries.find(c => c.zone === timezone) || countries[0];
  const [activeCountryName, setActiveCountryName] = useState(initialCountry.name);
  const [activeTimezone, setActiveTimezone] = useState(timezone === 'auto' ? Intl.DateTimeFormat().resolvedOptions().timeZone : timezone);
  const [detecting, setDetecting] = useState(false);

  // Transition state for switching tasks
  const [isTransitioning, setIsTransitioning] = useState(false);

  useEffect(() => lsSet('ldi_hide_time', hideTimeLeft), [hideTimeLeft]);
  useEffect(() => lsSet('ldi_hide_task_card', hideTaskCard), [hideTaskCard]);
  useEffect(() => lsSet('ldi_hide_tabs', hideTabs), [hideTabs]);
  useEffect(() => lsSet('ldi_clock_type', clockType), [clockType]);

  // Persist YT, Music and Master Controller settings
  useEffect(() => lsSet('ldi_yt_url', ytUrl), [ytUrl]);
  useEffect(() => lsSet('ldi_music_url', musicUrl), [musicUrl]);
  useEffect(() => lsSet('ldi_show_master_ctrl', showMasterCtrl), [showMasterCtrl]);
  useEffect(() => lsSet('ldi_yt_scale', ytScale), [ytScale]);

  const [now, setNow] = useState(new Date());

  useEffect(() => {
    startRef.current = Date.now();
    baseMsRef.current = totalMs;
    const interval = setInterval(() => {
      const elapsed = Date.now() - startRef.current;
      const ms = baseMsRef.current + elapsed;
      setTotalMs(ms);
      setNow(new Date());
      const reached = ms >= goalMs;
      lsSet(sessionKey, { totalMs: ms, goalReached: reached || goalReached });
      if (reached && !goalReached) setGoalReached(true);
    }, 100); // 100ms for smooth millisecond ticks
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTimezone]);

  // When goal is reached in FocusZone, increment streak in localStorage
  useEffect(() => {
    if (goalReached) {
      const prev = lsGet('ldi_streak', { count: 0, lastGoalDate: null });
      const today = todayStr(), yest = yesterdayStr();
      if (prev.lastGoalDate !== today) {
        let newCount;
        if (prev.lastGoalDate === yest) newCount = prev.count + 1;
        else                            newCount = 1;
        lsSet('ldi_streak', { count: newCount, lastGoalDate: today });
      }
    }
  }, [goalReached]);

  const remMs = Math.max(goalMs - totalMs, 0);

  // Shows tenths of a second (mini seconds) to prevent feeling stuck
  const fmtMsLabel = ms => {
    const sTotal = Math.floor(ms / 1000);
    const h = Math.floor(sTotal / 3600);
    const m = Math.floor((sTotal % 3600) / 60);
    const s = sTotal % 60;
    const tenths = Math.floor((ms % 1000) / 100);
    
    let parts = [];
    if (h > 0) parts.push(`${h} hr`);
    if (m > 0 || h > 0) parts.push(`${m} min`);
    parts.push(`${s}.${tenths}s left`);
    return parts.join(' ');
  };

  const [adminTasks] = useState(() => lsGet('ldi_admin_tasks', [
    { id:1, title:'Daily Study Session', desc:'Complete your daily study goal to earn a streak day', type:'time', active:true },
    { id:2, title:'Read a Chapter', desc:'Read at least one chapter of your current book', type:'checkbox', active:true },
  ]));
  const [completedTasks, setCompletedTasks] = useState(() => lsGet(`ldi_completed_tasks_${todayStr()}`, {}));

  const toggleAdminTask = (id) => {
    const updated = { ...completedTasks, [id]: !completedTasks[id] };
    setCompletedTasks(updated);
    lsSet(`ldi_completed_tasks_${todayStr()}`, updated);
  };

  const activeTasksList = adminTasks.filter(t => t.active);
  const [activeTaskId, setActiveTaskId] = useState(activeTasksList.length > 0 ? activeTasksList[0].id : null);
  const activeTask = activeTasksList.find(t => t.id === activeTaskId);
  const activeTaskIndex = activeTasksList.findIndex(t => t.id === activeTaskId);
  const colors = ['#E91E63', '#FF9800', '#F44336', '#4CAF50', '#2196F3', '#9C27B0'];
  const activeColor = colors[activeTaskIndex % colors.length] || '#F44336';

  const timeStr = now.toLocaleTimeString('en-US', { timeZone: activeTimezone, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  const timeStr12 = now.toLocaleTimeString('en-US', { timeZone: activeTimezone, hour: 'numeric', minute: '2-digit', hour12: true });

  // Check if all active tasks are completed
  const allCompleted = activeTasksList.every(t => t.type === 'time' ? totalMs >= goalMs : completedTasks[t.id]);

  // Task auto-switching when checkbox is checked
  const handleTaskCheck = (id) => {
    const nextStatus = !completedTasks[id];
    toggleAdminTask(id);
    
    if (nextStatus) {
      const nextIncomplete = activeTasksList.find(t => {
        if (t.id === id) return false;
        const comp = t.type === 'time' ? totalMs >= goalMs : completedTasks[t.id];
        return !comp;
      });
      
      setIsTransitioning(true);
      setTimeout(() => {
        if (nextIncomplete) {
          setActiveTaskId(nextIncomplete.id);
        }
        setIsTransitioning(false);
      }, 650); // Matches smooth transition delay
    }
  };

  // Task auto-switching for timer-based task
  const timeTask = activeTasksList.find(t => t.type === 'time');
  const isTimeTaskCompleted = timeTask && totalMs >= goalMs;
  useEffect(() => {
    if (isTimeTaskCompleted && activeTaskId === timeTask.id) {
      const nextIncomplete = activeTasksList.find(t => {
        if (t.type === 'time') return false;
        return !completedTasks[t.id];
      });
      if (nextIncomplete) {
        const deferTimeout = setTimeout(() => {
          setIsTransitioning(true);
          const t = setTimeout(() => {
            setActiveTaskId(nextIncomplete.id);
            setIsTransitioning(false);
          }, 1000);
          return () => clearTimeout(t);
        }, 0);
        return () => clearTimeout(deferTimeout);
      }
    }
  }, [isTimeTaskCompleted, activeTaskId, timeTask?.id, completedTasks, activeTasksList]);

  // Geolocation auto-detection
  const handleAutoLocate = () => {
    if (!navigator.geolocation) return;
    setDetecting(true);
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${pos.coords.latitude}&longitude=${pos.coords.longitude}&localityLanguage=en`);
        const data = await res.json();
        if (data.countryName) {
          const matched = countries.find(c => c.name.toLowerCase().includes(data.countryName.toLowerCase()));
          if (matched) {
            setActiveCountryName(`${data.countryName} (Auto-detected)`);
            setActiveTimezone(matched.zone === 'auto' ? Intl.DateTimeFormat().resolvedOptions().timeZone : matched.zone);
          }
        }
      } catch {
        // ignore geolocation error
      } finally {
        setDetecting(false);
      }
    }, () => setDetecting(false));
  };

  const handleSelectCountry = (name, zone) => {
    setActiveCountryName(name);
    setActiveTimezone(zone === 'auto' ? Intl.DateTimeFormat().resolvedOptions().timeZone : zone);
  };

  // Clock scale dynamic enlargement if all focus widgets are hidden
  const clockScale = (hideTimeLeft && hideTaskCard && hideTabs) ? 1.15 : 0.8;

  const getEmbedUrl = (url) => {
    try {
      const u = new URL(url);
      if (u.hostname.includes('youtube.com') || u.hostname.includes('youtu.be')) {
        const vid = u.searchParams.get('v') || u.pathname.slice(1);
        return `https://www.youtube.com/embed/${vid}?autoplay=1&mute=0&controls=1&enablejsapi=1`;
      }
    } catch { return null; }
    return null;
  };

  const renderClock = () => {
    if (clockType === 'yt-frame') {
      const embedUrl = ytUrl ? getEmbedUrl(ytUrl) : null;

      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          width: 500 * ytScale, height: 340 * ytScale, borderRadius: 24, position: 'relative', zIndex: 2,
          background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
          boxShadow: '0 12px 40px rgba(0,0,0,0.6)', overflow: 'hidden', transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)'
        }} onClick={e => e.stopPropagation()}>
          {embedUrl ? (
            <div style={{ width: '100%', height: '100%', position: 'relative' }}>
              <iframe ref={ytIframeRef} width="100%" height="100%" src={embedUrl} title="YouTube" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
              <div style={{ position: 'absolute', top: 10, right: 10, width: 32, height: 32, borderRadius: '50%', background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', zIndex: 10 }} onClick={() => setYtUrl('')}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
              </div>
            </div>
          ) : (
            <div style={{ padding: 32, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, width: '100%' }}>
              <div style={{ fontSize: 24, fontWeight: 700, color: '#fff' }}>YouTube Focus</div>
              <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)', margin: 0, textAlign: 'center' }}>Paste a YouTube link here (e.g. lofi hip hop, pomodoro)</p>
              <form onSubmit={e => { e.preventDefault(); setYtUrl(ytInputUrl); }} style={{ width: '100%', display: 'flex', gap: 8, marginTop: 10 }}>
                <input type="text" value={ytInputUrl} onChange={e => setYtInputUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." style={{ flex: 1, padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.4)', color: '#fff', fontSize: 14 }} />
                <button type="submit" style={{ padding: '0 20px', borderRadius: 12, border: 'none', background: '#fff', color: '#000', fontWeight: 600, cursor: 'pointer' }}>Set</button>
              </form>
            </div>
          )}
        </div>
      );
    }

    if (clockType === 'music-player') {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
          width: 500, height: 340, position: 'relative', zIndex: 2
        }} onClick={e => { e.stopPropagation(); setMusicInputOpen(!musicInputOpen); }}>
          
          {/* Visualizer Lines */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, height: 100 }}>
            {Array.from({ length: 24 }).map((_, i) => (
              <div key={i} style={{
                width: 6,
                borderRadius: 3,
                background: musicPlaying ? '#fff' : 'rgba(255,255,255,0.3)',
                height: musicPlaying ? '100%' : '4px',
                animation: musicPlaying ? `visualize 1s infinite alternate ${i * 0.1}s ease-in-out` : 'none',
                transition: 'all 0.3s'
              }} />
            ))}
          </div>

          {/* Music Input Modal */}
          {musicInputOpen && (
            <div style={{ position: 'absolute', background: 'rgba(20, 20, 25, 0.95)', backdropFilter: 'blur(16px)', padding: '24px', borderRadius: 20, border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', width: 340, animation: 'scaleUp 0.2s ease-out', zIndex: 20 }} onClick={e => e.stopPropagation()}>
              <div style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 16 }}>Audio Source URL</div>
              <form onSubmit={e => {
                e.preventDefault();
                setMusicUrl(musicInputUrl);
                setMusicPlaying(true);
                setMusicInputOpen(false);
              }} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <input 
                  type="text" 
                  value={musicInputUrl} 
                  onChange={e => setMusicInputUrl(e.target.value)} 
                  placeholder="https://.../audio.mp3" 
                  style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(0,0,0,0.3)', color: '#fff', fontSize: 14 }}
                />
                <button type="submit" style={{ width: '100%', padding: '12px', borderRadius: 12, border: 'none', background: '#fff', color: '#000', fontWeight: 700, cursor: 'pointer' }}>{musicUrl ? 'Update Audio' : 'Play Audio'}</button>
                {musicUrl && (
                  <button type="button" onClick={() => { setMusicUrl(''); setMusicPlaying(false); setMusicInputOpen(false); }} style={{ width: '100%', padding: '12px', borderRadius: 12, border: '1px solid rgba(255,255,255,0.1)', background: 'transparent', color: '#fff', fontWeight: 600, cursor: 'pointer', marginTop: -4 }}>Clear Audio</button>
                )}
              </form>
            </div>
          )}
        </div>
      );
    }

    if (clockType === 'digital-glow') {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 440,
          height: 440,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(73,153,102,0.06) 0%, transparent 70%)',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            fontSize: 76,
            fontWeight: 800,
            color: '#fff',
            textShadow: '0 0 30px rgba(73,153,102,0.6), 0 0 60px rgba(73,153,102,0.3)',
            fontFamily: 'monospace',
            letterSpacing: 2,
            fontVariantNumeric: 'tabular-nums',
            background: 'rgba(255,255,255,0.01)',
            padding: '20px 36px',
            borderRadius: 24,
            border: '1px solid rgba(73,153,102,0.2)',
            boxShadow: '0 12px 40px rgba(0,0,0,0.6), inset 0 0 16px rgba(73,153,102,0.05)',
            backdropFilter: 'blur(10px)',
            position: 'relative'
          }}>
            <div style={{ position: 'absolute', top: 8, left: 8, width: 8, height: 8, borderTop: '2px solid rgba(73,153,102,0.6)', borderLeft: '2px solid rgba(73,153,102,0.6)' }} />
            <div style={{ position: 'absolute', top: 8, right: 8, width: 8, height: 8, borderTop: '2px solid rgba(73,153,102,0.6)', borderRight: '2px solid rgba(73,153,102,0.6)' }} />
            <div style={{ position: 'absolute', bottom: 8, left: 8, width: 8, height: 8, borderBottom: '2px solid rgba(73,153,102,0.6)', borderLeft: '2px solid rgba(73,153,102,0.6)' }} />
            <div style={{ position: 'absolute', bottom: 8, right: 8, width: 8, height: 8, borderBottom: '2px solid rgba(73,153,102,0.6)', borderRight: '2px solid rgba(73,153,102,0.6)' }} />
            {timeStr}
          </div>
          <div style={{ marginTop: 16, fontSize: 13, fontWeight: 700, color: '#499966', letterSpacing: 4, textTransform: 'uppercase', textShadow: '0 0 10px rgba(73,153,102,0.5)' }}>
            • Session Active •
          </div>
        </div>
      );
    }
    if (clockType === 'digital-minimal') {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 440,
          height: 440,
          borderRadius: '50%',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            fontSize: 90,
            fontWeight: 200,
            color: '#fff',
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: -2,
            lineHeight: 1
          }}>
            {timeStr12}
          </div>
          <div style={{
            marginTop: 14,
            fontSize: 12,
            fontWeight: 600,
            color: 'rgba(255,255,255,0.4)',
            letterSpacing: 4,
            textTransform: 'uppercase'
          }}>
            {now.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
          </div>
        </div>
      );
    }
    if (clockType === 'digital-cyber') {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 440,
          height: 440,
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(255,140,0,0.06) 0%, transparent 70%)',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            fontSize: 70,
            fontWeight: 900,
            color: '#FF8C00',
            textShadow: '0 0 20px rgba(255,140,0,0.6), 0 0 40px rgba(255,140,0,0.3)',
            fontFamily: '"Courier New", Courier, monospace',
            letterSpacing: 3,
            background: 'rgba(30,15,0,0.3)',
            padding: '24px 32px',
            borderRadius: 16,
            border: '2px solid #FF8C00',
            boxShadow: '0 0 30px rgba(255,140,0,0.2), inset 0 0 15px rgba(255,140,0,0.1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              position: 'absolute',
              top: 0, left: 0, right: 0, bottom: 0,
              background: 'linear-gradient(rgba(255,140,0,0) 50%, rgba(255,140,0,0.15) 50%)',
              backgroundSize: '100% 4px',
              pointerEvents: 'none'
            }} />
            {timeStr}
          </div>
          <div style={{ marginTop: 18, fontSize: 11, fontWeight: 800, color: '#00FFFF', letterSpacing: 5, textTransform: 'uppercase', textShadow: '0 0 10px rgba(0,255,255,0.5)' }}>
            // OVERDRIVE_ACTIVE
          </div>
        </div>
      );
    }
    if (clockType === 'digital-hud') {
      return (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 440,
          height: 440,
          borderRadius: '50%',
          position: 'relative',
          zIndex: 2
        }}>
          <div style={{
            fontSize: 68,
            fontWeight: 300,
            color: '#00F0FF',
            textShadow: '0 0 15px rgba(0,240,255,0.5)',
            fontFamily: 'monospace',
            letterSpacing: 1,
            background: 'rgba(0,10,20,0.4)',
            padding: '16px 28px',
            borderRadius: 4,
            borderLeft: '4px solid #00F0FF',
            borderRight: '4px solid #00F0FF',
            boxShadow: '0 0 25px rgba(0,240,255,0.15)',
            position: 'relative'
          }}>
            {timeStr}
          </div>
          <div style={{
            marginTop: 12,
            fontSize: 10,
            fontFamily: 'monospace',
            color: 'rgba(0,240,255,0.6)',
            letterSpacing: 2,
            display: 'flex',
            gap: 16
          }}>
            <span>SYS.LOC: OK</span>
            <span>SEC.TIME: {now.getMilliseconds()}</span>
          </div>
        </div>
      );
    }
    return (
      <div style={{ zIndex: 2, pointerEvents: 'none' }}>
        <LiveClock size="hero" timezone={activeTimezone}/>
      </div>
    );
  };

  return (
    <div className="focus-mode-page" style={{ height: '100vh', width: '100vw', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: '#131417', color: '#fff', position: 'relative', overflow: 'hidden', fontFamily: 'var(--font)' }}>
      {/* Back button */}
      <div style={{ position: 'absolute', top: 30, left: 30, cursor: 'pointer', fontSize: 18, color: 'rgba(255,255,255,0.5)', zIndex: 10, transition: 'color 0.2s', display: 'flex', alignItems: 'center', gap: 8 }} onClick={() => navigate('/')} onMouseEnter={e => e.currentTarget.style.color='#fff'} onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.5)'}>
        ← Back to Dashboard
      </div>

      {/* Settings Icon */}
      <div 
        style={{ position: 'absolute', top: 30, right: 30, cursor: 'pointer', opacity: 0.5, zIndex: 10, transition: 'opacity 0.2s', padding: 8 }} 
        onClick={() => setSettingsOpen(true)} 
        onMouseEnter={e => e.currentTarget.style.opacity=1} 
        onMouseLeave={e => e.currentTarget.style.opacity=0.5}
      >
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
          <circle cx="12" cy="12" r="3"></circle>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
        </svg>
      </div>

      {/* Settings Modal - Redesigned to match reference design */}
      {settingsOpen && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }} onClick={() => setSettingsOpen(false)}>
          <div style={{ background: 'linear-gradient(145deg, #1e1f24, #141518)', borderRadius: 28, width: 780, maxWidth: '94vw', boxShadow: '0 32px 80px rgba(0,0,0,0.7)', border: '1px solid rgba(255,255,255,0.07)', overflow: 'hidden' }} onClick={e => e.stopPropagation()}>
            
            {/* Two-column body */}
            <div style={{ display: 'flex', minHeight: 420 }}>

              {/* LEFT: Title + Toggles */}
              <div style={{ flex: '0 0 330px', padding: '32px 28px 24px', display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.08)' }}>
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 28 }}>
                  <div style={{ width: 42, height: 42, borderRadius: '50%', background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.7)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="3"></circle>
                      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                    </svg>
                  </div>
                  <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, color: '#fff', letterSpacing: -0.3 }}>Focus-Setting</h1>
                </div>

                {/* Toggle rows */}
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
                  {[
                    { label: 'Show Time Left', sub: 'Display countdown timer at the top', value: !hideTimeLeft, onChange: () => setHideTimeLeft(!hideTimeLeft), comingSoon: false },
                    { label: 'Show Active Task', sub: 'Show bottom card for active tasks', value: !hideTaskCard, onChange: () => setHideTaskCard(!hideTaskCard), comingSoon: false },
                    { label: 'Show Task Tabs', sub: 'Show task selections tabs on the right', value: !hideTabs, onChange: () => setHideTabs(!hideTabs), comingSoon: false },
                    { label: 'Show Master Controller', sub: 'Show floating controller for YT/Music', value: showMasterCtrl, onChange: () => setShowMasterCtrl(!showMasterCtrl), comingSoon: false },
                    { label: 'Ai helper', sub: 'Show ai circle left hand side when click open a box', value: false, onChange: () => {}, comingSoon: true },
                  ].map((item, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0', borderBottom: i < 4 ? '1px solid rgba(255,255,255,0.05)' : 'none', opacity: item.comingSoon ? 0.52 : 1 }}>
                      <div style={{ flex: 1, paddingRight: 16 }}>
                        <div style={{ fontSize: 15, fontWeight: 600, color: '#fff', marginBottom: 2 }}>{item.label}</div>
                        <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.36)', lineHeight: 1.4 }}>{item.sub}</div>
                      </div>
                      {/* Custom pill toggle */}
                      <div
                        onClick={item.comingSoon ? undefined : item.onChange}
                        style={{
                          width: 46, height: 26, borderRadius: 13, flexShrink: 0, cursor: item.comingSoon ? 'not-allowed' : 'pointer',
                          background: item.value ? 'rgba(200,200,200,0.35)' : 'rgba(255,255,255,0.1)',
                          border: '1px solid rgba(255,255,255,0.15)',
                          position: 'relative', transition: 'background 0.25s ease',
                        }}
                      >
                        <div style={{
                          position: 'absolute', top: 3, left: item.value ? 21 : 3,
                          width: 18, height: 18, borderRadius: '50%',
                          background: item.value ? '#fff' : 'rgba(255,255,255,0.35)',
                          transition: 'left 0.25s cubic-bezier(0.4,0,0.2,1)',
                          boxShadow: '0 1px 5px rgba(0,0,0,0.4)',
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* RIGHT: 2×2 Widget visual selectors */}
              <div style={{ flex: 1, padding: '32px 24px 24px', display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, flex: 1 }}>
                  
                  {/* Clock widget */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div
                      onClick={() => setCustomizerOpen(true)}
                      style={{ flex: 1, borderRadius: 16, background: 'rgba(255,255,255,0.05)', border: `1.5px solid ${!['yt-frame', 'music-player'].includes(clockType) ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.08)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, cursor: 'pointer', transition: 'all 0.2s', position: 'relative', overflow: 'hidden' }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.05)'}
                    >
                      <svg width="76" height="76" viewBox="0 0 76 76" fill="none">
                        <circle cx="38" cy="38" r="34" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2"/>
                        {[0,1,2,3,4,5,6,7,8,9,10,11].map(i => {
                          const a = (i/12)*Math.PI*2 - Math.PI/2;
                          const r1 = i%3===0 ? 27 : 30, r2 = 33;
                          return <line key={i} x1={38+Math.cos(a)*r1} y1={38+Math.sin(a)*r1} x2={38+Math.cos(a)*r2} y2={38+Math.sin(a)*r2} stroke="rgba(255,255,255,0.55)" strokeWidth={i%3===0?2:1} strokeLinecap="round"/>;
                        })}
                        <line x1="38" y1="38" x2="38" y2="14" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                        <line x1="38" y1="38" x2="52" y2="44" stroke="white" strokeWidth="2" strokeLinecap="round"/>
                        <circle cx="38" cy="38" r="3.5" fill="white"/>
                      </svg>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div onClick={() => { setClockType('analog'); setCustomizerOpen(false); }} style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255,255,255,0.1)', border: '2px solid rgba(255,255,255,0.3)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {!['yt-frame', 'music-player'].includes(clockType) && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }}/>}
                      </div>
                      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.65)', fontWeight: 500 }}>clock</span>
                    </div>
                  </div>

                  {/* yt-frame widget */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div 
                      onClick={() => setClockType('yt-frame')}
                      style={{ flex: 1, borderRadius: 16, background: 'rgba(255,255,255,0.06)', border: `1.5px solid ${clockType === 'yt-frame' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.1)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, position: 'relative', overflow: 'hidden', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.06)'}
                    >
                      <span style={{ fontSize: 24, fontWeight: 800, color: clockType === 'yt-frame' ? '#fff' : 'rgba(255,255,255,0.22)', letterSpacing: -0.3, transition: 'color 0.2s' }}>yt-frame</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div onClick={() => setClockType('yt-frame')} style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(255,255,255,0.15)', flexShrink: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {clockType === 'yt-frame' && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }}/>}
                      </div>
                      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.38)', fontWeight: 500 }}>yt-frame</span>
                    </div>
                  </div>

                  {/* ai-helper widget */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div style={{ flex: 1, borderRadius: 16, background: 'rgba(255,255,255,0.04)', border: '1.5px solid rgba(255,255,255,0.07)', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, overflow: 'hidden', position: 'relative' }}>
                      <div style={{ position: 'absolute', top: 12, left: 12, fontSize: 10, fontWeight: 800, color: '#FFCA28', background: 'rgba(255,202,40,0.15)', padding: '4px 8px', borderRadius: 6, letterSpacing: 0.5 }}>UNDER DEVELOPMENT</div>
                      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" style={{ opacity: 0.5 }}>
                        <path d="M27 6 C18 6 11 13 11 22 C11 31 18 38 27 38 C36 38 43 31 43 22" stroke="rgba(255,255,255,0.2)" strokeWidth="3" strokeLinecap="round" fill="none"/>
                        <path d="M27 46 C22 46 17 43 17 39" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" strokeLinecap="round" fill="none"/>
                        <circle cx="27" cy="22" r="6" fill="rgba(255,255,255,0.12)" stroke="rgba(255,255,255,0.2)" strokeWidth="1.5"/>
                        <circle cx="22" cy="20" r="1.5" fill="rgba(255,255,255,0.5)"/>
                        <circle cx="32" cy="20" r="1.5" fill="rgba(255,255,255,0.5)"/>
                      </svg>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(255,255,255,0.15)', flexShrink: 0, opacity: 0.5 }}/>
                      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.38)', fontWeight: 500 }}>ai-helper</span>
                    </div>
                  </div>

                  {/* music-player widget */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div 
                      onClick={() => setClockType('music-player')}
                      style={{ flex: 1, borderRadius: 16, background: 'rgba(255,255,255,0.04)', border: `1.5px solid ${clockType === 'music-player' ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.07)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120, overflow: 'hidden', cursor: 'pointer' }}
                      onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
                    >
                      <svg width="72" height="38" viewBox="0 0 72 38" fill="none">
                        {[4, 9, 6, 15, 8, 22, 12, 18, 9, 26, 13, 20, 10, 16, 7, 11].map((h, i) => (
                          <rect key={i} x={i * 4.3 + 2} y={(38-h)/2} width="2.8" height={h} rx="1.4" fill={clockType === 'music-player' ? "rgba(255,255,255,0.6)" : "rgba(255,255,255,0.22)"} style={{transition: 'fill 0.2s'}}/>
                        ))}
                      </svg>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <div onClick={() => setClockType('music-player')} style={{ width: 22, height: 22, borderRadius: '50%', background: 'rgba(255,255,255,0.07)', border: '2px solid rgba(255,255,255,0.15)', flexShrink: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        {clockType === 'music-player' && <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#fff' }}/>}
                      </div>
                      <span style={{ fontSize: 13, color: 'rgba(255,255,255,0.38)', fontWeight: 500 }}>music-player</span>
                    </div>
                  </div>

                </div>
              </div>
            </div>

            {/* Done button */}
            <div style={{ padding: '4px 32px 28px', display: 'flex', justifyContent: 'center' }}>
              <button
                onClick={() => setSettingsOpen(false)}
                style={{ width: 260, background: '#fff', color: '#111', padding: '15px', borderRadius: 50, border: 'none', fontSize: 17, fontWeight: 700, cursor: 'pointer', transition: 'background 0.2s', letterSpacing: 0.2 }}
                onMouseEnter={e => e.currentTarget.style.background='#e6e6e6'}
                onMouseLeave={e => e.currentTarget.style.background='#fff'}
              >Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Clock selector / customization center modal (Triggered on Clock Click) */}
      {customizerOpen && (
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.75)', zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(10px)' }} onClick={() => setCustomizerOpen(false)}>
          <div style={{ background: 'linear-gradient(145deg, #1d1e22, #121315)', padding: 40, borderRadius: 32, width: 850, display: 'flex', flexDirection: 'column', gap: 24, boxShadow: '0 32px 80px rgba(0,0,0,0.6)', border: '1px solid rgba(255,255,255,0.06)' }} onClick={e => e.stopPropagation()}>
            
            {/* Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 16 }}>
              <h2 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: 0.5 }}>Clock Customization & Timezone</h2>
              <button onClick={() => setCustomizerOpen(false)} style={{ background: 'transparent', border: 'none', color: 'rgba(255,255,255,0.5)', fontSize: 28, cursor: 'pointer', transition: 'color 0.2s' }} onMouseEnter={e => e.currentTarget.style.color='#fff'} onMouseLeave={e => e.currentTarget.style.color='rgba(255,255,255,0.5)'}>×</button>
            </div>

            {/* 2 Column Body */}
            <div style={{ display: 'flex', gap: 32 }}>
              {/* Left Column: Clock Designs */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ margin: '0 0 8px 0', fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 1.5 }}>Choose Clock Design</h3>
                {[
                  { id: 'analog', name: 'Classic Analog', desc: 'Elegant traditional wall-clock design' },
                  { id: 'digital-glow', name: 'Neon Glow', desc: 'Glowing green futuristic design' },
                  { id: 'digital-minimal', name: 'Minimal Digital', desc: 'Ultra-thin elegant typography' },
                  { id: 'digital-cyber', name: 'Cyberpunk Retro', desc: 'Industrial orange terminal theme' },
                  { id: 'digital-hud', name: 'Tactical HUD', desc: 'Sci-fi holographic digital overlay' },
                ].map(c => {
                  const active = clockType === c.id;
                  return (
                    <div 
                      key={c.id} 
                      onClick={() => setClockType(c.id)}
                      style={{
                        padding: '12px 18px',
                        borderRadius: 12,
                        background: active ? 'linear-gradient(135deg, rgba(73,153,102,0.15), rgba(73,153,102,0.05))' : 'rgba(255,255,255,0.02)',
                        border: `1px solid ${active ? 'rgba(73,153,102,0.4)' : 'rgba(255,255,255,0.05)'}`,
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontWeight: 600, fontSize: 16, color: active ? '#499966' : '#fff' }}>{c.name}</div>
                      <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>{c.desc}</div>
                    </div>
                  );
                })}
              </div>

              {/* Vertical Divider */}
              <div style={{ width: 1, background: 'rgba(255,255,255,0.1)' }} />

              {/* Right Column: Timezone & Country Selection */}
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ margin: '0 0 8px 0', fontSize: 14, fontWeight: 700, color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase', letterSpacing: 1.5 }}>Location & Timezone</h3>
                
                {/* Auto-locate box */}
                <div style={{ padding: 18, borderRadius: 16, background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.5)' }}>
                    Current Country: <strong style={{ color: '#fff' }}>{activeCountryName}</strong>
                  </div>
                  <button 
                    onClick={handleAutoLocate}
                    disabled={detecting}
                    style={{
                      background: detecting ? 'rgba(255,255,255,0.05)' : '#fff',
                      color: '#000',
                      padding: '12px 16px',
                      borderRadius: 12,
                      border: 'none',
                      fontSize: 14,
                      fontWeight: 600,
                      cursor: detecting ? 'not-allowed' : 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 8,
                      transition: 'opacity 0.2s'
                    }}
                    onMouseEnter={e => !detecting && (e.currentTarget.style.opacity = 0.9)}
                    onMouseLeave={e => !detecting && (e.currentTarget.style.opacity = 1)}
                  >
                    🌐 {detecting ? 'Locating...' : 'Auto-Detect Location'}
                  </button>
                </div>

                {/* Scrollable list of countries */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 200, overflowY: 'auto', paddingRight: 8 }} className="custom-scrollbar">
                  {countries.map(c => {
                    const active = activeCountryName === c.name;
                    return (
                      <div 
                        key={c.name}
                        onClick={() => handleSelectCountry(c.name, c.zone)}
                        style={{
                          padding: '10px 16px',
                          borderRadius: 10,
                          background: active ? 'rgba(255,255,255,0.05)' : 'transparent',
                          border: `1px solid ${active ? 'rgba(255,255,255,0.1)' : 'transparent'}`,
                          cursor: 'pointer',
                          fontSize: 14,
                          color: active ? '#fff' : 'rgba(255,255,255,0.6)',
                          transition: 'all 0.2s'
                        }}
                        onMouseEnter={e => { if(!active) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                        onMouseLeave={e => { if(!active) e.currentTarget.style.background = 'transparent'; }}
                      >
                        {c.name}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Done Button */}
            <button onClick={() => setCustomizerOpen(false)} style={{ width: '100%', background: '#fff', color: '#000', padding: '16px', borderRadius: 16, border: 'none', fontSize: 16, fontWeight: 600, cursor: 'pointer', transition: 'background 0.2s' }} onMouseEnter={e => e.currentTarget.style.background='#e0e0e0'} onMouseLeave={e => e.currentTarget.style.background='#fff'}>Apply Settings</button>
          </div>
        </div>
      )}

      {/* Main Flow Stack (solves overlap perfectly) */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 28, transform: 'translateY(-10px)', zIndex: 5 }}>
        
        {/* Top Timer Text */}
        {!hideTimeLeft && (
          <div style={{ textAlign: 'center', fontSize: 38, fontWeight: 500, letterSpacing: 1.5, textShadow: '0 4px 20px rgba(0,0,0,0.5)', opacity: 0.9 }}>
            {fmtMsLabel(remMs)}
          </div>
        )}

        {/* Center Clock with Arc */}
        <div 
          style={{ position: 'relative', display: 'flex', justifyContent: 'center', alignItems: 'center', cursor: 'pointer', transition: 'transform 0.3s cubic-bezier(0.4, 0, 0.2, 1)', transform: `scale(${clockScale})` }} 
          onClick={() => setCustomizerOpen(true)}
        >
          {renderClock()}
          {/* SVG Arc for Progress - only shown on digital clocks */}
          {totalMs > 0 && totalMs < goalMs && clockType !== 'analog' && (
            <svg style={{ position: 'absolute', width: 640, height: 640, zIndex: 1, pointerEvents: 'none' }} viewBox="0 0 640 640">
              <circle cx="320" cy="320" r="305" fill="none" stroke="rgba(255,255,255,0.03)" strokeWidth="12" />
              <circle cx="320" cy="320" r="305" fill="none" stroke="url(#arcGradient)" strokeWidth="12" 
                strokeDasharray={`${2 * Math.PI * 305}`}
                strokeDashoffset={`${2 * Math.PI * 305 * (1 - Math.min(totalMs/goalMs, 1))}`}
                strokeLinecap="round"
                transform="rotate(90 320 320)"
                style={{ transition: 'stroke-dashoffset 0.1s linear' }}
              />
              <defs>
                <linearGradient id="arcGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#FFCA28" />
                  <stop offset="100%" stopColor="#FF9800" />
                </linearGradient>
              </defs>
            </svg>
          )}
        </div>

        {/* Bottom Task Card - Redesigned to look extremely premium with Auto-switching */}
        {!hideTaskCard && activeTask && !allCompleted && (
          <div style={{ 
            background: 'linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)',
            backdropFilter: 'blur(30px) saturate(120%)',
            borderRadius: 24, 
            padding: '24px 32px', 
            width: 450,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 24px 64px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.1)',
            border: '1px solid rgba(255,255,255,0.08)',
            position: 'relative',
            overflow: 'hidden',
            opacity: isTransitioning ? 0 : 1,
            transform: isTransitioning ? 'scale(0.95) translateY(10px)' : 'scale(1) translateY(0)',
            transition: 'opacity 0.5s ease, transform 0.5s ease'
          }}>
            {/* Ambient accent background glow */}
            <div style={{
              position: 'absolute',
              top: -60,
              right: -60,
              width: 130,
              height: 130,
              borderRadius: '50%',
              background: activeColor,
              filter: 'blur(60px)',
              opacity: 0.35,
              pointerEvents: 'none'
            }} />
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: 2, color: activeColor, opacity: 0.9 }}>Current Focus Task</span>
                <h2 style={{ fontSize: 24, margin: '4px 0 0 0', fontWeight: 600, color: '#fff', letterSpacing: 0.5 }}>{activeTask.title}</h2>
              </div>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '4px 10px', borderRadius: 20, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.6)', textTransform: 'uppercase', letterSpacing: 1 }}>{activeTask.type}</span>
            </div>
            
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.45)', margin: '0 0 20px 0', lineHeight: 1.5 }}>{activeTask.desc}</p>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              {/* Checkbox / Status Circle */}
              <div 
                onClick={() => { if(activeTask.type !== 'time') handleTaskCheck(activeTask.id); }}
                style={{
                  width: 32, height: 32, borderRadius: '50%', border: `2px solid ${activeColor}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: activeTask.type === 'time' ? 'default' : 'pointer',
                  flexShrink: 0,
                  background: 'rgba(0,0,0,0.3)',
                  boxShadow: `0 0 10px rgba(0,0,0,0.5), inset 0 2px 4px rgba(0,0,0,0.5)`,
                  transition: 'transform 0.2s, background-color 0.2s',
                }}
                onMouseEnter={e => activeTask.type !== 'time' && (e.currentTarget.style.transform = 'scale(1.1)')}
                onMouseLeave={e => activeTask.type !== 'time' && (e.currentTarget.style.transform = 'scale(1.0)')}
              >
                {(activeTask.type === 'time' ? totalMs >= goalMs : completedTasks[activeTask.id]) && (
                  <div style={{ width: 16, height: 16, borderRadius: '50%', background: activeColor, boxShadow: `0 0 12px ${activeColor}` }} />
                )}
              </div>
              
              {/* Progress bar container */}
              <div style={{ flex: 1, position: 'relative' }}>
                <div style={{ height: 6, background: 'rgba(255,255,255,0.05)', borderRadius: 3, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.03)' }}>
                  <div style={{ 
                    width: `${activeTask.type === 'time' ? Math.min(totalMs/goalMs, 1)*100 : (completedTasks[activeTask.id] ? 100 : 0)}%`, 
                    height: '100%', 
                    background: `linear-gradient(90deg, ${activeColor} 0%, #fff 180%)`,
                    transition: 'width 0.5s cubic-bezier(0.4, 0, 0.2, 1)',
                    boxShadow: `0 0 10px ${activeColor}`
                  }} />
                </div>
                {activeTask.type === 'time' && (
                  <span style={{ position: 'absolute', right: 0, top: 10, fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.3)', letterSpacing: 0.5 }}>
                    {Math.round(Math.min(totalMs/goalMs, 1)*100)}% Complete
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Celebratory box when all tasks are complete */}
        {!hideTaskCard && allCompleted && (
          <div style={{
            background: 'linear-gradient(135deg, rgba(73, 153, 102, 0.15) 0%, rgba(73, 153, 102, 0.05) 100%)',
            backdropFilter: 'blur(30px) saturate(120%)',
            borderRadius: 24, 
            padding: '32px', 
            width: 450,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
            boxShadow: '0 24px 64px rgba(0,0,0,0.5), inset 0 1px 1px rgba(255,255,255,0.15)',
            border: '1px solid rgba(73, 153, 102, 0.3)',
            animation: 'pulseCelebration 2s infinite ease-in-out',
            transform: 'scale(1)',
            transition: 'all 0.5s ease'
          }}>
            <div style={{
              width: 56, height: 56, borderRadius: '50%', background: '#499966',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: '0 0 20px rgba(73, 153, 102, 0.6)', marginBottom: 16
            }}>
              <span style={{ color: '#fff', fontSize: 28, fontWeight: 900 }}>✓</span>
            </div>
            <h2 style={{ fontSize: 22, margin: '0 0 8px 0', fontWeight: 600, color: '#fff', letterSpacing: 0.5 }}>All Tasks Completed!</h2>
            <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.55)', margin: 0, lineHeight: 1.5 }}>Outstanding job! You've crushed all of your focus session targets for today.</p>
          </div>
        )}
      </div>

      {/* Hidden audio element for Music Player */}
      {musicUrl && (() => {
        const embed = getEmbedUrl(musicUrl);
        if (embed) {
          return (
            <iframe 
              ref={audioRef}
              width="0" height="0" 
              src={embed} title="Music Player" 
              frameBorder="0" 
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
              allowFullScreen 
              style={{ position: 'absolute', opacity: 0, pointerEvents: 'none' }}
              onLoad={() => setMusicPlaying(true)}
            />
          );
        } else {
          return (
            <audio 
              ref={audioRef} 
              src={musicUrl} 
              loop 
              autoPlay
              onPlay={() => setMusicPlaying(true)} 
              onPause={() => setMusicPlaying(false)} 
            />
          );
        }
      })()}

      {/* Floating Master Controller Widget */}
      {showMasterCtrl && (clockType === 'yt-frame' || clockType === 'music-player') && (
        <div style={{ position: 'fixed', bottom: 30, right: 30, zIndex: 50, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
          {masterCtrlOpen && (
            <div style={{ background: 'rgba(20, 20, 25, 0.95)', backdropFilter: 'blur(16px)', padding: '20px 24px', borderRadius: 16, border: '1px solid rgba(255,255,255,0.1)', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', width: 280, transformOrigin: 'bottom right', animation: 'scaleUp 0.2s ease-out', display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ fontSize: 15, fontWeight: 700, color: '#fff', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: 10 }}>Master Controller</div>
              
              {/* Audio Volume (Master Volume) */}
              {clockType === 'music-player' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>Audio Volume</div>
                  <input type="range" min="0" max="100" step="1" defaultValue="100" onChange={e => {
                    if (audioRef.current) {
                      if (audioRef.current.tagName === 'IFRAME') {
                        audioRef.current.contentWindow.postMessage(JSON.stringify({
                          event: 'command',
                          func: 'setVolume',
                          args: [parseInt(e.target.value, 10)]
                        }), '*');
                      } else {
                        audioRef.current.volume = e.target.value / 100;
                      }
                    }
                  }} style={{ width: '100%', accentColor: '#fff', cursor: 'pointer' }} />
                </div>
              )}

              {/* YT Frame Scale and Volume */}
              {clockType === 'yt-frame' && (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>Widget Size</div>
                    <input type="range" min="0.6" max="3.0" step="0.1" value={ytScale} onChange={e => setYtScale(parseFloat(e.target.value))} style={{ width: '100%', accentColor: '#fff', cursor: 'pointer' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'rgba(255,255,255,0.5)', textTransform: 'uppercase', letterSpacing: 1 }}>Video Volume</div>
                    <input type="range" min="0" max="100" step="1" defaultValue="100" onChange={e => {
                      if (ytIframeRef.current && ytIframeRef.current.contentWindow) {
                        ytIframeRef.current.contentWindow.postMessage(JSON.stringify({
                          event: 'command',
                          func: 'setVolume',
                          args: [parseInt(e.target.value, 10)]
                        }), '*');
                      }
                    }} style={{ width: '100%', accentColor: '#fff', cursor: 'pointer' }} />
                  </div>
                </>
              )}

              {/* Play/Pause for Music Player */}
              {clockType === 'music-player' && musicUrl && (
                <button 
                  onClick={() => {
                    if (audioRef.current) {
                      if (audioRef.current.tagName === 'IFRAME') {
                        audioRef.current.contentWindow.postMessage(JSON.stringify({
                          event: 'command',
                          func: musicPlaying ? 'pauseVideo' : 'playVideo',
                          args: []
                        }), '*');
                        setMusicPlaying(!musicPlaying);
                      } else {
                        if (musicPlaying) audioRef.current.pause();
                        else audioRef.current.play();
                      }
                    }
                  }}
                  style={{ width: '100%', padding: '12px', borderRadius: 10, border: 'none', background: 'rgba(255,255,255,0.1)', color: '#fff', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                >
                  {musicPlaying ? (
                    <><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg> Pause Audio</>
                  ) : (
                    <><svg width="16" height="16" viewBox="0 0 24 24" fill="#fff"><path d="M5 3l14 9-14 9V3z"/></svg> Play Audio</>
                  )}
                </button>
              )}
            </div>
          )}

          <div 
            onClick={() => setMasterCtrlOpen(!masterCtrlOpen)}
            style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, #3a3b40, #2c2d30)', border: '1px solid rgba(255,255,255,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', boxShadow: '0 8px 30px rgba(0,0,0,0.5)', transition: 'transform 0.2s, background 0.2s' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
          >
            {/* Controller Icon */}
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l-.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </div>
        </div>
      )}

      {/* Right Side Task Tabs */}
      {!hideTabs && activeTasksList.length > 0 && (
        <div style={{ position: 'absolute', right: 0, top: '50%', transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 8, zIndex: 10 }}>
          {activeTasksList.map((task, idx) => {
            const isActive = task.id === activeTaskId;
            const color = colors[idx % colors.length];
            const isComp = task.type === 'time' ? totalMs >= goalMs : completedTasks[task.id];
            return (
              <div 
                key={task.id}
                onClick={() => !allCompleted && setActiveTaskId(task.id)}
                style={{
                  background: isActive ? 'linear-gradient(90deg, rgba(240,240,240,1), rgba(220,220,220,1))' : 'rgba(255,255,255,0.05)',
                  backdropFilter: 'blur(10px)',
                  color: isActive ? '#000' : 'rgba(255,255,255,0.6)',
                  padding: '16px 24px',
                  borderLeft: `8px solid ${color}`,
                  cursor: allCompleted ? 'default' : 'pointer',
                  transform: isActive ? 'translateX(0)' : 'translateX(40px)',
                  width: isActive ? 280 : 240,
                  transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                  borderTopLeftRadius: 16,
                  borderBottomLeftRadius: 16,
                  fontSize: 18,
                  fontWeight: 600,
                  boxShadow: isActive ? '-8px 12px 24px rgba(0,0,0,0.3)' : 'none',
                  border: isActive ? 'none' : '1px solid rgba(255,255,255,0.05)',
                  borderRight: 'none',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  textDecoration: isComp ? 'line-through' : 'none',
                  opacity: isComp ? 0.6 : 1
                }}
                onMouseEnter={e => !isActive && !allCompleted && (e.currentTarget.style.transform = 'translateX(20px)')}
                onMouseLeave={e => !isActive && !allCompleted && (e.currentTarget.style.transform = 'translateX(40px)')}
              >
                {task.title} {isComp && '✓'}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
