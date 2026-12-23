import { useState, useEffect, useCallback } from 'react';
import './App.css';
import { lsGet, lsSet, todayStr, yesterdayStr } from './utils/helpers';

// Pages
import FocusModePage from './pages/FocusZone';
import Dashboard from './pages/Dashboard';
import AdminPage from './pages/AdminPage';
import SupportPage from './pages/SupportPage';
import BookViewerPage from './pages/BookViewerPage';
import IntroPage from './pages/IntroPage';
import DevLogs from './pages/DevLogs';
import TestIntroPage from './pages/test';



// Components
import WelcomeModal from './components/WelcomeModal';

export default function App() {
  const [urlPath, setUrlPath] = useState(window.location.pathname);
  const navigate = useCallback((to) => {
    window.history.pushState(null, '', to);
    setUrlPath(to);
  }, []);

  const [modalVisible, setModalVisible] = useState(false);
  const [timezone, setTimezone] = useState(() => lsGet('ldi_timezone', 'auto'));
  const [clockStyle, setClockStyle] = useState(() => lsGet('ldi_clock_style', 'classic'));
  const [page, setPage] = useState('intro');

  const handleCTA = () => setModalVisible(true);
  const closeAndGo = () => { setModalVisible(false); setPage('dashboard'); };


  // Persist timezone & clock style
  useEffect(() => { lsSet('ldi_timezone', timezone); }, [timezone]);
  useEffect(() => { lsSet('ldi_clock_style', clockStyle); }, [clockStyle]);

  // Dynamic Favicon Clock
  useEffect(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');

    const updateFavicon = () => {
      const d = new Date();
      ctx.clearRect(0, 0, 64, 64);
      
      // Clock face background
      ctx.beginPath();
      ctx.arc(32, 32, 30, 0, 2 * Math.PI);
      ctx.fillStyle = '#1e1e1e';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#4CAF50';
      ctx.stroke();

      // Minute Hand
      ctx.save();
      ctx.translate(32, 32);
      ctx.rotate((d.getMinutes() * Math.PI) / 30);
      ctx.beginPath();
      ctx.moveTo(0, 5);
      ctx.lineTo(0, -22);
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      // Hour Hand
      ctx.save();
      ctx.translate(32, 32);
      ctx.rotate(((d.getHours() % 12) * Math.PI) / 6 + (d.getMinutes() * Math.PI) / 360);
      ctx.beginPath();
      ctx.moveTo(0, 4);
      ctx.lineTo(0, -14);
      ctx.lineWidth = 5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.restore();

      const link = document.getElementById('favicon');
      if (link) {
        link.type = 'image/png';
        link.href = canvas.toDataURL('image/png');
      }
    };

    updateFavicon();
    const int = setInterval(updateFavicon, 60000); // update every minute
    return () => clearInterval(int);
  }, []);

  // Load books-data.json if not present in localStorage
  useEffect(() => {
    if (!lsGet('ldi_books', null)) {
      fetch('/books-data.json')
        .then(res => res.json())
        .then(data => {
          const formatted = data.map(b => ({ ...b, read: b.read || false }));
          lsSet('ldi_books', formatted);
        })
        .catch(() => {});
    }
  }, []);

  // Trigger streak check on load
  useEffect(() => {
    const checkStreakCollapse = () => {
      const prev = lsGet('ldi_streak', { count: 0, lastGoalDate: null });
      if (!prev.lastGoalDate) return;
      const today = todayStr();
      const yest = yesterdayStr();
      
      // If user missed yesterday entirely, collapse streak
      if (prev.lastGoalDate !== today && prev.lastGoalDate !== yest) {
        lsSet('ldi_streak', { count: 0, lastGoalDate: null });
      }
    };
    checkStreakCollapse();
  }, []);

  useEffect(() => {
    const onPop = () => setUrlPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Routing
  if (urlPath === '/admin') {
    return <div key="/admin" className="page-container"><AdminPage navigate={navigate}/></div>;
  }

  if (urlPath === '/focus-zone') {
    return <div key="/focus-zone" className="page-container"><FocusModePage navigate={navigate} timezone={timezone} /></div>;
  }

  if (urlPath === '/support') {
    return <div key="/support" className="page-container"><SupportPage navigate={navigate}/></div>;
  }

  if (urlPath === '/dev-logs') {
    return <div key="/dev-logs" className="page-container"><DevLogs navigate={navigate}/></div>;
  }

  if (urlPath === '/test') {
    return (
      <div key="/test" className="app page-container">
        <TestIntroPage
          handleCTA={handleCTA}
          timezone={timezone}
          setTimezone={setTimezone}
          clockStyle={clockStyle}
          setClockStyle={setClockStyle}
          navigate={navigate}
          setPage={setPage}
        />
        <WelcomeModal visible={modalVisible} onClose={closeAndGo} />
      </div>
    );
  }



  if (urlPath.startsWith('/book')) {
    return <div key={urlPath} className="page-container"><BookViewerPage navigate={navigate}/></div>;
  }

  // Dashboard state
  if (page === 'dashboard') {
    return <div key="dashboard" className="page-container"><Dashboard onBack={() => setPage('intro')} timezone={timezone} navigate={navigate}/></div>;
  }

  // Intro / landing page
  return (
    <div key="intro" className="app page-container">
      <IntroPage
        handleCTA={handleCTA}
        timezone={timezone}
        setTimezone={setTimezone}
        clockStyle={clockStyle}
        setClockStyle={setClockStyle}
        navigate={navigate}
        setPage={setPage}
      />

      <WelcomeModal visible={modalVisible} onClose={closeAndGo} />
    </div>
  );
}
