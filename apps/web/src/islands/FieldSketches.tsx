import './field.css';

const ink = '#203b55', gold = '#ffbf40', red = '#f36246', blue = '#229ddf', green = '#63b85c';
const sides = [-1, 1];
const pop = (i: number) => ({ className: 'sketch-pop', style: { animationDelay: i * 130 + 'ms' } });

function Gumnut() {
  return <>
    {sides.map(s => <g key={s} transform={`translate(${40*s} -17)`}>
      <circle r="24" fill="#8ca1ae" /><circle r="16" fill="#ffd3bf" stroke="#fff3dc" strokeWidth="5" />
    </g>)}
    <path fill="#b7c6cc" d="M-46 11Q-49-34-13-35L-17-42L-2-37L4-45L8-37Q45-36 46 9C48 48-46 47-46 11Z" />
    <ellipse cy="21" rx="28" ry="13" fill="#fff3df" stroke="none" />
    {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
      <path d="M16 1q7 8 14 0" /><ellipse cx="29" cy="13" rx="8" ry="4" fill="#ee907a" stroke="none" />
      <ellipse cx="32" cy="32" rx="13" ry="10" fill="#a3b2be" /><path d="M31 36v5m6-6v4" strokeWidth="2" />
    </g>)}
    <path d="M-7 24q7 6 14 0" /><ellipse cy="7" rx="10" ry="14" fill={ink} /><path d="M-5 4l2-4" stroke="white" />
  </>;
}

function Bird({ sleeping = false }: { sleeping?: boolean }) {
  return <>
    <path d="M-21 6l-34-17 5 15-8 6 36 9" fill="#1c6bba" />
    <path d="M-33 2C-5 8-14-31 16-30Q42-29 40-4C45 32-11 45-33 2Z" fill={blue} />
    <path d="M3 27Q7 1 39-7Q44 18 13 27" stroke="none" fill="#d8f9fc" />
    <path d="M39-9l16 6-16 6Z" fill={gold} />
    <path d={sleeping ? 'M17-9q6 8 12 0' : 'M23-11v2'} strokeWidth={sleeping ? 3 : 7} />
    <path className="blue-wing" d={sleeping ? 'M6 4Q-6 26-32 10Q-18-6 6 4Z' : 'M4 5Q-8-24-38-26L-31-15L-42-17Q-32 14 4 5Z'} fill="#77d7f8" />
    <path d="M9-21l6-3" stroke="white" />
  </>;
}

function GumBranch() {
  return <>
    <path d="M32 177Q155 159 357 117L360 135Q229 157 186 185L160 178L37 198Z" fill="#b76f40" />
    <path d="M46 184l84-13m53-9 118-23" stroke="#ffc778" />
    {sides.map(s => <g key={s} transform={`translate(${s === 1 ? 52 : 342} ${s === 1 ? 179 : 129}) scale(${s} 1)`}>
      <path d="M0 0Q-40-24-27-62Q9-46 0 0Z" fill="#43ab85" />
      <path d="M0 0Q-5-44 31-65Q37-28 0 0Z" fill="#88c84f" />
      <path d="M-18-42L0 0 22-44" strokeWidth="2" />
    </g>)}
  </>;
}

function Photos({ reverse }: { reverse: boolean }) {
  return <>
    <g transform="translate(7 -15) scale(.96 .85)"><GumBranch /></g>
    <g transform={reverse ? 'translate(267 74)' : 'translate(122 99)'}><Gumnut /></g>
    <g transform={reverse ? 'translate(112 99)' : 'translate(274 61)'}>
      <g className={reverse ? 'photo-bird returning' : 'photo-bird'}><g transform="rotate(-10)"><Bird /></g></g>
    </g>
    <path className="photo-arrow" d={reverse ? 'M191 39Q156 18 121 57m2-17-2 17 18-2' : 'M128 48Q166 14 207 42m-6-15 6 15-16 2'} stroke="#d57732" strokeWidth="5" />
    {Array.from({ length: 7 }, (_, i) => {
      const frame = reverse ? 6-i : i;
      return <g key={i} transform={`translate(${47+i*49+(i < 4 ? 0 : 10)} 192) rotate(${i%2 ? 4 : -4})`}>
        <g className="gum-photo" style={{ animationDelay: 500 + frame * 550 + 'ms' }} strokeWidth="2">
          <rect x="-22" y="-24" width="44" height="50" rx="3" fill="#fffefa" />
          <rect x="-17" y="-19" width="34" height="34" rx="1" fill="#bce9d4" stroke="none" />
          <path d="M-16 11L16 4" stroke="#9c6946" strokeWidth="4" />
          <g transform={`translate(${i-3} ${4-i*2.6}) scale(.22)`} strokeWidth="6"><Bird /></g>
        </g>
      </g>;
    })}
  </>;
}

function Nest({ watch }: { watch: boolean }) {
  const blade = <path d="M-6 3Q-11-18 2-39Q11-12 5 3Z" stroke="#225e43" />;
  return <>
    {watch && <><GumBranch /><g transform="translate(122 126) rotate(-9)"><Gumnut /></g></>}
    <g transform={watch ? 'translate(256 105) scale(.8)' : 'translate(167 123) scale(1.12)'}>
      <ellipse cy="-7" rx="99" ry="29" fill="#88482c" />
      {watch ? <g transform="translate(-8 -37) scale(1.45)"><g className="nest-bird"><Bird sleeping /></g></g> :
        <path className="nest-tail" d="M-7-4Q-6-56 73-82L63-54L95-61Q73-17 12-3Z" fill={blue} />}
      {watch && [-67,0,77].map((x,i) => <g key={x} transform={`translate(${x} ${x ? 5 : 10}) scale(.84 1)`}>
        <g className="loose-grass" fill="#d2ed72" opacity="0" style={{ animationDelay: 1140 + i * 180 + 'ms' }}>{blade}</g>
      </g>)}
      {[-75,-45,-15,15,45,75].map((x,i) => <g key={x} transform={`translate(${x} ${17-Math.abs(x)*.26}) rotate(${x/4})`}>
        <g className={watch ? 'tucked-grass' : 'pencil-line'} fill="#92d443" style={{ animationDelay: (watch ? 3210 + i * 145 : 550 + i * 430) + 'ms' }}>
          <g className={watch && i === 5 ? 'last-blade' : undefined}>{blade}</g>
        </g>
      </g>)}
      <path d="M-102-11Q0 33 102-11Q78 66 0 66Q-79 66-102-11Z" fill="#ce7832" />
      <path d="M-93 7Q-23 38 76 23M-60 39Q4 38 81 15M-38 47l72 9" stroke="#87472d" strokeWidth="6" />
      <path d="M-82 13Q-21 36 60 23M-41 36Q12 55 55 44" stroke="#ffc365" strokeWidth="6" />
    </g>
    {!watch && <g className="nest-pencil" transform="translate(226 219) rotate(-33)"><g transform="translate(86)">
      <path d="M-86 0l27-11H73v22H-59Z" fill="#ffe0a1" />
      <path d="M-59-11H48v22H-59l6-7-6-5 6-4Z" fill={gold} />
      <path d="M-86 0l11-5v10Z" fill={ink} /><rect x="48" y="-11" width="25" height="22" rx="4" fill="#ff8577" />
      <path d="M-48 2H37" stroke="#ee7e30" strokeWidth="5" />
    </g></g>}
  </>;
}

function Meadow() {
  return <>
    <path d="M23 194Q69 148 187 172Q339 140 377 186Q345 219 132 213Q58 213 23 194Z" stroke="none" fill="#afda69" />
    {[42,115,198,276,347].map((x,i) => <path key={x} d={`M${x} ${184+i%2*13}l5 7 9-11`} stroke="#459664" strokeWidth="4" />)}
  </>;
}

function Flick({ up = false }: { up?: boolean }) {
  return <>
    <path d="M-35-2Q-58-30-48-72Q-22-61-9-34L9-34Q21-61 48-72Q56-39 40-5L54 10Q34 36 3 39Q-26 39-55 13Z" fill="#f67932" />
    <path d={up ? 'M-47 11Q-22 2 3-10Q25 2 47 12Q3 58-47 11' : 'M-47 11Q-19 7 4 29Q30 2 47 12Q3 58-47 11'} fill="#fff5db" stroke="none" />
    {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
      <path d="M21-31L41-56L36-23Z" fill="#a44748" stroke="none" />
      <ellipse cx="21" cy="-3" rx="5" ry="7" fill={ink} /><circle cx="22" cy="-5" r="2" stroke="none" fill="white" />
      <path d="M27 8l7-2" stroke="#ed5645" strokeWidth="5" />
    </g>)}
    <g transform={up ? 'translate(0 -20)' : undefined}>
      <path d="M-7 11Q0 6 8 11Q1 22-7 11" fill={ink} /><path d="M1 15q0 10 10 5" />
    </g>
  </>;
}

function Kite({ low }: { low: boolean }) {
  const bows = low ? [[276,175,-20],[230,181,7],[188,165,20],[145,157,0],[103,167,-24],[60,174,9]]
    : [[288,131,-44],[255,140,9],[226,125,32],[197,110,17],[168,112,-24],[145,136,-47]];
  return <>
    <Meadow />
    <g transform={low ? 'translate(97 105) rotate(22) scale(.93)' : 'translate(83 133) rotate(20) scale(.84)'}><Flick up={!low} /></g>
    <path d={low ? 'M304 151Q273 201 199 170T97 170Q71 181 38 170' : 'M307 106Q276 163 226 125T133 156'} strokeWidth="4" />
    {bows.map(([x,y,a],i) => <g key={x} transform={`translate(${x} ${y}) rotate(${a}) scale(${low ? 1.1 : .86})`}>
      <g {...pop(i)} strokeWidth="2.6">
        <path d="M0 0L-12-9Q-18 0-12 9L12-9Q18 0 12 9Z" fill={i%2 ? blue : red} />
        <circle r="4" fill={gold} />
      </g>
    </g>)}
    <g transform={low ? 'translate(313 98) rotate(9) scale(1.2)' : 'translate(294 59) rotate(-16)'}>
      <path d="M0-36L47-3L0 52L-47-3Z" fill={gold} />
      <path d="M0-36L47-3H0V52L-47-3H0Z" fill={red} />
      <path d="M-29-9L-12-22" stroke="#fff5b6" strokeWidth="5" />
    </g>
    <path d={low ? 'M205 54q20 12 47 12m-34-27 28 10' : 'M174 73q29 0 54-23m-25 30 30-16'} stroke="#63afd1" strokeWidth="5" />
  </>;
}

function Shadows({ wings }: { wings: boolean }) {
  return <>
    <Meadow />
    <path d="M322 174V63l20-19 20 19v111Z" fill="#b97246" />
    <path d="M329 133V69l13-13" stroke="#efb75b" strokeWidth="6" />
    {[75,98,121,144].map((y,i) => <circle {...pop(i)} key={y} cx="343" cy={y} r="7" fill={gold} />)}
    {wings && <path d="M105 71Q178 44 247 81T314 130L310 155Q259 179 159 132Z" stroke="none" fill="#c1df76" />}
    <g transform={wings ? 'translate(78 159) rotate(-5) scale(.92)' : 'translate(72 137) rotate(13) scale(.84)'}><Flick /></g>
    {wings ? <>
      <path d="M232 77l34-21 40 23-35 45Z" fill="#465272" />
      <path d="M174 132Q148 134 129 107Q122 96 140 103L150 109Q125 78 144 88L159 100Q137 59 157 78L181 106Q186 88 201 98L218 104L200 110Q211 116 232 108Q245 112 224 122Q244 130 217 132Q222 142 193 133L165 149L162 141L149 142Z" fill="#465272" />
      <path d="M156 145l-9 10m21-7-4 11" stroke="#529c68" strokeWidth="4" />
    </> : <g transform="translate(11 6) scale(.92) rotate(-9 219 124)">
      <ellipse cx="217" cy="156" rx="114" ry="35" fill="#e89d38" />
      <path d="M136 147Q141 51 167 50Q209 39 258 51Q280 52 296 147Q218 185 136 147Z" fill="#ffcf61" />
      <path d="M139 127Q211 150 292 126L296 147Q217 178 136 147Z" fill={red} />
      <path d="M216 57L264 83L220 128L166 86Z" fill="#424964" />
      <path d="M123 155Q148 178 202 180" stroke="#ffe69e" strokeWidth="6" />
    </g>}
  </>;
}

function Tuft() {
  return <>
    <g className="tuft-ears">
      {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
        <path d="M6-19C-1-105 48-130 23-15Z" fill="#fffef9" />
        <path d="M15-29Q24-99 24-64L20-29Z" stroke="#f3a091" fill="#f3a091" />
      </g>)}
    </g>
    <path d="M-35-2Q-32-35 0-29Q30-35 35-2C55 47-54 47-35-2Z" fill="#fffef9" />
    <path d="M-22 13h-7m51 0h7" stroke="#ffa79b" strokeWidth="8" />
    <path d="M-15 1v3m30-3v3" strokeWidth="8" />
    <path d="M-8 16q5 5 8-1q3 6 8 1M0 15v-5" strokeWidth="2" />
    <path d="M-4 8H4L0 12Z" fill="#e78374" stroke="#e78374" />
  </>;
}

function Hand({ ada }: { ada: boolean }) {
  return <>
    <path d="M-20 24C-41 0-31-24-19-25L-30-66Q-30-84-16-77L0-32L13-81C19-93 32-85 28-69L18-25C31-23 41 2 21 24V38H-20Z" fill={ada ? '#bc704c' : '#ffbf83'} />
    <path d="M-28-16Q4-24 7-7Q6 1-10-2L-2 5M13-21Q8-1 24-6M-27 3l10 10" strokeWidth="2.7" />
    <rect x="-27" y="26" width="54" height="32" rx="8" fill={ada ? blue : red} />
    <path d="M-18 37h36" stroke="#fff2c8" strokeWidth="5" />
  </>;
}

function Hops({ fingers }: { fingers: boolean }) {
  return <>
    <Meadow />
    <path d="M46 176Q102 73 177 175Q206 104 245 175Q277 124 324 175" stroke="#ce693a" strokeDasharray="6 8" strokeWidth="4" />
    <circle cx="46" cy="185" r="19" fill="#fff9d8" /><circle cx="46" cy="185" r="6" fill={ink} />
    {[108,175,242,322].map((x,i) => <g key={x} transform={`translate(${x} 186) scale(${i === 3 ? 1.44 : 1} 1)`}>
      <path d="M-24-20L24-20L31 19H-31Z" fill={['#fce9be','#91d5ed','#ffa292',gold][i]} />
      {i > 0 && <ellipse className="tuft-landing" style={{ animationDelay: 850 + i * 900 + 'ms' }} rx="29" ry="11" opacity="0" stroke="#ad5317" />}
    </g>)}
    {fingers ? <>
      <g transform="translate(138 85) rotate(-15) scale(.72)"><g className="tuft-ada"><Hand ada /></g></g>
      <g className="tuft-jumper">
        <g className="tuft-fingers" transform="translate(321 129) rotate(12) scale(-1 1)"><Hand ada={false} /></g>
      </g>
      <path className="tuft-cheer" d="M85 69l-14-9m11 26-17-2m300-13 11-7m-9 20h10" stroke="#de7f49" strokeWidth="5" />
    </> : <>
      <g className="tuft-peek"><g transform="translate(89 90) rotate(-8) scale(.72)">
        <ellipse cy="46" rx="25" ry="30" fill="#fffef9" />
        <path d="M-23 37q17 28 16 0m30 0q-17 28-16 0" />
        <path d="M-2 73q-28-25-36-4q0 10 36 4m4 0q28-25 36-4q0 10-36 4" fill="#fffef9" />
        <Tuft />
      </g></g>
      <g className="tuft-jumper">{[0,1].map(i => <g key={i} transform={i ? 'translate(332 166) scale(.8)' : 'translate(291 151) scale(.92)'}>
        <path d="M-20-60h31v65h-31Z" fill="#ffcb91" />
        <rect x="-24" y="-71" width="39" height="32" rx="6" fill={i ? '#f49246' : '#4e80af'} />
        <path d="M-24 2V-25H9Q9-10 22-9Q52-6 42 18H-25Z" fill={i ? red : blue} />
        <path d="M-26 7H44V19H-26ZM6-14L-5-9M13-8L2-3" fill="#fff3d6" />
      </g>)}</g>
      <path className="tuft-cheer" d="M234 55l20 24m-35-4 23 17m-40 4 29 7" stroke={gold} strokeWidth="5" />
    </>}
  </>;
}

function Ears({ listen }: { listen: boolean }) {
  return <>
    <Meadow />
    {[0,1,2,3].map(i => <g key={i} transform={listen
      ? `translate(${62+i*81} ${151+i*8}) rotate(15) scale(${i ? .87 : 1.09})`
      : `translate(${67+i*89} ${i%2 ? 150 : 122}) rotate(${i%2 ? 11 : -11}) scale(${i%2 ? -1 : 1} 1)`}>
      <g className={listen ? 'tuft-listen' : 'tuft-dance'} style={{ animationDelay: 480 + i * 540 + 'ms' }}>
        {listen ? <Tuft /> : <Hand ada={i>1} />}
      </g>
    </g>)}
    {listen ? <g transform="translate(282 55) rotate(-16)">
      <path className="tuft-cheer" d="M-115 24Q-62-38-29 4" strokeDasharray="4 8" stroke="#49916e" />
      <g className="tuft-grasshopper">
        <path d="M-50 9Q-14-21 36-2Q27 24-50 9Z" fill={green} />
        <path d="M-34 27l23-41 25 26m7-6 18 21M33-8l11-13m-6 16 20-5" strokeWidth="4" />
        <circle cx="32" cy="-3" r="15" fill="#b3d751" /><circle cx="36" cy="-6" r="3" fill={ink} />
      </g>
    </g> : <path className="tuft-cheer" d="M27 38l-5-12m146 15 6-13m20 21 11-9m142 39 5-13M88 38l8-11" stroke="#ec9e27" strokeWidth="6" />}
  </>;
}

export function FieldSketches({ id, episode, choice }: { id: string; episode: number; choice: number }) {
  const second = choice === 1;
  return <g fill="none" stroke={ink} strokeWidth="3.3" strokeLinejoin="round" strokeLinecap="round">
    <path d="M30 115Q34 49 139 54Q193 53 245 34T364 81Q397 153 302 174T83 174Q11 168 30 115Z" fill="#bce8ed" stroke="none" opacity=".7" />
    {id === 'australia' ? episode ? <Nest watch={second} /> : <Photos reverse={second} />
      : id === 'cape' ? episode ? <Shadows wings={second} /> : <Kite low={second} />
        : episode ? <Ears listen={second} /> : <Hops fingers={second} />}
  </g>;
}
