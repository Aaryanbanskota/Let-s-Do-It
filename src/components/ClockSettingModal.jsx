import { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { getTimeInTimezone } from '../utils/helpers';


/* ─── Full world timezone list ─────────────────────────────────────────────── */
const ALL_TIMEZONES = [
  { name: 'Auto (Device Location)', zone: 'auto', flag: '🌐' },
  // Africa
  { name: 'Algeria', zone: 'Africa/Algiers', flag: '🇩🇿' },
  { name: 'Angola', zone: 'Africa/Luanda', flag: '🇦🇴' },
  { name: 'Botswana', zone: 'Africa/Gaborone', flag: '🇧🇼' },
  { name: 'Cameroon', zone: 'Africa/Douala', flag: '🇨🇲' },
  { name: 'Congo', zone: 'Africa/Kinshasa', flag: '🇨🇩' },
  { name: 'Egypt', zone: 'Africa/Cairo', flag: '🇪🇬' },
  { name: 'Ethiopia', zone: 'Africa/Addis_Ababa', flag: '🇪🇹' },
  { name: 'Ghana', zone: 'Africa/Accra', flag: '🇬🇭' },
  { name: 'Kenya', zone: 'Africa/Nairobi', flag: '🇰🇪' },
  { name: 'Morocco', zone: 'Africa/Casablanca', flag: '🇲🇦' },
  { name: 'Nigeria', zone: 'Africa/Lagos', flag: '🇳🇬' },
  { name: 'South Africa', zone: 'Africa/Johannesburg', flag: '🇿🇦' },
  { name: 'Sudan', zone: 'Africa/Khartoum', flag: '🇸🇩' },
  { name: 'Tanzania', zone: 'Africa/Dar_es_Salaam', flag: '🇹🇿' },
  { name: 'Tunisia', zone: 'Africa/Tunis', flag: '🇹🇳' },
  { name: 'Uganda', zone: 'Africa/Kampala', flag: '🇺🇬' },
  // Americas
  { name: 'Argentina', zone: 'America/Argentina/Buenos_Aires', flag: '🇦🇷' },
  { name: 'Bolivia', zone: 'America/La_Paz', flag: '🇧🇴' },
  { name: 'Brazil (São Paulo)', zone: 'America/Sao_Paulo', flag: '🇧🇷' },
  { name: 'Brazil (Manaus)', zone: 'America/Manaus', flag: '🇧🇷' },
  { name: 'Canada (Toronto)', zone: 'America/Toronto', flag: '🇨🇦' },
  { name: 'Canada (Vancouver)', zone: 'America/Vancouver', flag: '🇨🇦' },
  { name: 'Canada (Winnipeg)', zone: 'America/Winnipeg', flag: '🇨🇦' },
  { name: 'Chile', zone: 'America/Santiago', flag: '🇨🇱' },
  { name: 'Colombia', zone: 'America/Bogota', flag: '🇨🇴' },
  { name: 'Costa Rica', zone: 'America/Costa_Rica', flag: '🇨🇷' },
  { name: 'Cuba', zone: 'America/Havana', flag: '🇨🇺' },
  { name: 'Ecuador', zone: 'America/Guayaquil', flag: '🇪🇨' },
  { name: 'El Salvador', zone: 'America/El_Salvador', flag: '🇸🇻' },
  { name: 'Guatemala', zone: 'America/Guatemala', flag: '🇬🇹' },
  { name: 'Honduras', zone: 'America/Tegucigalpa', flag: '🇭🇳' },
  { name: 'Jamaica', zone: 'America/Jamaica', flag: '🇯🇲' },
  { name: 'Mexico (Mexico City)', zone: 'America/Mexico_City', flag: '🇲🇽' },
  { name: 'Mexico (Cancún)', zone: 'America/Cancun', flag: '🇲🇽' },
  { name: 'Nicaragua', zone: 'America/Managua', flag: '🇳🇮' },
  { name: 'Panama', zone: 'America/Panama', flag: '🇵🇦' },
  { name: 'Paraguay', zone: 'America/Asuncion', flag: '🇵🇾' },
  { name: 'Peru', zone: 'America/Lima', flag: '🇵🇪' },
  { name: 'Puerto Rico', zone: 'America/Puerto_Rico', flag: '🇵🇷' },
  { name: 'Trinidad & Tobago', zone: 'America/Port_of_Spain', flag: '🇹🇹' },
  { name: 'Uruguay', zone: 'America/Montevideo', flag: '🇺🇾' },
  { name: 'USA (Eastern)', zone: 'America/New_York', flag: '🇺🇸' },
  { name: 'USA (Central)', zone: 'America/Chicago', flag: '🇺🇸' },
  { name: 'USA (Mountain)', zone: 'America/Denver', flag: '🇺🇸' },
  { name: 'USA (Pacific)', zone: 'America/Los_Angeles', flag: '🇺🇸' },
  { name: 'USA (Alaska)', zone: 'America/Anchorage', flag: '🇺🇸' },
  { name: 'USA (Hawaii)', zone: 'Pacific/Honolulu', flag: '🇺🇸' },
  { name: 'Venezuela', zone: 'America/Caracas', flag: '🇻🇪' },
  // Asia
  { name: 'Afghanistan', zone: 'Asia/Kabul', flag: '🇦🇫' },
  { name: 'Armenia', zone: 'Asia/Yerevan', flag: '🇦🇲' },
  { name: 'Azerbaijan', zone: 'Asia/Baku', flag: '🇦🇿' },
  { name: 'Bahrain', zone: 'Asia/Bahrain', flag: '🇧🇭' },
  { name: 'Bangladesh', zone: 'Asia/Dhaka', flag: '🇧🇩' },
  { name: 'Bhutan', zone: 'Asia/Thimphu', flag: '🇧🇹' },
  { name: 'Cambodia', zone: 'Asia/Phnom_Penh', flag: '🇰🇭' },
  { name: 'China', zone: 'Asia/Shanghai', flag: '🇨🇳' },
  { name: 'Cyprus', zone: 'Asia/Nicosia', flag: '🇨🇾' },
  { name: 'Georgia', zone: 'Asia/Tbilisi', flag: '🇬🇪' },
  { name: 'Hong Kong', zone: 'Asia/Hong_Kong', flag: '🇭🇰' },
  { name: 'India', zone: 'Asia/Kolkata', flag: '🇮🇳' },
  { name: 'Indonesia (Jakarta)', zone: 'Asia/Jakarta', flag: '🇮🇩' },
  { name: 'Indonesia (Bali)', zone: 'Asia/Makassar', flag: '🇮🇩' },
  { name: 'Iran', zone: 'Asia/Tehran', flag: '🇮🇷' },
  { name: 'Iraq', zone: 'Asia/Baghdad', flag: '🇮🇶' },
  { name: 'Israel', zone: 'Asia/Jerusalem', flag: '🇮🇱' },
  { name: 'Japan', zone: 'Asia/Tokyo', flag: '🇯🇵' },
  { name: 'Jordan', zone: 'Asia/Amman', flag: '🇯🇴' },
  { name: 'Kazakhstan', zone: 'Asia/Almaty', flag: '🇰🇿' },
  { name: 'Kuwait', zone: 'Asia/Kuwait', flag: '🇰🇼' },
  { name: 'Kyrgyzstan', zone: 'Asia/Bishkek', flag: '🇰🇬' },
  { name: 'Laos', zone: 'Asia/Vientiane', flag: '🇱🇦' },
  { name: 'Lebanon', zone: 'Asia/Beirut', flag: '🇱🇧' },
  { name: 'Malaysia', zone: 'Asia/Kuala_Lumpur', flag: '🇲🇾' },
  { name: 'Maldives', zone: 'Indian/Maldives', flag: '🇲🇻' },
  { name: 'Mongolia', zone: 'Asia/Ulaanbaatar', flag: '🇲🇳' },
  { name: 'Myanmar', zone: 'Asia/Rangoon', flag: '🇲🇲' },
  { name: 'Nepal', zone: 'Asia/Kathmandu', flag: '🇳🇵' },
  { name: 'North Korea', zone: 'Asia/Pyongyang', flag: '🇰🇵' },
  { name: 'Oman', zone: 'Asia/Muscat', flag: '🇴🇲' },
  { name: 'Pakistan', zone: 'Asia/Karachi', flag: '🇵🇰' },
  { name: 'Palestine', zone: 'Asia/Gaza', flag: '🇵🇸' },
  { name: 'Philippines', zone: 'Asia/Manila', flag: '🇵🇭' },
  { name: 'Qatar', zone: 'Asia/Qatar', flag: '🇶🇦' },
  { name: 'Russia (Moscow)', zone: 'Europe/Moscow', flag: '🇷🇺' },
  { name: 'Russia (Vladivostok)', zone: 'Asia/Vladivostok', flag: '🇷🇺' },
  { name: 'Saudi Arabia', zone: 'Asia/Riyadh', flag: '🇸🇦' },
  { name: 'Singapore', zone: 'Asia/Singapore', flag: '🇸🇬' },
  { name: 'South Korea', zone: 'Asia/Seoul', flag: '🇰🇷' },
  { name: 'Sri Lanka', zone: 'Asia/Colombo', flag: '🇱🇰' },
  { name: 'Syria', zone: 'Asia/Damascus', flag: '🇸🇾' },
  { name: 'Taiwan', zone: 'Asia/Taipei', flag: '🇹🇼' },
  { name: 'Tajikistan', zone: 'Asia/Dushanbe', flag: '🇹🇯' },
  { name: 'Thailand', zone: 'Asia/Bangkok', flag: '🇹🇭' },
  { name: 'Turkmenistan', zone: 'Asia/Ashgabat', flag: '🇹🇲' },
  { name: 'UAE', zone: 'Asia/Dubai', flag: '🇦🇪' },
  { name: 'Uzbekistan', zone: 'Asia/Tashkent', flag: '🇺🇿' },
  { name: 'Vietnam', zone: 'Asia/Ho_Chi_Minh', flag: '🇻🇳' },
  { name: 'Yemen', zone: 'Asia/Aden', flag: '🇾🇪' },
  // Europe
  { name: 'Albania', zone: 'Europe/Tirane', flag: '🇦🇱' },
  { name: 'Austria', zone: 'Europe/Vienna', flag: '🇦🇹' },
  { name: 'Belarus', zone: 'Europe/Minsk', flag: '🇧🇾' },
  { name: 'Belgium', zone: 'Europe/Brussels', flag: '🇧🇪' },
  { name: 'Bosnia', zone: 'Europe/Sarajevo', flag: '🇧🇦' },
  { name: 'Bulgaria', zone: 'Europe/Sofia', flag: '🇧🇬' },
  { name: 'Croatia', zone: 'Europe/Zagreb', flag: '🇭🇷' },
  { name: 'Czech Republic', zone: 'Europe/Prague', flag: '🇨🇿' },
  { name: 'Denmark', zone: 'Europe/Copenhagen', flag: '🇩🇰' },
  { name: 'Estonia', zone: 'Europe/Tallinn', flag: '🇪🇪' },
  { name: 'Finland', zone: 'Europe/Helsinki', flag: '🇫🇮' },
  { name: 'France', zone: 'Europe/Paris', flag: '🇫🇷' },
  { name: 'Germany', zone: 'Europe/Berlin', flag: '🇩🇪' },
  { name: 'Greece', zone: 'Europe/Athens', flag: '🇬🇷' },
  { name: 'Hungary', zone: 'Europe/Budapest', flag: '🇭🇺' },
  { name: 'Iceland', zone: 'Atlantic/Reykjavik', flag: '🇮🇸' },
  { name: 'Ireland', zone: 'Europe/Dublin', flag: '🇮🇪' },
  { name: 'Italy', zone: 'Europe/Rome', flag: '🇮🇹' },
  { name: 'Latvia', zone: 'Europe/Riga', flag: '🇱🇻' },
  { name: 'Lithuania', zone: 'Europe/Vilnius', flag: '🇱🇹' },
  { name: 'Luxembourg', zone: 'Europe/Luxembourg', flag: '🇱🇺' },
  { name: 'Malta', zone: 'Europe/Malta', flag: '🇲🇹' },
  { name: 'Moldova', zone: 'Europe/Chisinau', flag: '🇲🇩' },
  { name: 'Netherlands', zone: 'Europe/Amsterdam', flag: '🇳🇱' },
  { name: 'Norway', zone: 'Europe/Oslo', flag: '🇳🇴' },
  { name: 'Poland', zone: 'Europe/Warsaw', flag: '🇵🇱' },
  { name: 'Portugal', zone: 'Europe/Lisbon', flag: '🇵🇹' },
  { name: 'Romania', zone: 'Europe/Bucharest', flag: '🇷🇴' },
  { name: 'Serbia', zone: 'Europe/Belgrade', flag: '🇷🇸' },
  { name: 'Slovakia', zone: 'Europe/Bratislava', flag: '🇸🇰' },
  { name: 'Slovenia', zone: 'Europe/Ljubljana', flag: '🇸🇮' },
  { name: 'Spain', zone: 'Europe/Madrid', flag: '🇪🇸' },
  { name: 'Sweden', zone: 'Europe/Stockholm', flag: '🇸🇪' },
  { name: 'Switzerland', zone: 'Europe/Zurich', flag: '🇨🇭' },
  { name: 'Turkey', zone: 'Europe/Istanbul', flag: '🇹🇷' },
  { name: 'Ukraine', zone: 'Europe/Kiev', flag: '🇺🇦' },
  { name: 'United Kingdom', zone: 'Europe/London', flag: '🇬🇧' },
  // Oceania
  { name: 'Australia (Sydney)', zone: 'Australia/Sydney', flag: '🇦🇺' },
  { name: 'Australia (Melbourne)', zone: 'Australia/Melbourne', flag: '🇦🇺' },
  { name: 'Australia (Perth)', zone: 'Australia/Perth', flag: '🇦🇺' },
  { name: 'Australia (Brisbane)', zone: 'Australia/Brisbane', flag: '🇦🇺' },
  { name: 'Fiji', zone: 'Pacific/Fiji', flag: '🇫🇯' },
  { name: 'New Zealand', zone: 'Pacific/Auckland', flag: '🇳🇿' },
  { name: 'Papua New Guinea', zone: 'Pacific/Port_Moresby', flag: '🇵🇬' },
  { name: 'Samoa', zone: 'Pacific/Apia', flag: '🇼🇸' },
];

/* ─── Clock style definitions ──────────────────────────────────────────────── */
const CLOCK_STYLES = [
  { id: 'classic',    label: 'Classic Analog',   faceColor: '#ffffff', rimColor: '#1a1a1a', rimWidth: 8,  numberColor: '#111', handHour: '#111', handMin: '#333', handSec: '#555', hasTicks: true,  hasNumbers: true  },
  { id: 'dark',       label: 'Dark Minimal',      faceColor: '#1e1e1e', rimColor: '#0a0a0a', rimWidth: 8,  numberColor: '#ccc', handHour: '#fff', handMin: '#aaa', handSec: '#499966', hasTicks: true,  hasNumbers: true  },
  { id: 'minimal',    label: 'Pure Minimal',      faceColor: '#f5f5f0', rimColor: '#e0ddd5', rimWidth: 4,  numberColor: '#333', handHour: '#222', handMin: '#444', handSec: '#e07b54', hasTicks: false, hasNumbers: false },
  { id: 'neon',       label: 'Neon Night',        faceColor: '#0d0d1a', rimColor: '#7b2fff', rimWidth: 6,  numberColor: '#b39dff', handHour: '#a78bfa', handMin: '#c4b5fd', handSec: '#ff6fff', hasTicks: true,  hasNumbers: true  },
  { id: 'gold',       label: 'Golden Hour',       faceColor: '#fdf6e3', rimColor: '#b8860b', rimWidth: 8,  numberColor: '#8b6914', handHour: '#8b6914', handMin: '#b8860b', handSec: '#e07b54', hasTicks: true,  hasNumbers: true  },
  { id: 'steel',      label: 'Steel Blue',        faceColor: '#dce8f5', rimColor: '#2a5080', rimWidth: 6,  numberColor: '#1a3a5c', handHour: '#1a3a5c', handMin: '#2a5080', handSec: '#e63946', hasTicks: true,  hasNumbers: true  },
];

/* ─── Mini clock canvas for style preview ──────────────────────────────────── */
function MiniClock({ style, timezone, size = 90 }) {
  const canvasRef = useRef(null);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); let animId;
    const draw = () => {
      const now = getTimeInTimezone(timezone);
      const w = size, h = size, cx = w / 2, cy = h / 2, r = cx - 4;
      ctx.clearRect(0, 0, w, h);
      // Rim
      ctx.beginPath(); ctx.arc(cx, cy, r + style.rimWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = style.rimColor; ctx.fill();
      // Face
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = style.faceColor; ctx.fill();
      // Ticks & numbers
      for (let i = 0; i < 60; i++) {
        const a = (i * Math.PI * 2) / 60 - Math.PI / 2;
        const isH = i % 5 === 0;
        if (style.hasTicks) {
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(a) * r * (isH ? 0.82 : 0.91), cy + Math.sin(a) * r * (isH ? 0.82 : 0.91));
          ctx.lineTo(cx + Math.cos(a) * r * 0.97, cy + Math.sin(a) * r * 0.97);
          ctx.strokeStyle = isH ? style.numberColor : style.numberColor + '55';
          ctx.lineWidth = isH ? 1.5 : 0.8; ctx.stroke();
        }
        if (style.hasNumbers && isH) {
          const n = i / 5 === 0 ? 12 : i / 5;
          ctx.fillStyle = style.numberColor;
          ctx.font = `bold ${size * 0.09}px "K2D", sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText(n, cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7);
        }
      }
      // Hands
      const ms = now.getMilliseconds(), sec = now.getSeconds() + ms / 1000;
      const min = now.getMinutes() + sec / 60, hr = (now.getHours() % 12) + min / 60;
      [[hr / 12, r * 0.5, 2.5, style.handHour], [min / 60, r * 0.72, 1.8, style.handMin]].forEach(([p, l, lw, c]) => {
        const a = p * Math.PI * 2 - Math.PI / 2;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * l, cy + Math.sin(a) * l);
        ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.stroke();
      });
      const sa = (sec / 60) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx - Math.cos(sa) * r * 0.15, cy - Math.sin(sa) * r * 0.15);
      ctx.lineTo(cx + Math.cos(sa) * r * 0.8, cy + Math.sin(sa) * r * 0.8);
      ctx.strokeStyle = style.handSec; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2);
      ctx.fillStyle = style.handSec; ctx.fill();
      animId = requestAnimationFrame(draw);
    };
    draw(); return () => cancelAnimationFrame(animId);
  }, [style, timezone, size]);
  return <canvas ref={canvasRef} width={size} height={size} style={{ display: 'block', borderRadius: '50%' }} />;
}

/* ─── Main Modal ────────────────────────────────────────────────────────────── */
export default function ClockSettingModal({ open, onClose, timezone, setTimezone, clockStyle, setClockStyle }) {
  const [search, setSearch] = useState('');
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');

  const filtered = ALL_TIMEZONES.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.zone.toLowerCase().includes(search.toLowerCase())
  );

  const handleAutoDetect = useCallback(() => {
    setLocating(true); setLocError('');
    if (!navigator.geolocation) {
      setLocError('Geolocation not supported.'); setLocating(false); return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        // Use Intl to get local timezone — most accurate method
        const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setTimezone(detected || 'auto');
        setLocating(false);
      },
      () => {
        // Fallback: use Intl without geolocation
        const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
        setTimezone(detected || 'auto');
        setLocating(false);
      }
    );
  }, [setTimezone]);

  if (!open) return null;

  return createPortal(
    <div className="cs-overlay" onClick={onClose}>
      <div className="cs-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="cs-header">
          <div className="cs-header-left">
            <div className="cs-header-icon">
              <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                <circle cx="14" cy="14" r="12" stroke="#fff" strokeWidth="2" fill="none"/>
                <line x1="14" y1="5" x2="14" y2="14" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
                <line x1="14" y1="14" x2="19" y2="17" stroke="#499966" strokeWidth="2" strokeLinecap="round"/>
                <circle cx="14" cy="14" r="1.5" fill="#fff"/>
              </svg>
            </div>
            <h2 className="cs-title">Clock Setting</h2>
          </div>
          <button className="cs-close" onClick={onClose}>✕</button>
        </div>

        <div className="cs-body">
          {/* ── Left: Country / Timezone ────────────────────────────────── */}
          <div className="cs-left">
            <div className="cs-section-label">Country &amp; Timezone</div>

            {/* Auto-detect button */}
            <button className="cs-detect-btn" onClick={handleAutoDetect} disabled={locating}>
              {locating ? (
                <span className="cs-detect-spinner" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>
                  <path d="M4.93 4.93l2.12 2.12M16.95 16.95l2.12 2.12M4.93 19.07l2.12-2.12M16.95 7.05l2.12-2.12"/>
                </svg>
              )}
              {locating ? 'Detecting…' : 'Auto-detect My Location'}
            </button>
            {locError && <p className="cs-loc-error">{locError}</p>}

            {/* Current selection display */}
            {timezone !== 'auto' && (
              <div className="cs-current-tz">
                <span className="cs-current-dot" />
                <span>{ALL_TIMEZONES.find(t => t.zone === timezone)?.name || timezone}</span>
              </div>
            )}

            {/* Search */}
            <div className="cs-search-wrap">
              <svg className="cs-search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              <input
                className="cs-search"
                placeholder="Search country…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            {/* Country list */}
            <div className="cs-country-list">
              {filtered.map(t => (
                <button
                  key={t.zone}
                  className={`cs-country-item${timezone === t.zone ? ' active' : ''}`}
                  onClick={() => setTimezone(t.zone)}
                >
                  <span className="cs-flag">{t.flag}</span>
                  <span className="cs-country-name">{t.name}</span>
                  {timezone === t.zone && <span className="cs-check">✓</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Divider */}
          <div className="cs-divider" />

          {/* ── Right: Clock Style ──────────────────────────────────────── */}
          <div className="cs-right">
            <div className="cs-section-label">Clock Style</div>
            <div className="cs-clock-grid">
              {CLOCK_STYLES.map(s => (
                <button
                  key={s.id}
                  className={`cs-clock-card${clockStyle === s.id ? ' active' : ''}`}
                  onClick={() => setClockStyle(s.id)}
                >
                  <MiniClock style={s} timezone={timezone} size={72} />
                  <div className="cs-clock-radio">
                    <span className={`cs-radio-dot${clockStyle === s.id ? ' active' : ''}`} />
                    <span className="cs-clock-label">{s.label}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="cs-footer">
          <button className="cs-save" onClick={onClose}>Save &amp; Close</button>
        </div>
      </div>
    </div>,
    document.body
  );
}

export { CLOCK_STYLES };
