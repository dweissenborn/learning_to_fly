import { useId } from 'react';
import type { Boat, LetterId, Shore } from './rippleStory';

// All moving parts use the same coordinate space as the lily pads.
// Dot's origin is the spot where her front toes touch the water.
export function Frog({ friend = false }: { friend?: boolean }) {
  const skin = useId(), eye = useId();
  const green = 'url(#' + skin + ')';
  return <g stroke="#113f39" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
    <defs>
      <linearGradient id={skin} x1=".35" y1="0" x2=".58" y2="1">
        <stop stopColor={friend ? '#f7ee70' : '#d3f86c'} />
        <stop offset=".45" stopColor={friend ? '#91d84b' : '#74d347'} />
        <stop offset="1" stopColor="#13945f" />
      </linearGradient>
      <radialGradient id={eye} cx=".48" cy=".36">
        <stop stopColor="#fff9bd"/><stop offset=".82" stopColor="#ffe078"/><stop offset="1" stopColor="#de902b"/>
      </radialGradient>
    </defs>
    {[-1,1].map(sign => <g key={sign} transform={'scale(' + sign + ' 1)'}>
      <g className="frog-leg">
        <path fill={green} d="M19 -18C18 -52 46 -60 55 -43Q63 -29 39 -11L53 -9L60 -12Q68 -12 62 -5L55 -2L27 -4Z"/>
        <path d="M45 -32Q48 -40 52 -40" stroke="#dfef70" strokeWidth="4"/>
        <path d="M46 -6L57 -9M46 -5L57 -4" strokeWidth="2"/>
      </g>
    </g>)}
    <ellipse cy="-37" rx="37" ry="35" fill={green} />
    <ellipse cy="-34" rx="27" ry="27" fill="#fff2af" stroke="none" />
    {!friend && <g className="frog-scarf">
      <path fill="#f76429" stroke="#822a29" d="M-25 -54Q-48 -73 -75 -60L-64 -50L-75 -37Q-48 -38 -25 -54Z"/>
      <path fill="#ffbd32" stroke="none" d="M-62 -63L-52 -44L-47 -46L-55 -64Z"/>
      <path fill="#ff7431" stroke="#822a29" d="M-38 -58Q-7 -45 34 -62L32 -49Q6 -33 -31 -43Z"/>
      <path d="M-20 -51Q1 -44 23 -53" fill="none" stroke="#ffcd47" strokeWidth="4"/>
    </g>}
    {[-1,1].map(sign => <g key={sign} transform={'scale(' + sign + ' 1)'}>
      <g className={sign === 1 ? 'frog-hand' : undefined}>
        <path fill={green} d="M24 -41Q38 -35 27 -14L40 -7Q44 -1 37 -2L27 -6Q34 3 25 1L19 -5Q18 5 12 1Q10 -5 15 -11L16 -29"/>
        {[13,27,39].map((x,i) => <circle key={x} cx={x} cy={-i*2} r="3.5" strokeWidth="1.6" fill="#f9b82b"/>)}
      </g>
    </g>)}
    <g className="frog-face">
      <path fill={green} d="M-49 -89C-58 -133 -11 -136 -6 -108Q0 -110 8 -108C17 -135 57 -127 50 -90C75 -59 35 -48 0 -48C-32 -48 -74 -58 -49 -89Z"/>
      <path fill="#fff3a1" stroke="none" d="M-52 -71C-26 -88 30 -85 53 -71C41 -40 -39 -42 -52 -71Z" />
      <path d="M-10 -86l1 2M9 -87l-1 2" stroke="#22683f" strokeWidth="3" />
      <path fill="#642335" d="M-27 -73Q1 -64 28 -75Q6 -37 -27 -73Z" />
      <path fill="#ff8984" stroke="none" d="M-12 -64Q-1 -68 13 -64Q2 -54 -12 -64Z" />
      {[-1,1].map(sign => <g key={sign} transform={'translate(' + 29*sign + ' -103)'}>
        <g className="frog-eye">
          <circle r="18" fill={'url(#'+eye+')'} />
          <ellipse cx="2" rx="12" ry="15" fill="#142734" stroke="none" />
          <circle cx="6" cy="-6" r="5.5" fill="white" stroke="none" />
          <circle cx="-3" cy="6" r="2.2" fill="#8aeaff" stroke="none" />
        </g>
        <ellipse cx={10*sign} cy="30" rx="9" ry="5" fill="#ff9a63" stroke="none"/>
        <path d="M-17 -14Q-9 -26 3 -21" fill="none" stroke="#eeff98" strokeWidth="2.7"/>
      </g>)}
      <path d="M-4 -100l4 3 4 -3" stroke="#e3ff84" fill="none" strokeWidth="5"/>
    </g>
  </g>;
}

export function DotIcon() {
  return <svg viewBox="-78 -129 148 135" aria-hidden className="dot-icon"><Frog /></svg>;
}

// Keep the sail and the object at the bow legible in silhouette and in colour.
export function PaperBoat({ boat }: { boat: Boat }) {
  return <g stroke="#253a50" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
    <path d="M98 21V138" stroke="#543752" strokeWidth="7" />
    <path d="M99 18L57 30L99 40Z" fill="#ff7356" />
    <circle cx="98" cy="17" r="6" fill="#ffd45a" />
    {boat.sail === 'leaf' ? <g>
      <path d="M99 28C85 2 11 17 14 110Q42 91 75 105Q111 90 99 28Z" fill="#79c939"/>
      <path d="M14 110Q48 42 97 26Q109 97 75 105Q44 91 14 110" fill="#25a669" stroke="none"/>
      <path d="M13 111Q41 49 96 26M31 80L66 85M48 60L82 67M49 60L51 37M69 43L69 29" stroke="#def382" fill="none" strokeWidth="4" />
      <path d="M20 91Q23 45 55 29" stroke="#dfff7a" fill="none"/>
    </g> : <g>
      <path d="M98 24L13 110L98 106Z" fill="#fff9d6" />
      <path d="M37 88L98 28V47L38 108H18Z" fill="#f87946" stroke="none"/>
      <path d="M91 49L91 99H43" stroke="#b06a48" strokeWidth="2.8" strokeDasharray="4 6" fill="none" />
      <path d="M67 87l14 -14 7 9 -13 13Z" fill="#ffc148" strokeWidth="1.6" />
    </g>}
    <path d="M82 124L109 80L140 132Z" fill="#ffd493"/>
    <path d="M9 109L96 129L199 102L166 156H40Z" fill="#ffefbe"/>
    <path d="M10 111L80 135L42 155Z" fill="#ddbca2" stroke="none"/>
    <path d="M42 155L96 129L198 104L164 156Z" fill="#fffbe4"/>
    <path d="M37 146L164 146L181 125" fill="none" stroke="#e6753d" strokeWidth="6"/>
    <path d="M112 126l20 -6 5 14 -20 6Z" strokeWidth="2" stroke="#932d35" fill="#f45c50"/>
    <path d="M181 121L180 50" strokeWidth="6" stroke="#69412c"/>
    <path d="M181 51L155 65" stroke="#65472a" strokeWidth="4"/>
    {boat.charm === 'shell' ? <g stroke="#682444">
      <path d="M155 61C146 49 122 68 128 85L149 107H172L192 84C196 68 185 60 174 62Q167 48 155 61Z" fill="#ff93ab"/>
      <path d="M138 74L152 98M151 68L158 95M166 63L164 95M180 72L170 98" stroke="#fff2cd" fill="none" strokeWidth="5" />
      <path d="M149 106L172 106L177 113H145Z" fill="#ffba91"/>
    </g> : <g stroke="#3a2365">
      <path d="M145 105Q114 67 178 20Q191 42 174 57L182 56L176 71L165 74L171 76Q169 94 145 105Z" fill="#b49aff"/>
      <path d="M144 104Q145 73 177 25Q190 43 170 58L179 57L174 69L161 74L169 79Q164 96 144 104" fill="#8272e3" stroke="none"/>
      <path d="M141 114Q150 71 174 34M153 76L148 63M154 76L166 67M148 91L160 85" stroke="#fff8db" fill="none" strokeWidth="3.7" />
    </g>}
  </g>;
}

function Note({ x, y }: { x: number; y: number }) {
  return <g transform={'translate(' + x + ' ' + y + ')'}>
    <path className="pond-note" fill="#ffdf56" stroke="#56346a" strokeWidth="3"
      d="M-2 0v-36l21 6v12L4 -24V1c0 14 -24 18 -24 5Q-18 -4 -2 0Z"/>
  </g>;
}

function Drum({ rock }: { rock: boolean }) {
  return <g transform={rock ? 'translate(875 322)' : 'translate(464 315)'} stroke="#432c46" strokeWidth="3.5">
    {rock ? <>
      <path d="M-65 5L-60 -21L-28 -55L18 -51L61 -19L65 6Z" fill="#9b94ba"/>
      <path d="M-60 -21L-28 -55L18 -51L43 -31L7 -17Z" fill="#cbcdea" stroke="none" />
      {[-39,46].map(x => <ellipse key={x} className="drum-pebble" cx={x} cy="-66" rx="13" ry="10" fill="#cefafa"/>)}
    </> : <>
      <path d="M-65 3V-47Q-61 -58 -36 -59H42V2Z" fill="#be682a"/>
      <path d="M-56 -41H32M-53 -24L27 -20" stroke="#ffb54b" strokeWidth="5"/>
      <ellipse cx="39" cy="-29" rx="28" ry="32" fill="#ffc469"/>
      <ellipse cx="40" cy="-29" rx="19" ry="22" fill="#492e41"/>
    </>}
    <g className="drum-tap"><path d="M-6 -74L-67 -134" stroke="#472d34" strokeWidth="15" strokeLinecap="round"/>
      <path d="M-6 -74L-67 -134" stroke="#ffcf63" strokeWidth="8" strokeLinecap="round"/></g>
  </g>;
}

const star = [[0,-65],[18,-22],[64,-21],[31,9],[40,53],[0,28],[-40,53],[-31,9],[-64,-21],[-18,-22]];
function Lights({ cave }: { cave: boolean }) {
  return <g transform={cave ? 'translate(819 164)' : 'translate(543 195)'}>
    {[0,1].map(row => <g key={row} transform={row ? 'translate(-138 148) scale(1.04 -.78)' : ''} opacity={row ? .86 : 1}>
      {row && !cave ? null : star.map(([x,y],i) =>
        <g key={i} transform={'translate(' + (cave ? x : (i%4-1.5)*27) + ' ' + (cave ? y : 63-i*13) + ')'}>
          <g className="pond-light" style={{ animationDelay: (i*.1+.35) + 's' }}>
            <circle r="15" fill="#ffd132" opacity=".37" />
            <circle r="7" fill="#ffffbf" stroke="#ffb63b" strokeWidth="3" />
          </g>
        </g>)}
    </g>)}
  </g>;
}

function Pip({ cave }: { cave: boolean }) {
  return <g transform="translate(297 311)" stroke="#162954" strokeWidth="4" strokeLinejoin="round">
    <ellipse rx="121" ry="19" fill="none" stroke="#ecfffd"/>
    {cave ? <g className="pond-tail">
      <path d="M-24 1Q-26 -68 -103 -75Q-96 -123 -6 -95Q65 -150 94 -104Q45 -101 16 -8L13 1Z" fill="#408fd7" />
      <path d="M-86 -82Q-14 -69 -6 -13Q18 -80 76 -102Q20 -92 -5 -77Q-48 -93 -86 -82Z" stroke="none" fill="#8acfe9" />
    </g> : <>
      <path d="M-94 -3C-98 -96 87 -127 103 -2Q-1 19 -94 -3Z" fill="#328ace" />
      <path d="M-44 1Q13 -23 101 -14L102 -2Q51 10 -44 1Z" fill="#dbf6f7" stroke="none" />
      <path d="M42 -19Q58 -10 81 -20" fill="none" strokeLinecap="round" />
      <circle cx="24" cy="-29" r="9" fill="#0e1d39"/><circle cx="26" cy="-32" r="3.8" fill="white" stroke="none"/>
      <g className="pond-jet" strokeLinecap="round" stroke="#edffff" strokeWidth="8" fill="none">
        <path d="M-21 -82Q-3 -185 46 -141M-22 -84Q-61 -192 -112 -132" />
        <path d="M-22 -81Q-38 -159 -14 -190" />
      </g>
    </>}
  </g>;
}

// Pip reveals Loop’s signature upside down. Keep the map in the final pose.
export function SecretMap({ tail }: { tail: boolean }) {
  return <g transform="translate(625 215) rotate(-7)">
    <g className="secret-chart" data-tail={tail} strokeLinejoin="round">
      <ellipse rx="105" ry="76" fill="#fff6ac" opacity=".2"/>
      <path d="M-89 -58l58 12 62 -13 58 11v114l-58 -11 -62 12 -58 -11Z" fill="#55324b"/>
      <path d="M-88 -62l57 12 62 -13 57 11v111l-57 -11 -62 12 -57 -11Z" fill="#fff2bf" stroke="#683940" strokeWidth="5"/>
      <path d="M-31 -47L31 -60V45l-62 12Z" fill="#efc981"/>
      <path d="M-66 15Q-54 42 -20 25C5 18 -17 -22 17 -23L50 -20"
        fill="none" stroke="#ba412b" strokeWidth="6" strokeDasharray="4 12" strokeLinecap="round"/>
      <ellipse cx="-61" cy="6" rx="18" ry="12" fill="#43aeab"/>
      <path d="M-72 2l8 -19 12 17M-70 0l17 -5" stroke="#146853" strokeWidth="5" fill="#9dc34a"/>
      <path d="M40 -36l22 27m0 -27L40 -9" stroke="#b6352e" strokeWidth="7" strokeLinecap="round"/>
      <g transform="translate(36 21) rotate(180)" stroke="#301d52" strokeWidth="4">
        <path d="M-12 0Q-27 -18 -38 -8L-36 7Q-24 3 -15 14L0 7 15 14Q24 3 36 7L38 -8Q27 -18 12 0Z" fill="#a074dd"/>
        <path d="M-15 -17L-5 -9H5L15 -17V4Q0 24 -15 4Z" fill="#62489b"/>
        <path d="M-7 -1v4m14 -4v4" stroke="#fff7c5" strokeWidth="5"/>
      </g>
    </g>
  </g>;
}

// A replay has a distinct final picture even if animation and sound are off.
export function Show({ letter, shore }: { letter: LetterId; shore: Shore }) {
  const cave = shore === 'cave';
  return <g className="pond-show">
    {letter === 'echo' ? <Lights cave={cave} /> : letter === 'duet' ? <Pip cave={cave} /> : <>
      {!cave && [357,657].map((x,i) => <g key={x} transform={'translate('+x+' '+(288+i*24)+') scale(.72)'}>
        <ellipse rx="77" ry="15" fill="#67cb55" stroke="#164940" strokeWidth="4"/>
        <g className="pond-pal"><Frog friend/></g>
      </g>)}
      {letter === 'reed' ? <Drum rock={cave}/> : cave && <g transform="translate(821 276)">
        {[1,.7,.36].map(r => <ellipse key={r} className="call-ring" rx={139*r} ry={32*r} fill="none" stroke="#fff8a7" strokeWidth="4"/>)}
        <Note x={0} y={-83}/>
      </g>}
    </>}
    <Note x={cave ? 707 : 395} y={183}/>
    <Note x={cave ? 924 : 640} y={128}/>
  </g>;
}
