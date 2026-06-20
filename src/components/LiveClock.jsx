import { useRef, useEffect } from 'react';
import { getTimeInTimezone } from '../utils/helpers';
import { CLOCK_STYLES } from './ClockSettingModal';

export default function LiveClock({ size = 'nav', timezone = 'auto', clockStyle = 'classic', onClick }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); let animId;
    const w = canvas.width, h = canvas.height, cx = w / 2, cy = h / 2;
    const r = cx - (size === 'hero' ? 8 : 2);

    const getStyle = () => {
      if (size !== 'hero') return null;
      return CLOCK_STYLES.find(s => s.id === clockStyle) || CLOCK_STYLES[0];
    };

    // Pre-render the static background (face, ticks, numbers)
    const offscreen = document.createElement('canvas');
    offscreen.width = w; offscreen.height = h;
    const octx = offscreen.getContext('2d');
    const s = getStyle();

    if (size === 'hero' && s) {
      octx.beginPath(); octx.arc(cx, cy, r + s.rimWidth, 0, Math.PI * 2);
      octx.fillStyle = s.rimColor; octx.fill();
      octx.beginPath(); octx.arc(cx, cy, r, 0, Math.PI * 2);
      octx.fillStyle = s.faceColor; octx.fill();
      octx.font = `bold 24px "K2D",sans-serif`;
      octx.textAlign = 'center'; octx.textBaseline = 'middle';
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI * 2) / 60 - Math.PI / 2;
        const isH = i % 5 === 0;
        if (s.hasTicks) {
          octx.beginPath();
          octx.moveTo(cx + Math.cos(a) * (isH ? r * 0.88 : r * 0.93), cy + Math.sin(a) * (isH ? r * 0.88 : r * 0.93));
          octx.lineTo(cx + Math.cos(a) * r * 0.98, cy + Math.sin(a) * r * 0.98);
          octx.strokeStyle = isH ? s.numberColor : s.numberColor + '55';
          octx.lineWidth = isH ? 2.5 : 1; octx.stroke();
        }
        if (s.hasNumbers && isH) {
          const n = i / 5 === 0 ? 12 : i / 5;
          octx.fillStyle = s.numberColor;
          octx.fillText(n, cx + Math.cos(a) * r * 0.74, cy + Math.sin(a) * r * 0.74);
        }
      }
    } else {
      octx.beginPath(); octx.arc(cx, cy, r, 0, Math.PI * 2);
      octx.fillStyle = '#fff'; octx.fill();
      octx.strokeStyle = '#d0d4dd'; octx.lineWidth = 1; octx.stroke();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI * 2) / 12 - Math.PI / 2;
        octx.beginPath();
        octx.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
        octx.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95);
        octx.strokeStyle = '#555'; octx.lineWidth = 1; octx.stroke();
      }
    }

    const draw = () => {
      const now = getTimeInTimezone(timezone);
      
      // Draw static background
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(offscreen, 0, 0);

      // Clock hands
      const ms = now.getMilliseconds(), sec = now.getSeconds() + ms / 1000;
      const min = now.getMinutes() + sec / 60, hr = (now.getHours() % 12) + min / 60;
      const handHour = size === 'hero' && s ? s.handHour : '#111';
      const handMin  = size === 'hero' && s ? s.handMin  : '#333';
      const handSec  = size === 'hero' && s ? s.handSec  : '#555';

      [[hr / 12, r * 0.5,  size === 'hero' ? 6   : 2.5, handHour],
       [min / 60, r * 0.72, size === 'hero' ? 4   : 1.8, handMin ]].forEach(([p, l, lw, c]) => {
        const a = p * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
      });

      // Second hand
      const sa = (sec / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(sa) * r * 0.15, cy - Math.sin(sa) * r * 0.15);
      ctx.lineTo(cx + Math.cos(sa) * r * 0.82, cy + Math.sin(sa) * r * 0.82);
      ctx.strokeStyle = handSec; ctx.lineWidth = size === 'hero' ? 1.5 : 1; ctx.stroke();

      // Center dot
      ctx.beginPath(); ctx.arc(cx, cy, size === 'hero' ? 6 : 3, 0, Math.PI * 2);
      ctx.fillStyle = size === 'hero' && s ? s.handSec : '#000'; ctx.fill();

      animId = requestAnimationFrame(draw);
    };

    draw(); return () => cancelAnimationFrame(animId);
  }, [size, timezone, clockStyle]);

  const dim = size === 'hero' ? 640 : 40;
  return (
    <canvas
      ref={canvasRef}
      width={dim}
      height={dim}
      onClick={onClick}
      style={{ display: 'block', cursor: onClick ? 'pointer' : 'default' }}
      className={`clock-canvas clock-${size}`}
    />
  );
}
