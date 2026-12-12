import './trail.css';

const ink = '#183751', gold = '#f5b744', sea = '#279ec0', foam = '#86dfd9', cream = '#fff9e5';
const pop = (i: number) => ({ className: 'sketch-pop', style: { animationDelay: i * 140 + 'ms' } });

function sparks(x: number, y: number, color = gold) {
  return <g transform={`translate(${x} ${y})`} fill={color} stroke="none">
    <path d="M0-13Q2-2 10 0Q2 2 0 13Q-2 2-10 0Q-2-2 0-13M14-14l2-5 2 5 4 2-4 2-2 5-2-5-4-2Z" />
    <circle cx="-12" cy="11" r="2.5" />
  </g>;
}

function seals(count: number, x: number, y: number, gap: number, size: number, flip = false, sneeze = false) {
  return Array.from({ length: count }, (_, i) => {
    const eyesShut = sneeze && i === count - 1;
    return <g key={i} className={count === 5 ? 'gull-arrive' : count === 4 && i === 3 ? 'gull-return' : undefined}
      style={count === 5 ? { animationDelay: [230,380,530,1050,1520][i] + 'ms' } : undefined}
      transform={`translate(${x + gap * i} ${y + [5,-6,4,-3,5][i]}) scale(${size} ${flip ? -size : size}) rotate(${[7,-8,3,9,-9][i]})`}>
      <g className={flip ? 'gull-mirror' : eyesShut ? 'gull-sneeze' : undefined}
        style={flip ? { animationDelay: (1200 + i * 340) + 'ms' } : undefined} strokeWidth="2.8">
        <path fill={['#839db6','#c3b7a7','#a0bfcd','#8899b6','#b3b7ad'][i]} d="M-24 20Q-32 12-27-7C-21-40 18-42 26-10Q31 6 25 19L31 29Q20 33 13 27Q-1 33-13 27Q-23 34-31 29Z" />
        <path stroke="none" fill="#fff" opacity=".42" d="M-23-8Q-15-34 9-27Q-10-27-23-8" />
        <path stroke="#617387" strokeWidth="3" opacity=".6" d="M3-22h1m6 3h1m-12 1h.2" />
        <path fill={cream} stroke="none" d="M-18 7Q-18-5 0-1Q17-5 18 7Q19 21 0 22Q-17 21-18 7" />
        <g fill={ink} stroke="none">
          {eyesShut && <path className="gull-squint" stroke={ink} strokeWidth="3.5" fill="none" d="M-17-11l7 5-8 2M17-11l-7 5 8 2" />}
          <g className={eyesShut ? 'gull-blink' : undefined} opacity={eyesShut ? 0 : 1}>
            <ellipse cx="-13" cy="-7" rx="4.3" ry="5.2" /><ellipse cx="13" cy="-7" rx="4.3" ry="5.2" />
            <path stroke="white" strokeWidth="2.5" d="M-14-9h.2M12-9h.2" />
          </g>
          <path d="M-7 1C-7-4 7-4 7 1Q6 5 0 7Q-6 5-7 1" />
        </g>
        <path d="M0 6v4M-7 10Q-5 15 0 10Q5 15 7 10" fill="none" strokeWidth="2" />
        <path strokeWidth="2" fill="none" d={flip && i === count - 1 ? 'M12 6q6 7 12 0t12 0M12 12q6 7 12 0t12 0M-12 6q-6 7-12 0t-12 0M-12 12q-6 7-12 0t-12 0' : 'M12 6l22-4M12 11l21 5M-12 6l-22-4M-12 11l-21 5'} />
      </g>
    </g>;
  });
}

function sealStory(second: boolean, right: boolean) {
  if (!second) return <>
    <path fill={right ? '#bcebe5' : '#ffe5a3'} stroke="none" d="M26 126Q25 64 130 57T309 64Q382 78 371 130T282 182T102 183Q17 173 26 126" />
    {right ? <>
      <path fill={foam} stroke="none" d="M24 87Q83 62 155 82T303 73L374 95Q271 98 214 112Q116 83 24 87" />
      <path fill="none" stroke={sea} strokeWidth="5" d="M42 74q37-12 70-1t61 1M226 64q23 8 50-1t74 4M58 190q40 12 86-1M241 193q32 10 71-1" />
      {seals(5,57,131,71,.99,true)}
      <path className="gull-ripples" pathLength="1" fill="none" stroke={cream} strokeWidth="5" d="M29 109q21-7 49-2t49-1M168 114q27-7 49-1M289 108q28 6 68-3M115 162q20-8 53-4t62 2" />
    </> : <>
      {sparks(74,64)}{seals(5,57,117,71,1,false,true)}
      <path d="M49 164q88 10 166 5t138-1M136 184q44 5 97 0" stroke="#d58444" strokeWidth="5" fill="none" />
      <path className="gull-achoo" stroke={sea} strokeWidth="5" fill="none" d="M336 71l-2-26M353 76l15-18M310 75l-13-18" />
      <g className="gull-drops">
        <path fill={sea} stroke="none" d="M334 151q-14 15-5 17q8 2 5-17M348 149q8 19 16 12q4-7-16-12" />
        <path d="M309 161h.1M356 177h.1" stroke={sea} strokeWidth="5" />
      </g>
    </>}
  </>;
  return <>
    <path fill="#c9ede6" stroke="none" d="M34 164Q45 41 170 37Q356 24 372 168Q357 199 221 203T34 164" />
    {right ? <>
      <path fill="#97a7ae" d="M30 142l14-40 212-2 16 45-25 38-210-1Z" />
      <path fill="#6a8097" stroke="none" d="M38 150l45-26 72 14 52-30 48 44-211 20Z" />
      {seals(4,51,85,54,.79)}
      <g className="gull-tab">
        <path fill="#ec7750" d="M196 128l116 13 22-7 36 7-5 32-38-4-17-11-123-14Z" />
        <path d="M342 145l4 14m5-12 4 13" stroke={cream} />
      </g>
      <g className="gull-slider"><g transform="translate(292 128) rotate(50)">{seals(1,0,0,0,.97)}</g></g>
      <path fill={sea} d="M22 169q84-16 204 2l147 9-13 22q-158 20-330-3Z" />
      <g className="gull-splash">
        <path fill={sea} d="M226 171l-20-23q30 2 61 30l-10-18 33 18q9-20 34-29l-16 28 45-7-16 14" />
        <path fill="none" stroke="#1c7cb3" strokeWidth="6" d="M234 145l-6-8M329 119l5-11M349 127l12-7" />
      </g>
    </> : <>
      <path fill="#a69f98" d="M46 128l16-40 101-6 53 9 107-6 37 59-139 27Z" />
      <path fill="#817f86" stroke="none" d="M67 125l26-24 44 15 82-16 81 12 37-4 6 27Z" />
      <path d="M120 101l20 14 44-8m-31 14 10-3m76-11 29 8m9 2 9 2" fill="none" stroke="#d7c6b0" strokeWidth="5" />
      <g className="gull-row">{seals(4,92,65,72,1.01)}</g>
      <g className="gull-dive" opacity="0">{seals(1,342,69,0,.91)}</g>
      <path fill={sea} d="M31 125Q120 173 206 141T368 129L356 201Q198 217 36 198Z" />
      <path fill={foam} d="M33 125q44 22 97 18Q79 108 45 114Z" />
      <g className="gull-peek">
        <path d="M153 186q3-36 48-35 41 2 45 35" fill="#aebfc5" />
        <path d="M187 159c-3-10 29-11 28 0q0 6-14 10-12-2-14-10" fill={ink} />
        <path d="M192 156h5" stroke={cream} />
      </g>
      <g className="gull-fold">
        <path fill="#53c7d3" d="M140 142l7-30q48 13 105 0l9 30Z" />
        <path strokeDasharray="5 5" fill="none" d="M151 136h99" />
      </g>
      <path fill={foam} d="M30 180q35-13 70 0t70 0t70 0t70 0t59 1l-12 26q-176 16-322-2Z" />
      <path strokeDasharray="5 7" fill="none" d="M56 200q151 13 277 0" />
      <g className="gull-glint">{sparks(262,147,cream)}</g>
    </>}
    <path stroke={cream} strokeWidth="5" fill="none" d="M57 185q25 6 43 2m12 2h8m111 4q30 7 69-2" />
  </>;
}

function cliff(paper: boolean) {
  const colors = paper ? ['#bd715b','#e6ad52','#6ac6c3','#eb866b','#8aa4c9','#ffd163'] : ['#a55b47','#e69a61','#b96e55','#f3c582','#da8563','#efb167'];
  return <>
    <ellipse cx="197" cy="211" rx="155" ry="11" fill="#daa458" opacity=".25" stroke="none" />
    {colors.map((color,i) => <g key={i} transform={`translate(200 ${196-28*i}) rotate(${paper ? [1,-1,0,-1,1,0][i] : 0})`}>
      <g fill={color} {...pop(i)}>
        <path d={paper ? 'M-125-13l239-2 16 11-3 19-231-1-20-5Z' : 'M-118-14Q-54-18-8-14T111-15C139-14 138 15 114 15Q45 11-27 15T-116 14C-138 14-138-10-118-14Z'} />
        <path fill="none" stroke={cream} opacity=".52" strokeWidth="4" d={paper ? 'M-109-7l64 1M-33-6h14' : 'M-112-7q25-4 58 0m13 0h10M46-7q19-3 45-2'} />
        {paper ? <path fill={cream} d="M113-14l16 11-18 4Z" /> : <path d="M-96 6l5-3m5 3 4-3m172 1h1m9 1h2" stroke="#a1553a" strokeWidth="4" />}
      </g>
    </g>)}
    <path fill="#6ea574" d="M133 170q30-23 64-8-23 21-64 8Z" /><path d="M126 172l49-6" />
    <g transform={paper ? 'translate(249 55)' : 'translate(175 55)'}>
      {paper && <><path fill="#fff8d5" d="M-35-15l9-19 65 1-5 18Z" /><path d="M-25-21l56 1" strokeDasharray="4 6" stroke="#c38840" /></>}
      <path fill={paper ? cream : '#cc7649'} d="M-18 15C-36-12-4-27 13-14Q28-2 14 11Q3 22-18 15Z" />
      <path d="M-6 16C-25 6-13-14 2-11Q19-8 10 5Q0 13-5 4Q-8-2 1-3" fill="none" />
    </g>
    {paper ? sparks(336,50) : sparks(50,55)}
  </>;
}

function zig() {
  return <g {...pop(1)}>
    <path fill="#56ad60" d="M226 62Q171 22 132 58C95 90 72 53 98 43Q116 37 110 54C137 36 98 20 77 42C50 71 100 109 152 81Q177 72 219 89Z" />
    <path fill="#bcdc61" stroke="none" d="M213 70Q170 45 138 69Q101 91 87 67Q111 80 138 58Q175 34 213 64Z" />
    <path fill="#66bd62" d="M221 56C231 31 266 41 286 75C297 99 252 100 224 85Q203 84 189 65" />
    <path d="M245 83q23 11 40 0M229 78l-28 18-17-6m18 6-14 4m13-4-7 9M162 67l-24 17 14 7m-14-7 7 13" stroke={ink} strokeWidth="4" fill="none" />
    <path d="M229 78l-26 15M161 67l-21 15" stroke="#a3d657" strokeWidth="9" />
    <circle cx="253" cy="63" r="11" fill={gold} /><circle cx="255" cy="66" r="5.5" fill={ink} />
    <path d="M280 78h1" strokeWidth="4" /><path d="M253 63h1" stroke="white" />
    <path d="M160 54h1m14 4h1m12 6h1m35 3h1" stroke="#338353" strokeWidth="7" />
    <path d="M227 54q11-13 28-9m-53 20h1m9 8h1m-66-10h1" stroke="#e7f68a" strokeWidth="4" fill="none" />
  </g>;
}

function fossilStory(second: boolean, right: boolean) {
  if (!second) return cliff(right);
  return right ? <>
    <g transform="translate(367 35) scale(-.68 .77) rotate(-8 172 86)">
      <path fill="white" d="M32 3H310V194H32Z" /><path fill="#bee7ed" d="M44 15H298V151H44Z" />
      <path fill="#dc9865" d="M47 129Q150 69 295 104L296 151H47Z" />{zig()}
    </g>
    <g {...pop(2)}>
      <path fill="#e79c64" d="M48 96Q82 52 123 73L170 93Q190 100 207 147C216 169 195 178 185 160L161 130 144 126 156 169C161 188 135 195 128 173L109 132Q84 140 67 127L50 131Z" />
      <path fill="#f6c78e" stroke="none" d="M66 96Q87 53 135 87L177 108Q159 102 126 97Q95 108 66 96" />
      <path d="M107 131q-6-9 4-15m32 10-7-12" fill="none" />
      <path fill={sea} d="M27 74l32-8 27 70-55 25Z" /><path d="M46 82l19 51" stroke={foam} strokeWidth="8" />
      <path d="M107 159q-9 10 0 24m59-8q7 11 2 22m49-62q14 10 8 26m-31 22 17 9" fill="none" stroke="#cb6439" strokeWidth="5" />
    </g>
    {sparks(125,48)}{sparks(303,196)}
  </> : <>
    <g transform="translate(9 84) scale(.98 .61)">{cliff(false)}</g>
    <path d="M43 81L60 31 121 22 142 38 181 25 220 43 245 23 286 38 310 90 283 109 237 99 187 118 147 98 91 108Z" fill="white" stroke="#7b7368" strokeDasharray="6 6" />
    {zig()}{sparks(338,74)}
  </>;
}

function lookout(train: boolean) {
  if (!train) return <>
    <path d="M77 86C34 57 41 120 63 125Q90 133 119 168L278 164Q377 108 342 74Q313 54 265 89Z" fill="#addcd6" stroke="none" />
    <circle cx="200" cy="120" r="98" fill="#9b6647" />
    <circle cx="200" cy="118" r="93" fill={gold} />
    <circle cx="200" cy="118" r="78" fill={sea} />
    <circle cx="200" cy="118" r="69" fill={cream} />
    {[45,135,225,315].map(a=><circle key={a} transform={`rotate(${a} 200 118)`} cx="200" cy="32" r="4" fill="#d7823b" strokeWidth="2" />)}
    {Array.from({length:12},(_,i) => <path key={i} transform={`rotate(${30*i} 200 118)`} d="M200 60v7" strokeWidth={i%3 ? 4 : 7} />)}
    <path d="M171 99l29 19 34-30" fill="none" strokeWidth="9" /><circle cx="200" cy="118" r="8" fill="#e26240" />
    <path d="M150 48q19-13 43-15m12 0 8 1M211 204q19-3 31-10" stroke={cream} strokeWidth="5" fill="none" />
    {sparks(72,62)}{sparks(320,166)}
  </>;
  return <>
    <rect x="23" y="33" width="354" height="174" rx="45" fill="#bb7748" />
    <rect x="31" y="40" width="338" height="158" rx="38" fill={gold} />
    <rect x="40" y="48" width="320" height="142" rx="32" fill="#94d9ed" />
    <path fill="#8cb871" d="M41 149Q119 64 196 131Q284 100 359 128V158Q355 189 332 189H68Q42 184 41 149" />
    <path fill="#b87256" d="M44 140Q214 109 359 156L351 174Q341 146 305 141Q273 136 269 189H247Q244 139 204 136Q168 131 151 189H129Q129 124 67 151L49 170Z" />
    <path d="M56 146Q217 116 353 161" fill="none" stroke="#f6b477" strokeDasharray="9 7" strokeWidth="4" />
    <path d="M47 140Q217 109 356 156" fill="none" strokeWidth="7" />
    <path fill={cream} d="M265 84Q247 85 248 74Q239 77 235 66Q211 82 196 67C165 81 135 72 135 62Q155 51 176 62Q189 43 216 58Q240 46 250 63Q267 59 265 84" />
    <g {...pop(1)}>
      <path fill="#378978" d="M73 124V94L157 91V124Z" />
      <path fill={cream} d="M83 100h15v14H83Zm24 0h15v14h-15Zm24 0h15v14h-15Z" />
      <path fill="#f0653f" d="M168 123V78H222V98L277 102Q293 110 285 130L302 140 167 131Z" />
      <path fill={ink} d="M160 80q24-14 69-5l2 6-71 4ZM251 100l-5-17 23 1-3 18Z" />
      <path fill={gold} d="M180 89h29v19h-29ZM229 98h12v26h-12ZM273 102l-3 23 9 1 3-20Z" />
      {[89,141,192,224,266].map(x=><circle key={x} cx={x} cy={x===89?125:x<210?121:x===224?123:127} r={x===192?14:9} fill={ink} stroke="#f8cc64" strokeWidth="4" />)}
      <path d="M192 122l72 5" stroke={cream} strokeWidth="4" />
    </g>
  </>;
}

function acorns(tea: boolean) {
  return <>
    {tea ? <>
      <path d="M109 150Q170 55 272 109Q229 194 109 150Z" fill="#82b54c" />
      <path d="M119 145Q192 64 264 109Q205 111 119 145" fill="#bada55" stroke="none" />
      <path d="M97 157l155-44m-111 32 21-35m11 26 52 12M194 129l22-29" fill="none" stroke="#325d42" strokeWidth="4" />
      <path d="M310 26Q283 58 311 59Q333 57 310 26" fill={sea} />
      <path d="M303 49l2-4" stroke="white" strokeWidth="4" />{sparks(267,39)}
    </> : <>
      <path fill="#e5a960" d="M23 132Q176 122 369 132L377 173 27 180Z" />
      <path d="M28 166l347-9M49 176v18h29v-15M325 175v18h24v-19" fill="#946442" />
      <path d="M42 154l69 2m39-2 152-5m-10 15 51-1" stroke="#b5783b" />
      {sparks(64,85)}{sparks(235,87)}
      <g transform="translate(345 99)" strokeWidth="3">
        <path fill="none" d="M-17 2l-14-4-7-11M-9 2l12 4 11-7M-19 15l-11 3-5 11M-7 10l13 2 8 11M-8-26q-2-18-17-14M0-28q2-20 16-15" />
        <ellipse cx="-18" cy="9" rx="11" ry="10" fill="#834341" /><circle cx="-10" cy="-2" r="8" fill="#d87444" />
        <circle cy="-17" r="16" fill="#df7249" /><ellipse cx="4" cy="-20" rx="4" ry="5.5" fill={ink} />
        <path d="M4-22h.2" stroke="white" /><path d="M-4-12q7 8 13 1" strokeWidth="2" fill="none" />
        <path d="M-25-40h1m39-3h1" strokeWidth="5" />
      </g>
    </>}
    {Array.from({length:9},(_,i)=>{
      const angle = (i-1)*Math.PI*2/9;
      const x=tea?200+143*Math.cos(angle):348-i*37;
      const y=tea?127+75*Math.sin(angle):126+Math.cos(i*3)*2;
      return <g key={i} transform={`translate(${x} ${y}) rotate(${i%2?4:-5}) scale(${tea?1.12:.88})`}>
        <g {...pop(i)} strokeWidth="2.6">
          <path d="M-18-6Q-18 10-4 12L-2 16H2L4 12Q18 10 18-6Z" fill="#bc6e35" />
          <path d="M-11 3l4 3 4-3 4 3 4-3 4 3" stroke="#ffd285" fill="none" />
          <ellipse cy="-6" rx="18" ry="6.5" fill={tea&&!i?sea:'#78402e'} />
          <path d="M-10-6q7-4 15-1" stroke={tea&&!i?cream:'#e9aa62'} fill="none" />
        </g>
      </g>;
    })}
  </>;
}

export function TrailSketches({ id, episode, choice }: { id: string; episode: number; choice: number }) {
  const right = choice === 1;
  return <g stroke={ink} strokeWidth="3.2" strokeLinejoin="round" strokeLinecap="round">
    {id === 'gull' ? sealStory(episode === 1, right)
      : id === 'fossil' ? fossilStory(episode === 1, right)
      : id === 'rail' ? (episode ? acorns(right) : lookout(right)) : null}
  </g>;
}
