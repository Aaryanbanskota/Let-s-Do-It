
export default function CTAArrow({ size=44 }) {
  const sw=(size/44)*4, r=size/2-sw/2, c=size/2, s=size/44;
  return (
    <div className="cta-arrow-circle" style={{width:size,height:size}}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
        <circle cx={c} cy={c} r={r} stroke="#FFF" strokeWidth={sw} fill="#499966"/>
        <path d={`M${16*s} ${28*s}L${28*s} ${16*s}M${28*s} ${16*s}H${20*s}M${28*s} ${16*s}V${24*s}`}
          stroke="white" strokeWidth={(size/44)*3} strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    </div>
  );
}
