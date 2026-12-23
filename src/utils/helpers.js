export const lsGet = (k, def) => {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
};
export const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
export const todayStr = () => new Date().toISOString().split('T')[0];
export const yesterdayStr = () => { const d = new Date(); d.setDate(d.getDate()-1); return d.toISOString().split('T')[0]; };
export const fmtMs = (ms) => {
  const s = Math.floor(ms/1000);
  return `${String(Math.floor(s/3600)).padStart(2,'0')}:${String(Math.floor((s%3600)/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;
};
export const fmtMsShort = (ms) => {
  const s = Math.floor(ms/1000), h = Math.floor(s/3600), m = Math.floor((s%3600)/60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export const countries = [
  { name: 'Local / Auto', zone: 'auto' },
  { name: 'United States (EST)', zone: 'America/New_York' },
  { name: 'United States (PST)', zone: 'America/Los_Angeles' },
  { name: 'United Kingdom', zone: 'Europe/London' },
  { name: 'Germany', zone: 'Europe/Berlin' },
  { name: 'India', zone: 'Asia/Kolkata' },
  { name: 'Nepal', zone: 'Asia/Kathmandu' },
  { name: 'Japan', zone: 'Asia/Tokyo' },
  { name: 'Australia (Sydney)', zone: 'Australia/Sydney' },
  { name: 'Brazil (São Paulo)', zone: 'America/Sao_Paulo' },
  { name: 'Canada (Toronto)', zone: 'America/Toronto' },
  { name: 'Singapore', zone: 'Asia/Singapore' },
  { name: 'South Africa', zone: 'Africa/Johannesburg' },
];

const tzOffsets = {};

export function getTimeInTimezone(timezone) {
  if (!timezone || timezone === 'auto') return new Date();
  
  let offset = tzOffsets[timezone];
  if (offset === undefined) {
    try {
      const now = new Date();
      const targetStr = now.toLocaleString('en-US', { timeZone: timezone });
      const localStr = now.toLocaleString('en-US');
      offset = new Date(targetStr).getTime() - new Date(localStr).getTime();
      tzOffsets[timezone] = offset;
    } catch {
      offset = 0;
    }
  }
  
  return new Date(Date.now() + offset);
}
