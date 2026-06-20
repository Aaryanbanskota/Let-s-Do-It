import { useEffect } from 'react';

export default function WelcomeModal({ visible, onClose }) {
  useEffect(() => {
    if (visible) { const t = setTimeout(onClose, 800); return () => clearTimeout(t); }
  }, [visible, onClose]);
  return (
    <div className={`modal-overlay ${visible?'modal-visible':''}`} onClick={onClose}>
      <div className="modal-box" onClick={e=>e.stopPropagation()}>
        <div className="modal-content">
          <div className="modal-text">
            <h2 className="modal-headline">Welcome aboard.</h2>
            <p className="modal-sub">Your journey to unbreakable discipline starts now.</p>
          </div>
          <div className="modal-circle-arrow">
            <svg width="84" height="84" viewBox="0 0 84 84" fill="none">
              <circle cx="42" cy="42" r="38" stroke="#FFF" strokeWidth="5" fill="#499966"/>
              <path d="M30 42H54M44 32L54 42L44 52" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
