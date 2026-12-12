import type { CSSProperties } from 'react';
import './shore.css';

const ink = '#203858', gold = '#ffc83b', cream = '#fff5d8', turquoise = '#16a9ab';
const pop = (i: number) => ({ className: 'sketch-pop', style: { animationDelay: i * 145 + 'ms' } });
const beat = (name: string, ms: number, stride?: number) => ({
  className: 'sketch-pop shore-' + name,
  style: { '--beat': ms + 'ms', '--stride': stride && -stride + 'px' } as CSSProperties,
});
const sides = [-1, 1];

function Milo() {
  return <g>
    <path fill="#a95e38" d="M-52-12C-73-37-47-46-39-35Q0-70 39-35C51-47 71-31 53-14C79 47-63 64-55-5Z" />
    <path fill="#f4bc7b" stroke="none" d="M0-8C-26-54-66-9-48 14C-28 43 38 43 50 9C60-14 24-52 0-8Z" />
    <path stroke="#e79653" d="M-31-35Q-20-44-10-42M-20-36L-8-38" />
    <path fill="#89374b" d="M-14 7Q-3 38 16 7Z" />
    <path fill={cream} d="M0-3C-34-12-35 28 0 11C31 29 34-11 0-3Z" />
    <path fill={ink} d="M-10-5Q0-11 10-5Q2 12-10-5Z" />
    {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
      <ellipse cx="37" cy="3" rx="8" ry="5" fill="#f09172" stroke="none" />
      <ellipse cx="24" cy="-12" rx="6" ry="8" fill={ink} /><circle cx="22" cy="-16" r="3" fill="white" stroke="none" />
      <path strokeWidth="2" d="M27 3L59 0M25 9L57 16" />
    </g>)}
  </g>;
}

function Hand() {
  return <g className="shore-wave" fill="#eea276">
    <path d="M-18 63C-21 39-47 23-47-3L-58-34Q-60-49-47-43L-29-16L-39-56Q-40-70-26-65L-10-22L-11-72Q-5-85 4-74L9-22L23-59Q34-68 37-54L28-1L48-19Q69-26 61-8L30 36L26 63Z" />
    <path stroke="#ad6049" strokeWidth="2.5" d="M28 0Q7 8 9 29M-24 4L-11 9" />
    <path stroke="#ffd19a" strokeWidth="4" d="M-47-27L-40-10M-29-56L-21-34M-5-67L-3-38M28-52L22-24" />
    <path fill="#397fbc" d="M-24 46L30 43L33 68L-24 69Z" /><path stroke={cream} d="M-17 55L24 53" />
  </g>;
}

function Sea() {
  return <g fill="#a2e6dd" stroke="none">
    <path d="M22 139Q63 108 104 129T197 127T298 116L374 105L347 129Q405 147 341 163L369 184Q331 181 292 202L167 191Q52 213 28 179L62 163Z" />
    <path fill="none" stroke={turquoise} strokeWidth="6" d="M35 151Q54 142 76 148M320 143L352 137M98 195L163 190M277 208L317 203" />
  </g>;
}

function Fish({ i, race }: { i: number; race?: boolean }) {
  const move = race ? beat('swim', 300 + (3 - i) * 510, i ? 54 : 14) : beat('wiggle', 350 + i * 610);
  return <g {...move} fill={['#ef7857', '#5ecbd1', '#f7bf2f', '#bd91d7'][i]}>
    <path d="M-22 0Q-1-33 35-1Q8 32-22 4L-37 15L-33 0L-38-16Z" />
    <path fill={cream} d="M6-13Q-4 0 8 14L-2 14Q-16 2-5-12Z" stroke="none" />
    <path stroke="#fff6db" strokeWidth="2" d="M9-9L16-8M-30-5L-25-2" />
    <path d="M7 5Q-9 13-10 1Z" strokeWidth="1.8" />
    <circle cx="20" cy="-3" r="3" fill={ink} />
  </g>;
}

function Harbor({ episode, choice }: { episode: number; choice: number }) {
  if (!episode && !choice) return <g>
    <Sea />
    <g transform="translate(289 92) rotate(8)"><Milo /></g>
    <path fill="#c27642" d="M26 154L361 135L373 197L31 207Z" />
    <path fill="#ffd286" d="M26 154L52 109L355 117L372 183L31 194Z" />
    <path stroke="#ac693e" strokeWidth="3" d="M41 133L353 140M36 165L366 158M97 178L157 175M260 126L314 127" />
    <path stroke="#fff3b2" strokeWidth="4" d="M50 183L77 181M150 122L176 122M208 176L331 169" />
    {[96, 190, 284].map((x, i) => <g key={x} transform={`translate(${x} 149)`}>
      <g {...beat('dot', 580 + i * 920)}><ellipse rx="24" ry="11" fill={gold} /><path d="M-27-20L-35-30M0-24V-38M23-21L31-32" /></g>
    </g>)}
    <g className="shore-tap">
      <path fill="#eca275" d="M45 36L97 27Q116 24 131 43L149 64Q165 77 149 90Q137 109 113 98L105 92L106 134Q99 151 86 136L75 94L43 82Z" />
      <path d="M104 93L95 72M122 75L141 91M137 65L153 80" />
      <path fill="#4195c8" d="M23 32L60 25L67 94L25 90Z" /><path stroke={cream} d="M49 34L53 83" />
    </g>
  </g>;
  if (!episode) return <g>
    <Sea />
    <path fill="#a7603b" d="M332 170Q271 195 195 177Q192 104 256 107Q307 98 310 135L316 147" />
    <g className="shore-paw">
      <path fill="#a7603b" d="M309 137Q310 84 343 93Q382 103 330 171L323 174" />
      <path stroke="#613a33" d="M329 101L330 111M342 99L341 110M352 103L350 114" />
    </g>
    <path stroke="none" fill="#f4bc7b" d="M216 179Q236 86 298 178Q255 187 216 179" />
    <path stroke="#ffd68e" d="M231 163L225 172M246 159L240 171M260 158L257 166" />
    <g transform="translate(245 97) rotate(-10) scale(1.18)"><Milo /></g>
    <path stroke={turquoise} strokeWidth="7" d="M176 172Q194 183 223 180M293 182Q327 180 348 157" />
    <path className="shore-splash" stroke="#4288ad" d="M337 69Q320 48 334 52Q343 56 337 69M354 80Q365 57 372 70Q374 77 354 80" fill="#88dbe1" />
    <g transform="translate(105 145) rotate(-10)"><Hand /></g>
    {[0, 1, 2].map(i => <g key={i} transform={`translate(0 ${i * 13})`}><path {...beat('dot', 550 + i * 840)} stroke="#e19731" strokeWidth="6" d="M52 43Q87 12 130 31" /></g>)}
  </g>;
  if (!choice) return <g>
    <Sea />
    <path fill="#ecaa79" d="M146 214Q129 182 64 146Q51 114 83 116L135 138L97 82Q96 54 125 65L168 115L163 50Q177 26 197 49L210 110L235 45Q260 31 264 63L246 123L303 80Q338 73 322 109L264 185L258 214Z" />
    <path fill="#3180b9" d="M135 193Q200 211 268 193L268 220H135Z" />
    <path stroke="#ae5a3f" d="M131 138Q162 145 166 173M192 145Q214 131 242 140" />
    {[[105, 80], [178, 44], [259, 49], [327, 90]].map(([x, y], i) =>
      <g key={x} transform={`translate(${x} ${y}) rotate(${(i % 2 ? 10 : -10)}) scale(.86)`}><Fish i={i} /></g>)}
    <g className="shore-thumb"><g transform="translate(71 137) rotate(-17) scale(.68)"><Milo /></g></g>
  </g>;
  return <g>
    <Sea />
    <path fill="#b67149" d="M60 61L95 56L98 142L61 141Z" />
    <ellipse cx="77" cy="57" rx="20" ry="6" fill="#ffc477" />
    <g className="shore-tied">
      <path fill="#e85e50" d="M152 90Q247 94 332 66L301 121Q245 134 179 121Z" />
      <path stroke="#ffbc82" strokeWidth="5" d="M189 99Q248 100 313 82" />
      <path fill={cream} d="M196 89L206 48L271 42L291 78Z" />
      <path fill="#41afc4" d="M216 58L233 56V75L213 76ZM247 55L264 53L271 71L248 74Z" />
    </g>
    <path stroke="#fffdee" strokeWidth="5" d="M148 126Q177 115 206 128T271 126T340 120" />
    <path stroke={ink} strokeWidth="10" d="M169 94Q117 112 96 78Q53 65 60 88L96 96" />
    <path stroke={gold} strokeWidth="5" d="M169 94Q117 112 96 78Q53 65 60 88L96 96" />
    {[68, 154, 238, 328].map((x, i) => <g key={x} transform={`translate(${x} ${(i % 2 ? 158 : 180)}) rotate(-9)`}><Fish i={i} race /></g>)}
  </g>;
}

// Keep the claws high for the copying game and low for the sideways run.
function Crab({ raised, i }: { raised: boolean; i: number }) {
  const move = raised ? beat('lift', 350 + i * 550) : beat('run', 340 + (4 - i) * 340, i ? 41 : 14);
  return <g {...move} fill={['#ff8753', '#ffb447', '#f5634f', '#ff9652', '#ff7456'][i]}>
    {sides.map(s => <g key={s} transform={`scale(${s} 1)`}>
      <path d="M17 1L32-1L39 6M19 6L29 8L33 15M16 10L24 15L26 21M11 12L16 18V23" fill="none" />
      <g className={raised ? 'shore-claw' : undefined} transform={raised ? 'rotate(-26)' : undefined} style={{ transformOrigin: '16px 0' }}>
        <path d="M18-4L34-12" />
        <path d="M26-10Q22-21 32-25L35-17L43-24Q50-7 33-7Z" />
      </g>
    </g>)}
    <path d="M-23-3C-23-18 23-20 23-2Q22 13 0 15Q-23 14-23-3Z" />
    <path fill="#ffdc96" stroke="none" d="M-17 5Q0 0 17 5Q1 20-17 5" />
    {[-11, 11].map(x => <g key={x}>
      <path d={'M' + x + ' -11v-7'} strokeWidth="5" />
      <circle cx={x} cy="-19" r="7" fill={cream} />
      <circle cx={x + (raised ? 0 : 2)} cy="-19" r="3.5" fill={ink} stroke="none" />
    </g>)}
    <path d="M-5 0Q0 7 6 0" />
  </g>;
}

function Reef({ episode, choice, berry }: { episode: number; choice: number; berry?:boolean }) {
  if (!episode && !choice) return <g>
    <path fill="#55c9c7" d="M35 184Q119 156 151 115C195 57 273 42 310 104C268 80 212 113 240 153Q267 184 364 187L323 200L191 193L91 209Z" />
    <path stroke="#1484a7" strokeWidth="8" d="M104 181Q138 173 182 129M194 155Q212 177 238 179" />
    <path stroke={cream} strokeWidth="6" d="M63 188Q139 181 174 137M284 152Q318 170 348 167" />
    <g className="shore-sail">
      <path fill="#ff7254" d="M155 50L236 42L226 60L176 67Z" />
      <path fill="#ffec9d" d="M188 45L191 19L218 41Z" />
      {berry && <g className="shore-berry" strokeWidth="3">
        <path d="M168 31Q166 19 160 17" />
        <path fill="#52ce76" d="M167 26Q171 13 182 17Q180 27 167 26Z" />
        <path fill="#f94864" d="M167 29C150 21 150 45 167 49C184 44 184 21 167 29Z" />
        <path stroke={cream} strokeWidth="3.5" d="M159 35L161 33" />
      </g>}
    </g>
    <path className="shore-line" pathLength="1" strokeWidth="5" d="M46 178C146 164 134 66 237 67C300 68 331 108 286 124Q270 130 263 124" />
    {[[46,178],[104,154],[145,108],[191,76],[248,68],[299,91],[263,124]].map(([x, y], i) =>
      <g key={x} transform={`translate(${x} ${y})`}><circle {...beat('dot', 260 + i * 460)} r="10" fill={gold} /></g>)}
  </g>;
  if (!episode) return <g>
    <ellipse cx="193" cy="101" rx="139" ry="34" fill="#f8b648" />
    <path fill="#ffdb77" d="M110 99Q113 24 172 29L220 28Q272 29 277 97Q184 128 110 99Z" />
    <path strokeWidth="3" stroke="#da8c40" d="M143 61Q184 78 238 57M173 38L155 62M197 40L187 66M224 39L218 65M77 101Q101 122 146 121M280 96L304 103" />
    <path fill="#df5543" d="M113 80Q201 103 272 74L278 98Q185 127 110 99Z" />
    <path fill="#9ad6c6" d="M27 151L365 129L373 202L38 221Z" />
    <path fill="#ffefc6" d="M29 145L358 131L365 191L40 211Z" />
    {[64,108,152,196,240,284,328].map((x, i) => <g key={x} transform={`translate(${x} ${(175 - i * 3)})`}>
      <circle {...beat('dot', 190 + i * 300)} r="12" fill={i < 3 ? '#e85f4f' : turquoise} />
    </g>)}
    <g className="shore-echo">
      <path fill="#bc6f48" d="M366 24L318 22L268 28L225 44Q213 57 231 61L273 49Q273 64 290 64Q301 78 328 68L365 71Z" />
      <path d="M273 50L293 45M290 64L308 53" />
    </g>
    <path className="shore-ticks" d="M190 28L202 40M184 56L201 54" />
  </g>;
  if (!choice) return <g strokeWidth="3">
    <path fill="#b0eadc" stroke="none" d="M19 169Q67 88 112 104Q137 46 258 77L344 77L321 114L381 151L362 207L235 199Q85 223 19 169" />
    {[[134,70],[264,70],[78,175],[200,175],[323,175]].map(([x, y], i) =>
      <g key={x} transform={`translate(${x} ${y}) scale(1.25)`}><Crab i={i} raised /></g>)}
    <path stroke={turquoise} strokeWidth="6" d="M57 75L36 67M69 55L52 39M338 78L359 69M330 53L346 35" />
  </g>;
  return <g>
    <path stroke="none" fill="#f9d489" d="M21 79Q56 26 160 58T362 50L379 158L308 187L326 204Q165 189 39 214L53 196L21 180Z" />
    <path fill="#5ecdc7" stroke="none" d="M28 65Q92 8 208 46Q265 67 375 31L331 69Q266 108 149 60Q101 39 28 65" />
    {[59,129,198,268,339].map((x, i) => <g key={x} transform={`translate(${x} ${(i % 2 ? 109 : 91)}) scale(.73) rotate(-8)`}><Crab i={i} raised={false} /></g>)}
    {[0,1].map(k => <g key={k} fill="#b67445" stroke="none">
      {Array.from({ length: 9 }, (_, i) => <path key={i} className="shore-track" style={{ animationDelay: 2280 + i * 205 + k * 150 + 'ms' }}
        transform={`translate(${60 + i * 34} ${151 + k * 34 + (i % 2 ? 5 : -5)}) scale(${k ? 1 : .72} ${i % 2 ? 1 : -1})`}
        d="M-8-5Q-16-1-10 4L-6 4L-6-5ZM-3-6Q13-11 12 2Q11 10 4 6L-3 3Z" />)}
    </g>)}
  </g>;
}

function Stars({ crown }: { crown: boolean }) {
  const points = crown ? [[101,87],[143,57],[200,40],[257,57],[299,87]] : [[78,90],[145,52],[217,105],[274,51],[330,102]];
  return <g>{points.map(([x, y], i) => <g key={x} transform={`translate(${x} ${y}) rotate(${(i - 2) * 9})`}>
    <g {...pop(i)}>
      <circle r="25" fill={gold} opacity=".2" stroke="none" />
      <path fill={gold} d="M0-20L6-7L21-5L10 5L12 19L0 12L-14 19L-11 3L-20-7L-6-8Z" />
      <path stroke="#fff6b2" strokeWidth="3" d="M-8-4L-3-5L0-11" />
    </g>
  </g>)}</g>;
}

function Lamp({ x, y, i }: { x: number; y: number; i: number }) {
  return <g transform={`translate(${x} ${y})`}>
    <path strokeWidth="5" d="M0 0V-17" />
    <g {...pop(i)}>
      <circle cy="-26" r="19" fill="#ffd761" opacity=".3" stroke="none" />
      <path fill="#ffe578" d="M-7-15L-10-33L9-33L7-15Z" />
      <path fill="#638aa2" d="M-12-33L0-42L12-33Z" />
    </g>
  </g>;
}

function PineSlope({ episode, choice }: { episode: number; choice: number }) {
  if (!episode) {
    const lamps = choice ? [[55,83],[100,110],[142,157],[192,187],[251,186],[309,164]] : [[52,139],[107,168],[155,160],[200,138],[246,94],[320,119]];
    return <g>
      <path fill="#8fd3c6" d="M23 58L137 31L258 54L367 30L376 186L262 207L141 188L34 214Z" />
      <path stroke="#509a9d" strokeWidth="3" d="M137 36L141 185M258 58L262 198" />
      <path stroke="#35afbc" strokeWidth="8" d="M40 194Q97 174 129 180T200 153T283 161T365 156" />
      <path stroke="#f1f7d8" strokeWidth="3" d="M45 183L73 174M306 173L340 171" />
      <path fill="none" stroke={cream} strokeWidth="18" d={choice ? 'M52 83Q152 120 148 172Q205 211 330 161' : 'M52 137Q135 218 231 105Q249 83 331 121'} />
      {!choice && <g>
        <path stroke="#ed9a23" strokeWidth="8" d="M108 168Q174 176 232 105Q246 81 319 119" />
        <path fill="#3978ac" d="M209 96Q144 101 115 58Q158 46 183 66L176 74L192 71Z" />
        <path stroke={cream} strokeWidth="3" d="M130 62L220 101" />
        <path fill="#1f8170" d="M326 71L343 39L359 70H352L369 99H324L335 73Z" />
      </g>}
      {lamps.map(([x, y], i) => <Lamp key={x} i={i} x={x} y={y} />)}
      {choice === 1 && <g>
        <path stroke="#397297" strokeDasharray="6 9" d="M70 156Q82 186 118 166Q151 118 187 131Q232 139 246 98" />
        <g transform="translate(25 2)">
          <path fill={cream} d="M188 48L264 59L339 21L322 78L281 119L225 95Z" />
          <path fill="#f3ac59" d="M188 48L248 79L225 95ZM339 21L299 84L322 78ZM245 79L281 119L300 76Z" />
          <path fill="#fffdf1" d="M241 52L272 62L299 42L302 77L275 93L246 82Z" />
          <path fill={gold} d="M265 76L279 75L274 87Z" />
          {[257,286].map(x => <circle key={x} cx={x} cy="69" r="4" fill={ink} />)}
        </g>
      </g>}
    </g>;
  }
  if (!choice) return <g>
    <path fill="#344c86" stroke="none" d="M30 70L71 53L50 34L190 27L172 19L363 29L359 80L381 65L363 190L236 218L74 204L93 190L21 190Z" />
    <path fill="#537ab6" stroke="none" d="M45 177Q99 83 182 151L255 119L349 148L349 193L93 182" />
    <path fill="#1d6466" d="M36 187L56 159H45L64 130L83 159H73L91 174L127 179L140 158L151 180L285 182L304 155H295L318 119L336 149H328L363 191Z" />
    <Stars crown={false} />
    <g transform="translate(179 161) rotate(-25) scale(.69)"><Hand /></g>
    <path stroke="#a2e1f0" d="M95 111L106 132M81 122L91 138" />
  </g>;
  return <g>
    <path fill="#427f96" stroke="none" d="M78 115Q107 75 174 66L291 88L341 141L300 177L326 196L67 204L97 174L59 178Z" />
    <path stroke="#704632" strokeWidth="13" d="M59 207Q160 196 344 212" />
    <path fill="#be7538" d="M145 194Q116 114 157 90Q197 62 243 88Q278 116 255 194Q207 212 145 194Z" />
    <path fill="#ffd28f" d="M154 190L180 148H220L244 193Q208 206 154 190Z" />
    <path fill="#fff3df" d="M200 107C172 66 95 122 200 177C303 121 230 68 200 107Z" />
    <path fill="#e29a36" d="M193 135Q200 128 207 135L199 151Z" />
    {sides.map(s => <g key={s} transform={`translate(200 0) scale(${s} 1)`}>
      <path stroke="#904a34" d="M6 181L9 185M25 174L28 177M48 159L53 169M54 147L57 155" />
      <path stroke="#ffddb1" d="M38 152L43 158M52 131L53 138" />
      <ellipse fill="#753927" cx="24" cy="123" rx="11" ry="13" />
      <circle fill={ink} cx="24" cy="122" r="6" /><circle cx="20" cy="117" r="4" fill="white" stroke="none" />
      <path stroke={gold} strokeWidth="7" d="M16 204V195M24 205V196" />
      <path fill="#58b9a4" d="M105 205Q83 187 95 157Q116 164 105 205Q123 174 154 181Q139 204 105 205Z" />
    </g>)}
    <Stars crown />
  </g>;
}

export function ShoreSketches({ id, episode, choice, berry }: { id: string; episode: number; choice: number; berry?:boolean }) {
  const Scene = id === 'home' ? Harbor : id === 'reef' ? Reef : PineSlope;
  return <g fill="none" stroke={ink} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
    <Scene episode={episode} choice={choice} berry={berry} />
  </g>;
}
