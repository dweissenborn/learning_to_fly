// The words and positions come from the lesson, including older saved
// questions. Draw the object where an emoji loses a key distinction.
function Bottle({ x, full }: { x: number; full: boolean }) {
  return <g transform={`translate(${x},0)`}>
    <path fill="#e7f9ff" d="M-7 11h14v5l6 8v29q0 6-6 6H-7q-6 0-6-6V24l6-8Z" />
    {full && <path fill="#139dda" stroke="none" d="M-11.7 25q5-6 12-2t11.4 1v29q0 4.7-5 4.7H-7q-4.7 0-4.7-5Z" />}
    <path d="M-7 29v20" stroke={full ? '#c5faff' : '#a8cadb'} strokeWidth="3" />
    <rect x="-9" y="5" width="18" height="8" rx="2" fill="#ffad31" />
    <path d="M4 34h8M4 41h8M4 48h8" />
  </g>;
}

function Robot({ action }: { action: 'draw' | 'dance' | 'kick' }) {
  const dance = action === 'dance';
  return <>
    <g transform={dance ? 'translate(5 2) rotate(-14 30 30)' : 'translate(-3 0)'}>
      <path strokeWidth="6" d={dance ? 'M22 34 9 27 6 16M43 34l10 5 9-6M26 43l-9 10M36 43l5 13' :
        'M21 34 9 41M42 35l14 3M25 42l-3 13M38 42l9 10'} />
      <path d="M31 14V6" />
      <circle cx="31" cy="6" r="3" fill="#ff774a" />
      <rect x="18" y="28" width="26" height="18" rx="6" fill="#ffac36" />
      <rect x="11" y="11" width="40" height="21" rx="8" fill="#3bcdbc" />
      <rect x="16" y="15" width="30" height="13" rx="6" fill="#203c54" />
      <path d="M24 20v4m14-4v4" stroke="#b1ffff" strokeWidth="4" />
      <circle cx="31" cy="39" r="3" fill="#fff7d6" />
    </g>
    {dance && <path fill="#ff8662" d="M58 11 74 6v15a5 4 0 1 1-4-4V12l-8 3v10a5 4 0 1 1-4-4Z" />}
    {action === 'draw' && <g transform="rotate(31 60 34)">
      <path d="M54 12h12v35l-6 11-6-11Z" fill="#ffc92d" />
      <path d="M54 12v7h12v-7Z" fill="#ff7255" />
      <path d="M54 47h12l-6 11Z" fill="#fff3d9" />
    </g>}
    {action === 'kick' && <g fill="#1e3346">
      <circle cx="62" cy="44" r="14" fill="white" />
      <path d="m62 38 6 4-2 7h-8l-2-7ZM62 38v-7m-6 11-7-3m19 3 7-3m-9 10 5 6m-13-6-4 6" />
    </g>}
  </>;
}

function drawing(label: string) {
  switch (label) {
    case 'Cleaning the Flute':
      return <g transform="rotate(-34 40 32)">
        <rect x="1" y="25" width="78" height="13" rx="4" fill="#9ecce2" />
        <path stroke="white" d="M6 29h68" />
        <ellipse cx="13" cy="31" rx="6" ry="4" fill="#183850" />
        <path d="M25 25v13m42-13v13" />
        {[33,45,57].map(x => <circle key={x} cx={x} cy="37" r="5" fill="#e5fbff" />)}
      </g>;
    case 'Flute case':
      return <g transform="rotate(-8 40 34)">
        <rect x="5" y="8" width="70" height="30" rx="7" fill="#467792" />
        <rect x="10" y="13" width="60" height="18" rx="4" fill="#1f445e" />
        <path d="M6 34h68l4 14q0 7-6 7H8q-6 0-6-7Z" fill="#4286a3" />
        <path d="M6 34h68l4 12H2Z" fill="#842b51" />
        <path d="M12 39h25m5 0h12m5 0h9" stroke="#fff" strokeWidth="4" />
        <path d="M29 55v4h22v-4" />
        <path d="M13 46v6h8v-6Zm46 0v6h8v-6Z" fill="#ffcc48" />
      </g>;
    case 'Cleaning rod and cloth':
      return <>
        <path fill="#39bfb6" d="m6 28 38-14 21 28-35 17L5 43Z" />
        <path fill="#8be7c8" d="m6 28 38-14 24 21-36 16Z" />
        <path stroke="#fff7cb" strokeWidth="4" d="m22 40 36-14" />
        <path fill="#f6bd63" d="M10 53 66 6q6-5 10 1t-4 10L15 59Q7 62 10 53Z" />
        <path d="m65 14 6-5" />
      </>;
    case 'Music stand':
      return <>
        <path d="M40 30v28m-21 0 21-12 21 12" strokeWidth="5" />
        <path fill="#345066" d="M10 9h60l4 27H6Z" />
        <path fill="#fffcdf" d="M15 5q9-4 25 1 16-5 25-1l3 28H12ZM40 6v27" />
        <path d="M21 12h12m-12 7h10m-12 7h14" stroke="#6a8194" />
        <path fill="#233850" d="m53 12 7-1v4l-4 1v7a4 3 0 1 1-3-3Z" />
      </>;
    case 'Water bottle': return <Bottle x={40} full />;
    case 'Two full water bottles': case 'Two empty water bottles':
      return <>{[24,56].map(x => <Bottle key={x} x={x} full={label === 'Two full water bottles'} />)}</>;
    case 'One small juice box':
      return <>
        <path d="M21 20 35 14h25v38l-13 7H21Z" fill="#fba13d" />
        <path d="M21 20h26v39H21ZM47 20l13-6" fill="#ffd853" />
        <path d="M38 16V5H23" strokeWidth="4" />
        <circle cx="34" cy="42" r="9" fill="#ff8746" />
        <path d="M34 33q0-9 9-7-1 7-9 7" fill="#7cd267" />
      </>;
    case 'A dark wool sweater':
      return <>
        <path d="M28 6 14 12 3 42l12 5 5-13v24h40V34l5 13 12-5-11-30L52 6Q40 20 28 6Z" fill="#314770" />
        <path d="M19 21h42M20 46h40M28 6q12 23 24 0" stroke="#8dadd1" />
        <path d="m22 31 6 6 6-6 6 6 6-6 6 6 6-6" stroke="#d9eeff" strokeWidth="4" />
      </>;
    case 'A small bucket': case 'A large bucket':
      return <g transform={label === 'A small bucket' ? 'translate(17 24) scale(.58)' : undefined}>
        <path d="M16 22Q40-14 64 22" fill="none" strokeWidth="5" />
        <path fill="#ff8643" d="M10 19h60l-9 39H19Z" />
        <path stroke="#ffce5e" strokeWidth="6" d="m22 28 5 22" />
        <rect fill="#ffce5e" x="6" y="16" width="68" height="9" rx="4" />
      </g>;
    case 'A geode':
      return <>
        <path d="M6 38 20 11l27-6 22 10 6 24-16 19-29 3Z" fill="#728494" />
        <path d="M15 37 26 16l21-5 17 9 4 18-14 15-22 1Z" fill="#cfb4ff" />
        <path d="M31 43 20 32l16 2 5-18 6 15 14-6-7 19-13 5Z" fill="#9653e1" />
      </>;
    case 'Dancing robot': return <Robot action="dance" />;
    case 'Drawing robot': return <Robot action="draw" />;
    case 'Soccer robot': return <Robot action="kick" />;
  }
}

export function LessonPicture({ label, emoji }: { label: string; emoji: string }) {
  const art = drawing(label);
  return art ? <svg style={{ display: 'block' }} width="1.25em" height="1em" viewBox="0 0 80 64" fill="none" aria-hidden
    stroke="#193951" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">{art}</svg> : emoji;
}
