import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { lsGet, lsSet, todayStr, yesterdayStr } from '../utils/helpers';
import LiveClock from '../components/LiveClock';
import StreakArc from '../components/StreakArc';
import TimeTracker from '../components/TimeTracker';

export default function Dashboard({ onBack, timezone, navigate }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [streak, setStreak] = useState(() => lsGet('ldi_streak',{count:0}).count);
  const [flashId, setFlashId] = useState(null);
  const [books, setBooks] = useState([]);
  const [showAddBook, setShowAddBook] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  useEffect(() => {
    fetch('/books-data.json')
      .then(res => res.json())
      .then(data => {
        const saved = lsGet('ldi_books', []);
        
        // Merge: keep data from books-data.json, override 'read' status if it exists in saved list
        const merged = data.map(dbBook => {
          const userBook = saved.find(sb => sb.title === dbBook.title || sb.id === dbBook.id);
          return {
            ...dbBook,
            read: userBook ? userBook.read : false
          };
        });
        
        // Retain any custom books user added manually
        const customBooks = saved.filter(sb => !data.some(dbBook => dbBook.title === sb.title || dbBook.id === sb.id));
        const finalBooks = [...merged, ...customBooks];
        
        setBooks(finalBooks);
        lsSet('ldi_books', finalBooks);
      })
      .catch(() => {
        const saved = lsGet('ldi_books', []);
        setBooks(saved);
      });
  }, []);

  // Sync books to local storage whenever they change
  useEffect(() => {
    if (books.length > 0) {
      lsSet('ldi_books', books);
    }
  }, [books]);

  const [adminTasks] = useState(() => lsGet('ldi_admin_tasks', [
    { id:1, title:'Daily Study Session', desc:'Complete your daily study goal to earn a streak day', type:'time', active:true },
    { id:2, title:'Read a Chapter', desc:'Read at least one chapter of your current book', type:'checkbox', active:true },
  ]));

  // Track completed admin tasks for the day — poll localStorage every 2s so FocusZone completions sync instantly
  const [completedTasks, setCompletedTasks] = useState(() => lsGet(`ldi_completed_tasks_${todayStr()}`, {}));

  const goalMin = lsGet('ldi_goal_minutes', 120);
  const goalMs = goalMin * 60 * 1000;
  
  const [totalMs, setTotalMs] = useState(() => lsGet(`ldi_session_${todayStr()}`, {totalMs:0}).totalMs);
  useEffect(() => {
    const int = setInterval(() => {
      setTotalMs(lsGet(`ldi_session_${todayStr()}`, {totalMs:0}).totalMs);
      // Sync completed tasks from localStorage (FocusZone may have updated them)
      setCompletedTasks(lsGet(`ldi_completed_tasks_${todayStr()}`, {}));
      // Sync streak from localStorage (FocusZone timer may have secured it)
      const latestStreak = lsGet('ldi_streak', { count: 0 }).count;
      setStreak(prev => prev !== latestStreak ? latestStreak : prev);
    }, 2000);
    return () => clearInterval(int);
  }, []);

  const streakRef = useRef(null);
  const booksRef  = useRef(null);
  const timerRef  = useRef(null);

  const scrollTo = (ref, tab) => {
    setActiveTab(tab);
    ref.current?.scrollIntoView({ behavior:'smooth', block:'start' });
  };

  useEffect(() => {
    lsSet('ldi_books', books);
  }, [books]);

  // Warn before leaving if goal not reached
  useEffect(() => {
    const session = lsGet(`ldi_session_${todayStr()}`, { goalReached:false });
    const warn = (e) => {
      if (!session.goalReached) {
        e.preventDefault();
        e.returnValue = '⚠️ Your streak is not yet secured for today! You must complete your study goal to keep your streak alive.';
        return e.returnValue;
      }
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [goalMin]);

  const handleGoalReached = useCallback(() => {
    const prev = lsGet('ldi_streak', { count:0, lastGoalDate:null });
    const today = todayStr(), yest = yesterdayStr();
    let newCount;
    if (prev.lastGoalDate === today)       newCount = prev.count;
    else if (prev.lastGoalDate === yest)   newCount = prev.count + 1;
    else                                   newCount = 1;
    lsSet('ldi_streak', { count:newCount, lastGoalDate:today });
    setStreak(newCount);
  }, []);

  const toggleBook = (id) => setBooks(books.map(b => b.id===id ? {...b,read:!b.read} : b));

  const handleBookClick = (book) => {
    setFlashId(book.id);
    setTimeout(() => { 
      const target = book.file || book.url || 'https://www.amazon.com';
      navigate(`/book?file=${encodeURIComponent(target)}&title=${encodeURIComponent(book.title)}`);
      setFlashId(null); 
    }, 280);
  };

  const toggleAdminTask = (id) => {
    const isCurrentlyDone = !!completedTasks[id];
    const updated = { ...completedTasks, [id]: !isCurrentlyDone };
    setCompletedTasks(updated);
    lsSet(`ldi_completed_tasks_${todayStr()}`, updated);

    // Only increment streak when CHECKING (not unchecking) a checkbox task
    // and only if the streak hasn't already been recorded for today
    if (!isCurrentlyDone) {
      const prev = lsGet('ldi_streak', { count: 0, lastGoalDate: null });
      const today = todayStr(), yest = yesterdayStr();
      // Don't double-count if already recorded today
      if (prev.lastGoalDate !== today) {
        let newCount;
        if (prev.lastGoalDate === yest) newCount = prev.count + 1;
        else                            newCount = 1;
        lsSet('ldi_streak', { count: newCount, lastGoalDate: today });
        setStreak(newCount);
      }
    }
  };

  const readCount = books.filter(b=>b.read).length;

  return (
    <div className="dashboard-page">
      <nav className="navbar">
        <div className="nav-logo clickable-logo" onClick={onBack} title="Back to Intro">
          <LiveClock size="nav" timezone={timezone}/>
          <h1 className="nav-brand" style={{ margin: 0 }}>Let's-Do-It</h1>
        </div>
        <div className="nav-links">
          {[
            { label:'Dashboard', tab:'dashboard', ref:streakRef },
            { label:'Books',     tab:'books',     ref:booksRef  },
          ].map(({label,tab,ref}) => (
            <button key={tab}
              className={`nav-link nav-link-btn ${activeTab===tab?'active':''}`}
              onClick={() => scrollTo(ref, tab)}>
              {label}
            </button>
          ))}
          <button
            className={`nav-link nav-link-btn ${activeTab==='timer'?'active':''}`}
            onClick={() => navigate('/focus-zone')}>
            Timer
          </button>
          <button className="nav-link nav-link-btn" onClick={() => navigate('/support')}>Support</button>
        </div>
      </nav>

      <main className="db-main">

        {/* ══ Streak + Stats ══ */}
        <section className="db-section" ref={streakRef}>
          <div className="db-card streak-card">
            <div className="streak-left">
              <StreakArc streak={streak}/>
              <p className="streak-label">Streak Status</p>
              <div className="streak-controls">
                <button className="control-btn" onClick={()=>{const n=Math.max(0,streak-1);setStreak(n);lsSet('ldi_streak',{count:n,lastGoalDate:lsGet('ldi_streak',{}).lastGoalDate});}}>−</button>
                <span className="control-val">{streak} Days active</span>
                <button className="control-btn" onClick={()=>{const n=Math.min(30,streak+1);setStreak(n);lsSet('ldi_streak',{count:n,lastGoalDate:lsGet('ldi_streak',{}).lastGoalDate});}}>+</button>
              </div>
            </div>
            
            <div className="streak-right">
              <div className="stat-box">
                <span className="stat-num">{streak}</span>
                <span className="stat-lbl">Day Streak</span>
              </div>
              <div className="stat-box">
                <span className="stat-num">{30-streak > 0 ? 30-streak : 0}</span>
                <span className="stat-lbl">Days to Goal</span>
              </div>
              <div className="stat-box">
                <span className="stat-num">{Math.round((streak/30)*100)}%</span>
                <span className="stat-lbl">Milestone</span>
              </div>
              <div className="stat-box stat-box-accent">
                <span className="stat-num">{readCount}/{books.length}</span>
                <span className="stat-lbl">Books Finished</span>
              </div>
            </div>
          </div>
        </section>

        {/* ══ Books ══ */}
        {(() => {
          const readCount2 = books.filter(b => b.read).length;
          const bookPalettes = [
            ['#FF6B6B','#FF8E53'],['#4ECDC4','#2CB5A0'],['#A855F7','#7C3AED'],
            ['#F59E0B','#D97706'],['#3B82F6','#1D4ED8'],['#EC4899','#BE185D'],
            ['#10B981','#047857'],['#F97316','#C2410C'],['#6366F1','#4338CA'],
            ['#14B8A6','#0F766E'],['#E879F9','#A21CAF'],['#FB923C','#EA580C'],
          ];
          const getBookPalette = (id) => bookPalettes[id % bookPalettes.length];
          return (
          <section className="db-section" ref={booksRef}>
            {/* Header row */}
            <div className="reading-header">
              <div>
                <h2 className="db-section-title" style={{marginBottom:4}}>📚 Reading List</h2>
                <p className="reading-sub">{readCount2} of {books.length} books completed</p>
              </div>
              <div className="reading-progress-pill">
                <div className="reading-progress-ring">
                  <svg width="48" height="48" viewBox="0 0 48 48">
                    <circle cx="24" cy="24" r="18" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4"/>
                    <circle cx="24" cy="24" r="18" fill="none"
                      stroke="#5CB87A" strokeWidth="4" strokeLinecap="round"
                      strokeDasharray={`${2*Math.PI*18}`}
                      strokeDashoffset={`${2*Math.PI*18*(1 - (books.length > 0 ? readCount2/books.length : 0))}`}
                      transform="rotate(-90 24 24)"
                      style={{transition:'stroke-dashoffset 0.8s ease'}}
                    />
                  </svg>
                  <span className="reading-ring-pct">{books.length > 0 ? Math.round((readCount2/books.length)*100) : 0}%</span>
                </div>
                <span className="reading-progress-label">Complete</span>
              </div>
            </div>

            {/* Book cards grid */}
            <div className="book-shelf-grid">
              {books.map((book, idx) => {
                const [c1, c2] = getBookPalette(idx);
                return (
                <div key={book.id}
                  className={`book-shelf-card ${book.read ? 'book-shelf-card--read' : ''} ${flashId===book.id?'book-shelf-card--flash':''}`}
                  onClick={() => handleBookClick(book)}
                >
                  {/* Colorful spine panel */}
                  <div className="book-spine" style={{background:`linear-gradient(160deg,${c1},${c2})`}}>
                    <div className="book-spine-shimmer"/>
                    <span className="book-spine-title">{book.title}</span>
                    {book.read && (
                      <div className="book-spine-check">
                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                          <circle cx="10" cy="10" r="9" fill="rgba(0,0,0,0.3)"/>
                          <path d="M6 10L9 13L14 7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                        </svg>
                      </div>
                    )}
                  </div>

                  {/* Card body */}
                  <div className="book-shelf-body">
                    <div className="book-shelf-top">
                      <span className="book-shelf-title">{book.title}</span>
                      <span className={`book-shelf-pill ${book.read ? 'book-shelf-pill--done' : ''}`}>
                        {book.read ? '✓ Read' : 'Reading'}
                      </span>
                    </div>
                    <span className="book-shelf-hint">Open Book Link →</span>

                    {/* Bottom row: flame toggle + progress dots */}
                    <div className="book-shelf-bottom">
                      <button
                        className="book-shelf-flame"
                        onClick={e => { e.stopPropagation(); toggleBook(book.id); }}
                        title={book.read ? 'Mark unread' : 'Mark as read'}
                      >
                        <img src="/flame.gif" alt="flame" style={{width:28,height:28,objectFit:'contain'}}/>
                        <span>{book.read ? 'Unmark' : 'Mark Read'}</span>
                      </button>
                      <div className="book-shelf-dots">
                        {[0,1,2,3,4].map(i => (
                          <div key={i} className="book-dot" style={{background: book.read ? c2 : 'rgba(255,255,255,0.12)'}}/>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )})}

              {/* Add New Book card */}
              <div className="book-shelf-add" onClick={() => {
                setNewTitle('');
                setNewUrl('');
                setShowAddBook(true);
              }}>
                <div className="book-shelf-add-icon">＋</div>
                <span className="book-shelf-add-text">Add New Book</span>
              </div>
            </div>
          </section>
          );
        })()}


        {/* ══ Admin Tasks / Guidelines ══ */}
        {(() => {
          const activeTasks = adminTasks.filter(t => t.active);
          const allTasksDone = activeTasks.every(task => {
            const isTimeTask = task.type === 'time';
            return isTimeTask ? totalMs >= goalMs : completedTasks[task.id];
          });
          const completedCount = activeTasks.filter(task => {
            const isTimeTask = task.type === 'time';
            return isTimeTask ? totalMs >= goalMs : completedTasks[task.id];
          }).length;
          
          return (
          <section className="db-section">
            <div className="tasks-section-header">
              <div>
                <h2 className="db-section-title" style={{marginBottom: 4}}>📋 Today's Assigned Tasks</h2>
                <p className="tasks-section-sub">{completedCount} of {activeTasks.length} completed</p>
              </div>
              <div className="tasks-overall-progress">
                <div className="tasks-overall-track">
                  <div className="tasks-overall-fill" style={{width: `${activeTasks.length > 0 ? (completedCount / activeTasks.length) * 100 : 0}%`}}/>
                </div>
                <span className="tasks-overall-pct">{activeTasks.length > 0 ? Math.round((completedCount / activeTasks.length) * 100) : 0}%</span>
              </div>
            </div>

            {allTasksDone ? (
              <div className="tasks-all-done-banner">
                <div className="tasks-done-glow"/>
                <div className="tasks-done-icon">🎉</div>
                <div className="tasks-done-content">
                  <h3 className="tasks-done-title">All Tasks Complete!</h3>
                  <p className="tasks-done-sub">Amazing work — you crushed today's goals. Your streak is secure.</p>
                </div>
                <div className="tasks-done-check">
                  <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                    <circle cx="24" cy="24" r="22" fill="#499966" opacity="0.15" stroke="#499966" strokeWidth="2"/>
                    <path d="M14 24L21 31L34 17" stroke="#5CB87A" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </div>
              </div>
            ) : null}

            {/* Side-by-side grid layout for tasks */}
            <div className="assigned-tasks-grid">
              {activeTasks.map(task => {
                const isTimeTask = task.type === 'time';
                const progressPct = isTimeTask ? Math.min(totalMs / goalMs, 1) * 100 : 0;
                const isCompleted = isTimeTask ? totalMs >= goalMs : completedTasks[task.id];
                const goalMin2 = lsGet('ldi_goal_minutes', 120);
                const goalLabel = `${Math.floor(goalMin2/60)}h${goalMin2%60>0?` ${goalMin2%60}m`:''}`;
                return (
                <div key={task.id} 
                  className={`assigned-task-card-v2 ${isCompleted ? 'assigned-task-card-v2--done' : ''}`}
                  onClick={() => { if (!isTimeTask) toggleAdminTask(task.id); }}>
                  
                  {/* Left: Status indicator */}
                  <div className="atv2-status">
                    {isTimeTask ? (
                      <div className="atv2-ring-wrap">
                        <svg width="52" height="52" viewBox="0 0 52 52">
                          <circle cx="26" cy="26" r="22" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4"/>
                          <circle cx="26" cy="26" r="22" fill="none"
                            stroke={isCompleted ? '#5CB87A' : '#FF8C00'}
                            strokeWidth="4"
                            strokeLinecap="round"
                            strokeDasharray={`${2 * Math.PI * 22}`}
                            strokeDashoffset={`${2 * Math.PI * 22 * (1 - progressPct / 100)}`}
                            transform="rotate(-90 26 26)"
                            style={{transition:'stroke-dashoffset 0.6s ease'}}
                          />
                          <text x="26" y="30" textAnchor="middle" fill={isCompleted ? '#5CB87A' : '#fff'} fontSize="12" fontWeight="700">
                            {isCompleted ? '✓' : `${Math.round(progressPct)}%`}
                          </text>
                        </svg>
                      </div>
                    ) : (
                      <div className={`atv2-checkbox ${isCompleted ? 'atv2-checkbox--done' : ''}`}>
                        {isCompleted && (
                          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                            <path d="M4 9L8 13L14 6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                          </svg>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Middle: Task info */}
                  <div className="atv2-info">
                    <span className="atv2-title">{task.title}</span>
                    <span className="atv2-desc">{task.desc}</span>
                    {isTimeTask && (
                      <div className="atv2-progress-bar">
                        <div className="atv2-progress-fill" style={{width:`${progressPct}%`, background: isCompleted ? '#5CB87A' : 'linear-gradient(90deg,#FF6B00,#FF8C00)'}}/>
                        <span className="atv2-progress-label">{isCompleted ? `Goal reached: ${goalLabel}` : `${Math.round(progressPct)}% of ${goalLabel}`}</span>
                      </div>
                    )}
                  </div>

                  {/* Right: Type badge + completed mark */}
                  <div className="atv2-right">
                    <span className="atv2-badge atv2-badge--" style={{background: isTimeTask ? 'rgba(255,140,0,0.12)' : 'rgba(73,153,102,0.12)', color: isTimeTask ? '#FF8C00' : '#5CB87A', border: isTimeTask ? '1px solid rgba(255,140,0,0.2)' : '1px solid rgba(73,153,102,0.2)'}}>
                      {isTimeTask ? '⏱ Time' : '✓ Task'}
                    </span>
                    {isCompleted && <span className="atv2-done-pill">Done ✓</span>}
                  </div>
                </div>
              )})}
            </div>
          </section>
          );
        })()}

        {/* ══ Time Tracker ══ */}
        <section className="db-section" ref={timerRef}>
          <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom: 24}}>
            <h2 className="db-section-title" style={{marginBottom:0}}>⏱ Timer</h2>
            <button className="nav-cta" onClick={() => navigate('/focus-zone')} style={{height: 48, borderRadius: 24}}>
              <span className="nav-cta-text" style={{fontSize: 20}}>Total Focus Zone</span>
            </button>
          </div>
          <TimeTracker onGoalReached={handleGoalReached} goalMin={goalMin}/>
        </section>

      </main>

      {/* Add New Book Modal */}
      {showAddBook && createPortal(
        <div className="add-book-overlay" onClick={() => setShowAddBook(false)} style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(0, 0, 0, 0.75)', zIndex: 9999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          backdropFilter: 'blur(8px)'
        }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{
            background: '#1E1E1E', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)',
            width: '90%', maxWidth: '700px', display: 'flex', flexDirection: 'row',
            boxShadow: '0 24px 64px rgba(0,0,0,0.6)', overflow: 'hidden'
          }}>
            {/* Left side: Form fields */}
            <div style={{ flex: 1, padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <h2 style={{ margin: 0, color: '#fff', fontSize: '24px' }}>Add New Book</h2>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', fontWeight: 'bold' }}>Book Name</label>
                <input 
                  type="text" 
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. Clean Code"
                  autoFocus
                  style={{
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', 
                    color: '#fff', padding: '12px 16px', borderRadius: '8px', fontSize: '16px', outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', fontWeight: 'bold' }}>URL</label>
                <input 
                  type="text" 
                  value={newUrl}
                  onChange={e => setNewUrl(e.target.value)}
                  placeholder="https://..."
                  style={{
                    background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.2)', 
                    color: '#fff', padding: '12px 16px', borderRadius: '8px', fontSize: '16px', outline: 'none'
                  }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button 
                  onClick={() => setShowAddBook(false)}
                  style={{ flex: 1, padding: '12px', background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Cancel
                </button>
                <button 
                  onClick={() => {
                    if (newTitle.trim()) {
                      setBooks(prev => [...prev, { id: Date.now(), title: newTitle.trim(), read: false, url: newUrl.trim() }]);
                      setShowAddBook(false);
                    }
                  }}
                  style={{ flex: 1, padding: '12px', background: '#FF8C00', border: 'none', color: '#fff', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                >
                  Add Book
                </button>
              </div>
            </div>

            {/* Right side: Note */}
            <div style={{ 
              width: '240px', background: 'rgba(255,140,0,0.1)', borderLeft: '1px solid rgba(255,140,0,0.2)',
              padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'center'
            }}>
              <div style={{ fontSize: '32px', marginBottom: '16px' }}>💡</div>
              <h3 style={{ color: '#FF8C00', margin: '0 0 12px 0', fontSize: '18px' }}>Important Note</h3>
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', lineHeight: '1.5', margin: 0 }}>
                Make sure your link is of a <strong>public view PDF</strong>. If the link is private or requires authentication, the viewer will not be able to display it correctly.
              </p>
            </div>
          </div>
        </div>
      , document.body)}
    </div>
  );
}
