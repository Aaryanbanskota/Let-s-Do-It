import { useState, useEffect, useRef, useCallback } from 'react';
import { lsGet, lsSet, todayStr, fmtMs } from '../utils/helpers';

export default function TimeTracker({ onGoalReached, goalMin }) {
  const sessionKey = `ldi_session_${todayStr()}`;
  const goalMs = goalMin * 60 * 1000;

  const [running, setRunning]     = useState(false);
  const [totalMs, setTotalMs]     = useState(() => lsGet(sessionKey,{totalMs:0}).totalMs);
  const [goalReached, setGoalReached] = useState(() => lsGet(sessionKey,{goalReached:false}).goalReached);

  const intervalRef  = useRef(null);
  const startRef     = useRef(null);
  const baseMsRef    = useRef(totalMs);

  const persist = useCallback((ms, reached) => {
    lsSet(sessionKey, { totalMs: ms, goalReached: reached });
  }, [sessionKey]);

  useEffect(() => {
    if (running) {
      startRef.current = Date.now();
      intervalRef.current = setInterval(() => {
        const elapsed = Date.now() - startRef.current;
        const ms = baseMsRef.current + elapsed;
        setTotalMs(ms);
        const reached = ms >= goalMs;
        persist(ms, reached || goalReached);
        if (reached && !goalReached) {
          setGoalReached(true);
          onGoalReached?.();
        }
      }, 500);
    } else {
      clearInterval(intervalRef.current);
      if (startRef.current) baseMsRef.current = totalMs;
    }
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, goalMs, goalReached, persist, onGoalReached]);

  const toggle = () => {
    if (!running) baseMsRef.current = totalMs;
    setRunning(r => !r);
  };

  const reset = () => {
    if (window.confirm('Reset study time for today?')) {
      setRunning(false);
      clearInterval(intervalRef.current);
      setTotalMs(0); setGoalReached(false);
      baseMsRef.current = 0;
      persist(0, false);
    }
  };

  const pct   = Math.min(totalMs/goalMs,1)*100;
  const remMs = Math.max(goalMs-totalMs,0);
  const goalLabel = `${Math.floor(goalMin/60)}h${goalMin%60>0?` ${goalMin%60}m`:''}`;

  return (
    <div className={`time-tracker-card ${goalReached?'time-tracker-card--goal':''} ${running?'time-tracker-card--running':''}`}>
      <div className="tracker-header">
        <div className="tracker-title-row">
          <span className="tracker-icon">⚡</span>
          <h3>Focus Session</h3>
        </div>
        <span className="tracker-target-pill">Target: {goalLabel}</span>
      </div>

      <div className="tracker-center">
        <div className="tracker-timer-display">
          <span className="tracker-digits">{fmtMs(totalMs)}</span>
          <span className="tracker-status-text">{running ? 'Ticking...' : 'Paused'}</span>
        </div>
      </div>

      <div className="tracker-progress-section">
        <div className="tracker-progress-track">
          <div className="tracker-progress-fill" style={{width:`${pct}%`}}/>
        </div>
        <div className="tracker-progress-labels">
          <span>{Math.round(pct)}% Complete</span>
          <span>{goalReached ? 'Streak Secured!' : `${fmtMs(remMs)} remaining`}</span>
        </div>
      </div>

      <div className="tracker-controls-row">
        <button className={`tracker-control-btn ${running?'pause':'start'}`} onClick={toggle}>
          {running ? 'Pause Session' : 'Start Focus'}
        </button>
        <button className="tracker-reset-btn" onClick={reset} title="Reset Timer">Reset</button>
      </div>
    </div>
  );
}
