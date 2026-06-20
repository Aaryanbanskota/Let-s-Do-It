
export default function StreakArc({ streak }) {
  const pct = Math.min(Math.max(streak, 0) / 30, 1);
  
  // Custom SVG properties for a beautiful gauge layout
  const size = 300;
  const strokeWidth = 14;
  const radius = (size - strokeWidth) / 2 - 10;
  const circumference = 2 * Math.PI * radius;
  // Arc represents 270 degrees (from 135 deg to 405 deg)
  const arcLength = circumference * 0.75;
  const dashOffset = arcLength - pct * arcLength;

  // When streak is 0: hide the flame, center the badge
  const hasStreak = streak > 0;

  return (
    <div className="streak-visual-container">
      {/* Flame only shows when streak > 0 */}
      {hasStreak && (
        <div className="streak-flame-wrapper">
          <img src="/flame.gif" alt="streak flame" className="streak-flame-img-large" />
        </div>
      )}
      
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="streak-gauge-svg">
        <defs>
          <linearGradient id="gaugeGrad" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FF4500" />
            <stop offset="50%" stopColor="#FF8C00" />
            <stop offset="100%" stopColor="#FFD700" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        
        {/* Background track (270 degree arc) */}
        <circle 
          cx={size / 2} 
          cy={size / 2} 
          r={radius} 
          fill="none" 
          stroke="rgba(255, 255, 255, 0.08)" 
          strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeLinecap="round"
          transform={`rotate(135 ${size/2} ${size/2})`}
        />
        
        {/* Progress arc */}
        {hasStreak && (
          <circle 
            cx={size / 2} 
            cy={size / 2} 
            r={radius} 
            fill="none" 
            stroke="url(#gaugeGrad)" 
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={dashOffset}
            strokeLinecap="round"
            filter="url(#glow)"
            transform={`rotate(135 ${size/2} ${size/2})`}
            className="streak-gauge-progress"
          />
        )}
      </svg>
      
      {/* Badge: centered when no streak, bottom when has streak */}
      <div className={`streak-badge-overlay ${!hasStreak ? 'streak-badge-overlay--centered' : ''}`}>
        <span className="streak-count-number">{streak}</span>
        <span className="streak-count-label">DAYS</span>
      </div>
    </div>
  );
}
