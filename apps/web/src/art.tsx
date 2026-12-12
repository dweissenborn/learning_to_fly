import crew from './flight/crew.webp';
// Guides and the original island geometry shared by journey, rewards and the paintings.
import { createContext, useContext, useId, type ReactNode } from 'react';
import type { GuideId } from './db';

// ---------------------------------------------------------------- guides
export type Mood = 'idle' | 'think' | 'happy';
export const GUIDES: Record<GuideId, { name: string; blurb: string; color: string }> = {
  bolt: { name: 'Bolt', blurb: 'A robot who likes facts, maps and machines.', color: '#5f9fb6' },
  rook: { name: 'Rook', blurb: 'A raven who collects words and loves to fly.', color: '#3b4152' },
  moss: { name: 'Moss', blurb: 'A stone giant who likes building things.', color: '#7f8a7a' },
};

function eyes(mood: Mood, l: [number, number], r: [number, number], color: string, size = 5) {
  if (mood === 'happy')
    return <g stroke={color} strokeWidth="3.2" fill="none" strokeLinecap="round">
      <path d={`M${l[0] - size} ${l[1] + 1} Q${l[0]} ${l[1] - size - 2} ${l[0] + size} ${l[1] + 1}`} />
      <path d={`M${r[0] - size} ${r[1] + 1} Q${r[0]} ${r[1] - size - 2} ${r[0] + size} ${r[1] + 1}`} />
    </g>;
  const dy = mood === 'think' ? -3 : 0, dx = mood === 'think' ? 2 : 0;
  return <g className="blink moves" fill={color}>
    <circle cx={l[0] + dx} cy={l[1] + dy} r={size} /><circle cx={r[0] + dx} cy={r[1] + dy} r={size} />
  </g>;
}

/** The flight gear his guide has earned, by GEAR id. The app shell provides it, so every guide on screen wears it. */
export const GearContext = createContext<readonly string[]>([]);

/** Where gear sits on each guide, in the guides' 100 x 100 drawing. */
const FIT: Record<GuideId, { top: number; headW: number; ears: [number, number]; earY: number; neckY: number; neckW: number; bodyY: number; bodyW: number; bottom: number; vest?: string }> = {
  bolt: { top: 18, headW: 58, ears: [18, 82], earY: 42, neckY: 69, neckW: 40, bodyY: 70, bodyW: 38, bottom: 94 },
  rook: { top: 17, headW: 44, ears: [30, 70], earY: 38, neckY: 57, neckW: 40, bodyY: 62, bodyW: 46, bottom: 90, vest: 'M26 68 Q26 92 50 92 Q74 92 74 68 Q74 61 66 61 L34 61 Q26 61 26 68 Z' },
  moss: { top: 23, headW: 60, ears: [21, 79], earY: 46, neckY: 71, neckW: 58, bodyY: 74, bodyW: 58, bottom: 94 },
};

function gearArt(id: GuideId, has: (g: string) => boolean) {
  const f = FIT[id], cx = 50, w = f.headW;
  return <g className="gear">
    {has('jacket') && <g>
      {f.vest ? <path d={f.vest} fill="#8b5a2b" stroke="#5e3b1b" strokeWidth="2" />
        : <rect x={cx - f.bodyW / 2} y={f.bodyY} width={f.bodyW} height={f.bottom - f.bodyY} rx="9" fill="#8b5a2b" stroke="#5e3b1b" strokeWidth="2" />}
      <path d={`M${cx - 9} ${f.bodyY} L${cx} ${f.bodyY + 10} L${cx + 9} ${f.bodyY} Z`} fill="#f2e6cf" />
      <line x1={cx} y1={f.bodyY + 10} x2={cx} y2={f.bottom - 3} stroke="#d9b36c" strokeWidth="1.6" />
    </g>}
    {has('backpack') && <g>
      <rect x={cx - f.bodyW / 2 - 8} y={f.bodyY + 2} width="10" height="19" rx="3.5" fill="#d0743a" stroke="#8f4a1e" strokeWidth="1.6" />
      <g stroke="#5a3a20" strokeWidth="3.4" strokeLinecap="round"><line x1={cx - f.bodyW * 0.28} y1={f.bodyY + 1} x2={cx - f.bodyW * 0.28} y2={f.bottom - 3} /><line x1={cx + f.bodyW * 0.28} y1={f.bodyY + 1} x2={cx + f.bodyW * 0.28} y2={f.bottom - 3} /></g>
    </g>}
    {has('wings') && <g transform={`translate(${cx + f.bodyW * 0.14} ${f.bodyY + 9})`}>
      <path d="M0 0 Q-6 -4 -12 -1 Q-7 1 -1 2 Z M0 0 Q6 -4 12 -1 Q7 1 1 2 Z" fill="#f5c542" stroke="#a67c00" strokeWidth="0.8" />
      <circle r="2.4" fill="#f5c542" stroke="#a67c00" strokeWidth="0.8" />
    </g>}
    {has('scarf') && <g>
      <rect x={cx - f.neckW / 2} y={f.neckY - 3.5} width={f.neckW} height="7" rx="3.5" fill="#d64545" stroke="#9e2c2c" strokeWidth="1.2" />
      <path d={`M${cx + f.neckW / 2 - 11} ${f.neckY + 2} q 5 9 -1 17 l 7 -1 q 4 -9 0 -16 z`} fill="#c43c3c" stroke="#9e2c2c" strokeWidth="1.2" />
    </g>}
    {has('cap') && <g>
      <path d={`M${cx - w / 2} ${f.top + 7} Q${cx - w / 2} ${f.top - 13} ${cx} ${f.top - 13} Q${cx + w / 2} ${f.top - 13} ${cx + w / 2} ${f.top + 7} Z`} fill="#7a4a2a" stroke="#4e2f19" strokeWidth="2" />
      <path d={`M${cx} ${f.top - 13} L${cx} ${f.top + 5}`} stroke="#4e2f19" strokeWidth="1.4" />
    </g>}
    {has('goggles') && <g>
      <line x1={cx - w / 2} y1={f.top} x2={cx + w / 2} y2={f.top} stroke="#3a3a3a" strokeWidth="2.4" />
      <circle cx={cx - 9} cy={f.top - 1} r="6.2" fill="#a8e0ff" stroke="#333" strokeWidth="2.2" />
      <circle cx={cx + 9} cy={f.top - 1} r="6.2" fill="#a8e0ff" stroke="#333" strokeWidth="2.2" />
      <circle cx={cx - 11} cy={f.top - 3} r="1.6" fill="#fff" /><circle cx={cx + 7} cy={f.top - 3} r="1.6" fill="#fff" />
    </g>}
    {has('headset') && <g>
      <path d={`M${f.ears[0]} ${f.earY - 6} Q${cx} ${f.top - 30} ${f.ears[1]} ${f.earY - 6}`} stroke="#2b2b2b" strokeWidth="3.2" fill="none" />
      <rect x={f.ears[0] - 5} y={f.earY - 9} width="10" height="15" rx="4" fill="#2b2b2b" /><rect x={f.ears[1] - 5} y={f.earY - 9} width="10" height="15" rx="4" fill="#2b2b2b" />
      <path d={`M${f.ears[0]} ${f.earY + 5} Q${f.ears[0] + 2} ${f.earY + 16} ${f.ears[0] + 14} ${f.earY + 15}`} stroke="#2b2b2b" strokeWidth="2" fill="none" />
      <circle cx={f.ears[0] + 15} cy={f.earY + 15} r="2.4" fill="#2b2b2b" />
    </g>}
  </g>;
}

// One transparent crew sheet. Keep the line drawings for calm and high contrast,
// and draw the same earned equipment over either version of each guide.
const portrait = { bolt: '0 0 675 724', rook: '674 0 776 724', moss: '1451 0 721 724' };

export function Guide({ id, mood = 'idle', size = 84, label, gear }: { id: GuideId; mood?: Mood; size?: number; label?: boolean; gear?: readonly string[] }) {
  const earned = useContext(GearContext);
  const worn = gear ?? earned;
  const has = (g: string) => worn.includes(g);
  const glow = useId();
  const art: Record<GuideId, ReactNode> = {
    bolt: <>
      <line x1="50" y1="19" x2="50" y2="8" stroke="#4d6f7d" strokeWidth="3" />
      <circle cx="50" cy="7" r="5" fill={mood === 'think' ? '#ffd166' : '#f4a259'} />
      <rect x="14" y="34" width="8" height="16" rx="3" fill="#4d7f92" /><rect x="78" y="34" width="8" height="16" rx="3" fill="#4d7f92" />
      <rect x="20" y="18" width="60" height="50" rx="16" fill="#8fc1d3" stroke="#4d7f92" strokeWidth="2.5" />
      <rect x="28" y="27" width="44" height="31" rx="9" fill="#1f2d3d" />
      {eyes(mood, [40, 42], [60, 42], '#7ff3e1')}
      {mood !== 'think' && <path d="M44 51 Q50 55 56 51" stroke="#7ff3e1" strokeWidth="2.5" fill="none" strokeLinecap="round" />}
      {mood === 'think' && <g fill="#7ff3e1"><circle cx="45" cy="52" r="1.6" /><circle cx="50" cy="52" r="1.6" /><circle cx="55" cy="52" r="1.6" /></g>}
      <rect x="31" y="70" width="38" height="24" rx="9" fill="#6fa6ba" stroke="#4d7f92" strokeWidth="2.5" />
      <circle cx="50" cy="82" r="5" fill={mood === 'happy' ? '#9be37c' : '#ffd166'} />
    </>,
    rook: <>
      <ellipse cx="50" cy="66" rx="27" ry="27" fill="#2b2f3a" />
      <path d="M30 60 Q24 80 40 90 L36 70 Z" fill="#3c4357" />
      <circle cx="50" cy="38" r="21" fill="#323848" />
      <path d="M36 28 Q46 20 58 24" stroke="#5c78b8" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M31 54 Q50 62 69 54 L66 61 Q50 68 34 61 Z" fill="#e8913a" />
      <path d="M50 42 L71 47 L50 52 Z" fill="#8b8f9c" /><path d="M50 42 L71 47 L50 47 Z" fill="#b3b7c2" />
      {eyes(mood, [41, 35], [58, 34], '#f4f1e8', 4.5)}
      {mood !== 'happy' && <g fill="#1b1e26"><circle cx={mood === 'think' ? 43 : 42} cy={mood === 'think' ? 32 : 35} r="2.2" /><circle cx={mood === 'think' ? 60 : 59} cy={mood === 'think' ? 31 : 34} r="2.2" /></g>}
      <g stroke="#e8913a" strokeWidth="3" strokeLinecap="round"><line x1="44" y1="92" x2="42" y2="98" /><line x1="56" y1="92" x2="58" y2="98" /></g>
    </>,
    moss: <>
      <rect x="10" y="48" width="14" height="30" rx="6" fill="#737b70" /><rect x="76" y="48" width="14" height="30" rx="6" fill="#737b70" />
      <rect x="20" y="24" width="60" height="70" rx="14" fill="#949c90" stroke="#6b7368" strokeWidth="2.5" />
      <path d="M20 40 Q20 22 36 22 L64 22 Q80 22 80 40 Q72 34 64 38 Q56 30 48 37 Q40 31 32 38 Q26 34 20 40 Z" fill="#79b05f" />
      <path d="M50 22 Q46 10 38 9 Q44 16 50 22 Q54 12 62 11 Q56 16 50 22" fill="#8cc56f" />
      <path d="M30 70 L38 76 M64 64 L70 72 L66 80" stroke="#6b7368" strokeWidth="2" fill="none" />
      {eyes(mood, [38, 52], [62, 52], '#ffcf5c', 5.5)}
      {mood === 'happy' && <path d="M42 64 Q50 70 58 64" stroke="#4d544b" strokeWidth="3" fill="none" strokeLinecap="round" />}
    </>,
  };
  return <span className="guide" data-mood={mood} title={label ? GUIDES[id].name : undefined}>
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`${GUIDES[id].name}, your guide${worn.length ? ', in flight gear' : ''}`} className={mood === 'happy' ? 'bob moves' : undefined} overflow="visible">
      {has('ready') && <g className="ready-glow" aria-hidden><circle cx="50" cy="52" r="48" fill={`url(#${glow})`} /><defs><radialGradient id={glow}><stop offset="55%" stopColor="#ffd166" stopOpacity="0.45" /><stop offset="100%" stopColor="#ffd166" stopOpacity="0" /></radialGradient></defs></g>}
      <g className="guide-line">{art[id]}</g>
      <g className="guide-colour">
        <svg width="100" height="100" viewBox={portrait[id]} overflow="hidden">
          <image href={crew} width="2172" height="724" />
        </svg>
        {mood === 'think' && <g className="thinking">
          <circle cx="89" cy="12" r="14" fill="#fff7da" stroke="#173755" strokeWidth="3" />
          <path d="M84 9a5 5 0 1 1 8 3l-3 2v1m0 4v.2" fill="none" stroke="#173755" strokeWidth="3" strokeLinecap="round" />
        </g>}
      </g>
      {worn.length > 0 && gearArt(id, has)}
    </svg>
  </span>;
}

export function BrandMark() {
  return <svg viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="32" r="30" fill="#2f7fb0" />
    <path d="M8 44 Q32 36 56 44 L56 52 Q32 62 8 52 Z" fill="#f2dfae" />
    <path d="M12 46 L21 28 L30 46 Z" fill="#b9b3db" /><path d="M21 28 L24 34 L18 34 Z" fill="#fff" />
    <circle cx="40" cy="44" r="5" fill="#6fae5a" />
    <Plane x={40} y={20} s={0.24} rot={-14} />
  </svg>;
}

/** The Kookaburra: Captain Ada's small red plane, side view, facing right. */
export function Plane({ x = 0, y = 0, s = 1, rot = 0 }: { x?: number; y?: number; s?: number; rot?: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-46 -4 L-52 -28 L-40 -28 L-30 -4 Z" fill="#b8322f" />
    <path d="M-48 -6 Q-40 -12 10 -12 Q40 -12 48 0 Q40 10 10 10 L-40 6 Q-50 2 -48 -6 Z" fill="#d64545" />
    <path d="M-44 1 L42 1" stroke="#fff" strokeWidth="2.5" />
    <rect x="6" y="-9" width="13" height="7" rx="2" fill="#bfe3f5" /><rect x="22" y="-8" width="10" height="6" rx="2" fill="#bfe3f5" />
    <rect x="-12" y="-17" width="42" height="5" rx="2.5" fill="#a52a2a" />
    <rect x="-52" y="-6" width="18" height="4" rx="2" fill="#a52a2a" />
    <ellipse cx="49" cy="0" rx="2" ry="15" fill="#555" opacity="0.7" />
    <line x1="8" y1="10" x2="8" y2="17" stroke="#444" strokeWidth="2.5" /><circle cx="8" cy="19" r="4.5" fill="#333" />
  </g>;
}

/** A koala sitting up: gray fur, round fluffy ears, a big dark nose. */
export function Koala({ x = 0, y = 0, s = 1, sleepy = false }: { x?: number; y?: number; s?: number; sleepy?: boolean }) {
  return <g transform={`translate(${x} ${y}) scale(${s})`}>
    <ellipse cx="0" cy="16" rx="20" ry="22" fill="#9aa1aa" />
    <ellipse cx="0" cy="20" rx="11" ry="14" fill="#e9e5df" />
    <path d="M-17 6 q-8 8 -5 18 M17 6 q8 8 5 18" stroke="#8d949d" strokeWidth="7" strokeLinecap="round" fill="none" />
    <circle cx="-17" cy="-20" r="11" fill="#9aa1aa" /><circle cx="17" cy="-20" r="11" fill="#9aa1aa" />
    <circle cx="-17" cy="-20" r="6.5" fill="#efe9e2" /><circle cx="17" cy="-20" r="6.5" fill="#efe9e2" />
    <circle cx="0" cy="-8" r="18" fill="#a7adb5" />
    {sleepy
      ? <path d="M-11 -12 q3 3 6 0 M5 -12 q3 3 6 0" stroke="#222" strokeWidth="2" fill="none" strokeLinecap="round" />
      : <g fill="#222"><circle cx="-8" cy="-12" r="2.6" /><circle cx="8" cy="-12" r="2.6" /></g>}
    <ellipse cx="0" cy="-3" rx="5.5" ry="7.5" fill="#33363d" />
  </g>;
}

// ---------------------------------------------------------------- pieces the learner can add
export interface Piece {
  id: string; name: string; region: 'functional' | 'narrative' | 'philosophical'; topic?: string; beach?: boolean;
  /** A souvenir: offered once the journey reaches this stop. */
  stop?: string;
}
export const PIECES: Piece[] = [
  { id: 'house', name: 'Cottage', region: 'functional' },
  { id: 'bakery', name: 'Bakery', region: 'functional', topic: 'food' },
  { id: 'busstop', name: 'Bus stop', region: 'functional', topic: 'transport' },
  { id: 'clocktower', name: 'Clock tower', region: 'functional' },
  { id: 'windmill', name: 'Windmill', region: 'functional' },
  { id: 'train', name: 'Steam train', region: 'functional', topic: 'transport' },
  { id: 'market', name: 'Market stall', region: 'functional', topic: 'food' },
  { id: 'fountain', name: 'Fountain', region: 'functional' },
  { id: 'weather', name: 'Weather station', region: 'functional', topic: 'weather' },
  { id: 'arcade', name: 'Arcade', region: 'functional', topic: 'games' },
  { id: 'goal', name: 'Football pitch', region: 'functional', topic: 'sports' },
  { id: 'robot', name: 'Robot statue', region: 'functional', topic: 'robots' },
  { id: 'rocket', name: 'Rocket', region: 'functional', topic: 'space' },
  { id: 'bandstand', name: 'Bandstand', region: 'functional', topic: 'music' },
  { id: 'boat', name: 'Sailboat', region: 'functional', topic: 'ocean', beach: true },
  { id: 'oak', name: 'Old oak', region: 'narrative' },
  { id: 'pine', name: 'Pine trees', region: 'narrative' },
  { id: 'tent', name: 'Camp tent', region: 'narrative', topic: 'nature' },
  { id: 'campfire', name: 'Campfire', region: 'narrative' },
  { id: 'cabin', name: 'Log cabin', region: 'narrative' },
  { id: 'well', name: 'Wishing well', region: 'narrative' },
  { id: 'treehouse', name: 'Treehouse', region: 'narrative' },
  { id: 'stones', name: 'Stone circle', region: 'narrative' },
  { id: 'garden', name: 'Flower garden', region: 'narrative', topic: 'nature' },
  { id: 'dino', name: 'Dinosaur statue', region: 'narrative', topic: 'dinosaurs' },
  { id: 'mine', name: 'Crystal mine', region: 'narrative', topic: 'mining' },
  { id: 'doghouse', name: 'Dog house', region: 'narrative', topic: 'animals' },
  { id: 'lantern', name: 'Peak lantern', region: 'philosophical' },
  { id: 'bench', name: 'Thinking bench', region: 'philosophical' },
  { id: 'telescope', name: 'Telescope', region: 'philosophical', topic: 'space' },
  { id: 'flag', name: 'Summit flag', region: 'philosophical' },
  // Souvenirs from the journey.
  { id: 'seal', name: 'Seal rock', region: 'functional', topic: 'animals', stop: 'gull' },
  { id: 'kite', name: 'Windsock and kite', region: 'functional', topic: 'weather', stop: 'cape' },
  { id: 'plane', name: 'The Kookaburra', region: 'functional', topic: 'transport', stop: 'airfield' },
  // LTF-20: souvenirs from the themed islands.
  { id: 'ammonite', name: 'Ammonite fossil', region: 'narrative', topic: 'dinosaurs', stop: 'fossil' },
  { id: 'turtle', name: 'Sea turtle', region: 'functional', topic: 'ocean', beach: true, stop: 'reef' },
  { id: 'dome', name: 'Observatory dome', region: 'narrative', topic: 'space', stop: 'star' },
  { id: 'signal', name: 'Railway signal', region: 'functional', topic: 'transport', stop: 'rail' },
  // LTF-30: souvenirs from the koala keeper arc.
  { id: 'sapling', name: 'Eucalyptus sapling', region: 'narrative', topic: 'nature', stop: 'nursery' },
  { id: 'scale', name: "Keeper's scale", region: 'functional', topic: 'animals', stop: 'keeper' },
  { id: 'vetbag', name: "Vet's bag", region: 'functional', topic: 'animals', stop: 'clinic' },
  { id: 'viewpath', name: 'Viewing path', region: 'narrative', topic: 'nature', stop: 'habitat' },
  { id: 'koalasign', name: 'Koala sign', region: 'functional', topic: 'animals', stop: 'opening' },
  { id: 'koala', name: 'Koala tree', region: 'narrative', topic: 'animals', stop: 'australia' },
];
export const pieceById = new Map(PIECES.map((p) => [p.id, p]));

// ---------------------------------------------------------------- the island
export type Region = 'town' | 'forest' | 'peaks' | 'beach';
export interface Tile { r: number; c: number; region: Region; z: number }
const N = 11;
const noise = (r: number, c: number) => { const s = Math.sin(r * 12.9898 + c * 78.233) * 43758.5453; return s - Math.floor(s); };
export const TILES: Tile[] = (() => {
  const out: Tile[] = [];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const h = c - r, d = r + c;
    const e = (h / 6.6) ** 2 + ((d - 10) / 7.6) ** 2;
    if (e > 1) continue;
    const region: Region = d <= 7 ? 'peaks' : d >= 16 || (e > 0.78 && d >= 12) ? 'beach' : h <= 0 ? 'town' : 'forest';
    const z = region === 'peaks' ? Math.max(0.8, 3.3 - (d - 3) * 0.45 - Math.abs(h) * 0.35) : region === 'beach' ? 0.25 : 0.5;
    out.push({ r, c, region, z: Math.round(z * 4) / 4 });
  }
  return out;
})();
export const PATHS: Record<'functional' | 'narrative' | 'philosophical', [number, number][]> = {
  functional: [[9, 6], [8, 5], [8, 4], [7, 3], [6, 3], [5, 3]],
  narrative: [[6, 9], [5, 8], [4, 8], [3, 7], [3, 6], [3, 5]],
  philosophical: [[4, 3], [3, 3], [3, 2], [2, 2], [2, 1], [1, 2]],
};
const LANDMARKS: { r: number; c: number; kind: 'lighthouse' | 'bigoak' | 'observatory' | 'bakery' }[] = [
  { r: 10, c: 6, kind: 'lighthouse' }, { r: 2, c: 6, kind: 'bigoak' }, { r: 2, c: 3, kind: 'observatory' }, { r: 7, c: 6, kind: 'bakery' },
];
const reserved = new Set([...Object.values(PATHS).flat().map(([r, c]) => `${r},${c}`), ...LANDMARKS.map((l) => `${l.r},${l.c}`)]);

export interface Placed { piece: string; x: number; y: number; id: string; ts: number; island: string }
/** Where a piece can go: not on a path, a landmark or mark, another piece, a closed place, or Home Island's closed peaks. */
export function freeTiles(placed: Placed[], peaksOpen: boolean, beach?: boolean, island: IslandDef = ISLANDS.home, st?: IslandState) {
  const used = new Set(settle(placed, island).map((p) => `${p.y},${p.x}`));
  const res = reservedOn(island);
  const closed = new Set(placesOf(island, st).filter((p) => !p.open).flatMap((p) => spotsAround(island, p.at)));
  return islandTiles(island).filter((t) => !res.has(`${t.r},${t.c}`) && !used.has(`${t.r},${t.c}`) && !closed.has(`${t.r},${t.c}`) && (peaksOpen || island.land.length > 0 || t.region !== 'peaks') && (beach ? t.region === 'beach' : t.region !== 'beach'));
}

// ---------------------------------------------------------------- an island at each stop (LTF-36, LTF-45 to LTF-48)
// Home Island keeps his three lantern paths. Every other island is its own place: its own land and heights (LTF-48), its
// own names for its three parts (LTF-45), a quest of its own length and kinds of step, shown as numbered stones on its map
// (LTF-46), and a keepsake to take home when the quest is done (LTF-47). One place waits for a lantern, for later.
export interface Step {
  /** What he does, in the island's story. */
  text: string;
  /** Finished sessions it takes; 1 when left out. */
  sessions?: number;
  /** Said after a session that did part of it. */
  then?: string;
  /** Or a thing from the island he builds: done once it stands on this island. */
  build?: string;
  /** The place it opens. Where the place and the step's stone sit is marked on the island's land. */
  place?: { name: string; look: string };
}
export interface IslandDef {
  id: string; name: string;
  /** LTF-48: the land, row by row: '.' sea, 'b' beach, 't' town, 'f' green, 'p' high ground, 'P' its tops. Marks: 'L'
   * where he comes ashore, '1' to '5' each step's stone, 'A' to 'E' the place step 1 to 5 opens, 'G' the place that waits
   * for a lantern. Home Island has none: it keeps its own. */
  land: string[];
  /** LTF-45: its names for its three parts. */
  names: Record<'town' | 'forest' | 'peaks', string>;
  /** What stands where he comes ashore. */
  arrival?: string;
  steps: Step[];
  /** The place that waits for a lantern, so he can come back for it. */
  later?: { name: string; look: string; gate: { strand: 'functional' | 'narrative'; step: number } };
  /** LTF-47: what he takes home when the quest is done. */
  keepsake?: { icon: string; name: string };
  /** Things to build that belong here, offered first while he is on this island. */
  pieces: string[];
}

export const ISLANDS: Record<string, IslandDef> = {
  home: { id: 'home', name: 'Home Island', land: [], names: { town: 'Harbor Town', forest: 'Story Woods', peaks: 'Lantern Peaks' }, steps: [], pieces: [] },
  gull: { id: 'gull', name: 'Gull Island', arrival: 'pier',
    names: { town: 'Ferry Dock', forest: 'Gull Meadow', peaks: 'Lookout Rocks' },
    land: [
      '...........',
      '.....bb....',
      '....bPpb...',
      '...bpPpfb..',
      '..bCppffBb.',
      '..b3fpf2fb.',
      '.bttfff1Ab.',
      '.bGtttftb..',
      '..btt4ttb..',
      '...bbLbb...',
      '...........'],
    steps: [
      { text: 'Count the gull nests with Ranger Jo, who looks after the birds.', place: { name: 'The gull nests', look: 'nest' } },
      { text: 'Watch the seals from far away, so they can rest.', place: { name: 'Seal Rocks', look: 'seal' } },
      { text: 'Find a crab in the rock pools.', place: { name: 'The rock pools', look: 'pool' } },
      { text: 'Build a sailboat for the ferry dock.', build: 'boat' },
    ],
    later: { name: 'The ranger hut', look: 'cabin', gate: { strand: 'functional', step: 2 } },
    keepsake: { icon: '🪶', name: 'a gull feather' }, pieces: ['seal', 'boat', 'telescope'] },
  cape: { id: 'cape', name: 'Windy Cape', arrival: 'busstop',
    names: { town: 'Cape Village', forest: 'Long Grass', peaks: 'The Cliffs' },
    land: [
      '...........',
      '...........',
      '......bbb..',
      '....bbpPPb.',
      '..bbffp3Cb.',
      '.bfffAfppb.',
      'bttt1ffbb..',
      'bGt2Bfb....',
      '.bttttb....',
      '..bbLbb....',
      '...........'],
    steps: [
      { text: 'Help fly a kite in the strong wind.', sessions: 2, then: 'The wind dropped. Next session, try the kite again.', place: { name: 'The kite field', look: 'kite' } },
      { text: 'Watch the windmill turn in the wind.', place: { name: 'The windmill', look: 'windmill' } },
      { text: 'Walk the cliff path, far from the edge.', place: { name: 'The cliff path', look: 'flag' } },
    ],
    later: { name: 'The weather station', look: 'weather', gate: { strand: 'narrative', step: 2 } },
    keepsake: { icon: '🪁', name: 'a small kite' }, pieces: ['kite', 'windmill', 'weather'] },
  fossil: { id: 'fossil', name: 'Fossil Bay', arrival: 'pier',
    names: { town: 'Bay Village', forest: 'Fern Gully', peaks: 'Rock Layers' },
    land: [
      '...........',
      '..bPPPPb...',
      '.bpPPPPpb..',
      'bfpppppfAb.',
      'bff2Bff1fb.',
      'bttfffftfb.',
      'btG...ttfb.',
      'btb...tt4b.',
      '.bC3..btbb.',
      '..bbLbbb...',
      '...........'],
    steps: [
      { text: 'Help Dr. Bell brush the sand off a bone.', sessions: 2, then: 'The bone is big. Next session, brush some more.', place: { name: 'The dig', look: 'dig' } },
      { text: 'Help wrap the bone in a plaster jacket.', place: { name: 'The plaster tent', look: 'tent' } },
      { text: 'Find an ammonite shell in the rocks.', place: { name: 'Ammonite Beach', look: 'ammonite' } },
      { text: 'Help Dr. Bell label the bone for the museum.' },
    ],
    later: { name: 'The dinosaur garden', look: 'dino', gate: { strand: 'narrative', step: 3 } },
    keepsake: { icon: '🐚', name: 'a fossil shell' }, pieces: ['ammonite', 'dino', 'mine'] },
  reef: { id: 'reef', name: 'Reef Island', arrival: 'pier',
    names: { town: 'Reef Village', forest: 'Palm Grove', peaks: 'Lookout Dune' },
    land: [
      '...........',
      '....bbbb...',
      '..bbfPfbb..',
      '.bff5bbffb.',
      '.bfb...bAb.',
      'bGfb...b1b.',
      'btfB...btb.',
      '.bt2b.bCb..',
      '.bttbbb3b..',
      '..bt4tLb...',
      '....bbb....'],
    steps: [
      { text: 'Find a sea star in the tide pools with Mari.', place: { name: 'The tide pools', look: 'pool' } },
      { text: 'Look for a clownfish through the glass floor.', place: { name: 'The glass-floor boat', look: 'boat' } },
      { text: 'Help Mari mark where the turtles laid their eggs.', place: { name: 'Turtle Beach', look: 'turtle' } },
      { text: 'Help Mari pick up trash on the beach.' },
      { text: 'Help Mari count the parrotfish on the reef.' },
    ],
    later: { name: 'The lagoon hut', look: 'cabin', gate: { strand: 'functional', step: 3 } },
    keepsake: { icon: '🐢', name: "Mari's turtle badge" }, pieces: ['turtle', 'boat', 'garden'] },
  star: { id: 'star', name: 'Star Point', arrival: 'pier',
    names: { town: 'Point Village', forest: 'Pine Slope', peaks: 'Star Hill' },
    land: [
      '...........',
      '...bpb.....',
      '..bpPPpb...',
      '..bpPCPpb..',
      '.bfpp3ppfb.',
      '.bff2Bfffb.',
      '.btttfffb..',
      '.bGt1Atfb..',
      '..bttttb...',
      '...bbLb....',
      '...........'],
    steps: [
      { text: 'Watch the weather balloon go up at 6 AM.', place: { name: 'The balloon field', look: 'weather' } },
      { text: 'Look at the Moon through the telescope.', place: { name: 'The telescope', look: 'telescope' } },
      { text: 'Help Dr. Amal open the roof of the dome on a clear night.', sessions: 2, then: 'The first night was cloudy. Next session, try again.', place: { name: 'The dome', look: 'dome' } },
    ],
    later: { name: 'The rocket garden', look: 'rocket', gate: { strand: 'narrative', step: 4 } },
    keepsake: { icon: '⭐', name: 'a star chart' }, pieces: ['dome', 'telescope', 'rocket'] },
  rail: { id: 'rail', name: 'Rail Coast', arrival: 'pier',
    names: { town: 'Station Town', forest: 'Green Fields', peaks: 'Tunnel Hill' },
    land: [
      '...........',
      '......bbb..',
      '.....bpP5b.',
      '....btpp4b.',
      '...btttDb..',
      '..bt3Btb...',
      '.btt2fb....',
      '.bftA1b....',
      '.bGttb.....',
      '..bLbb.....',
      '...........'],
    steps: [
      { text: 'Help Mr. Haddad pull the signal lever.', place: { name: 'The signal box', look: 'signal' } },
      { text: 'Check the clock before the train comes in.', place: { name: 'The platform', look: 'clocktower' } },
      { text: 'Build a bus stop by the station.', build: 'busstop' },
      { text: 'Find Home Island on the big map.', place: { name: 'The map room', look: 'house' } },
      { text: 'Ride the train to the end of the line.' },
    ],
    later: { name: 'The engine shed', look: 'train', gate: { strand: 'functional', step: 4 } },
    keepsake: { icon: '🎫', name: 'a train ticket' }, pieces: ['signal', 'train', 'busstop'] },
  airfield: { id: 'airfield', name: 'Cloud Hill', arrival: 'plane',
    names: { town: 'The Runway', forest: 'Hill Meadow', peaks: 'Cloud Top' },
    land: [
      '...........',
      '...bffb....',
      '..bfpPpfb..',
      '.bfpGPppfb.',
      '.bfpp4pptb.',
      '.bttttttttb',
      '.bA1ttt2Bb.',
      '.bffftC3fb.',
      '..bfffffb..',
      '...bbLbb...',
      '...........'],
    steps: [
      { text: 'Help Captain Ada open the hangar doors.', place: { name: 'The hangar', look: 'hangar' } },
      { text: 'Check the windsock to see which way the wind blows.', place: { name: 'The windsock', look: 'kite' } },
      { text: 'Hand Captain Ada the tools to fix the plane.', sessions: 2, then: 'The plane needs one more fix. Next session, finish the job.', place: { name: 'The workshop', look: 'house' } },
      { text: 'Build a weather station so pilots know the wind.', build: 'weather' },
    ],
    later: { name: 'The lookout', look: 'telescope', gate: { strand: 'narrative', step: 4 } },
    keepsake: { icon: '✈️', name: "a pilot's badge" }, pieces: ['plane', 'weather', 'rocket'] },
  australia: { id: 'australia', name: 'Australia', arrival: 'plane',
    names: { town: 'Bluegum Town', forest: 'Gum Forest', peaks: 'Red Rock' },
    land: [
      '....bb.....',
      '..bffffb...',
      '.bfffBffb..',
      'bfff2ffpfb.',
      'bttfffPPpfb',
      'bttt3pPPpfb',
      'bGtttppp4Db',
      '.btA1tttffb',
      '.bbtttttfb.',
      '..bbbLbbb..',
      '...........'],
    steps: [
      { text: 'Help Ranger Tess plant a young gum tree.', place: { name: 'The young gum trees', look: 'garden' } },
      { text: 'Find Gumnut asleep in a tree.', place: { name: 'The koala walk', look: 'koala' } },
      { text: 'Put up a camp tent for the night walk.', build: 'tent' },
      { text: 'Have a picnic with Ranger Tess by the creek.', place: { name: 'The picnic spot', look: 'bench' } },
    ],
    later: { name: "The keeper's hut", look: 'cabin', gate: { strand: 'functional', step: 5 } },
    keepsake: { icon: '🍃', name: 'a gum leaf' }, pieces: ['koala', 'garden', 'tent'] },
};
/** The island for a journey stop. The take-off is still Cloud Hill; anything unknown is Home Island. */
export const islandOf = (stop: string) => (stop === 'takeoff' ? 'airfield' : ISLANDS[stop] ? stop : 'home');

// LTF-48: an island's land, read once from its rows.
const HEIGHT: Record<string, number> = { b: 0.25, t: 0.5, f: 0.75, p: 1.5, P: 2.75 };
const GROUND: Record<string, Region> = { b: 'beach', t: 'town', f: 'forest', p: 'peaks', P: 'peaks' };
export interface Layout { tiles: Tile[]; landing?: string; stones: string[]; places: Map<number | 'later', string>; high: Set<string> }
const layouts = new Map<string, Layout>();
export function layoutOf(def: IslandDef): Layout {
  if (!def.land.length) return { tiles: TILES, stones: [], places: new Map(), high: new Set() };
  if (!layouts.has(def.id)) {
    const ch = (r: number, c: number) => def.land[r]?.[c] ?? '.';
    const out: Layout = { tiles: [], stones: [], places: new Map(), high: new Set() };
    for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
      const k = `${r},${c}`, m = ch(r, c);
      if (m === '.') continue;
      if (m >= '1' && m <= '5') out.stones[+m - 1] = k;
      else if (m >= 'A' && m <= 'E') out.places.set(m.charCodeAt(0) - 65, k);
      else if (m === 'G') out.places.set('later', k);
      else if (m === 'L') out.landing = k;
      if (m === 'P') out.high.add(k);
      // A mark stands on the ground most of its neighbours have (the landing on the beach).
      const near = [ch(r - 1, c), ch(r + 1, c), ch(r, c - 1), ch(r, c + 1)];
      const g = m === 'L' ? 'b' : GROUND[m] ? m : [...'tfbpP'].sort((x, y) => near.filter((n) => n === y).length - near.filter((n) => n === x).length)[0];
      out.tiles.push({ r, c, region: GROUND[g], z: HEIGHT[g] });
    }
    layouts.set(def.id, out);
  }
  return layouts.get(def.id)!;
}
export const islandTiles = (def: IslandDef) => layoutOf(def).tiles;

type Lit = Record<'functional' | 'narrative' | 'philosophical', boolean[]>;
export interface IslandState { done: boolean[]; count: number[]; later: boolean }
/** LTF-46: the quest's steps take finished sessions in order, or a thing he builds there; all of them are done once he
 * has sailed on. The place that waits for a lantern opens with it. */
export function questState(def: IslandDef, o: { sessions: number; left: boolean; built: ReadonlySet<string>; lit: Lit }): IslandState {
  let spare = o.sessions;
  const count = def.steps.map((s) => { if (s.build) return 0; const n = Math.min(spare, s.sessions ?? 1); spare -= n; return n; });
  return {
    done: def.steps.map((s, i) => o.left || (s.build ? o.built.has(s.build) : count[i] >= (s.sessions ?? 1))),
    count,
    later: !!def.later && !!o.lit[def.later.gate.strand][def.later.gate.step - 1],
  };
}
/** The places on an island, each step's and then the one that waits for a lantern: where each sits and whether it is open. */
export function placesOf(def: IslandDef, st?: IslandState) {
  const at = layoutOf(def).places;
  return [...def.steps.flatMap((s, i) => (s.place ? [{ ...s.place, at: at.get(i)!, open: !!st?.done[i] }] : [])),
    ...(def.later ? [{ name: def.later.name, look: def.later.look, at: at.get('later')!, open: !!st?.later }] : [])];
}

/** What nothing can be built on: Home Island's paths and landmarks; elsewhere the marks, the tops and a few features. */
function marksOn(def: IslandDef) {
  const lay = layoutOf(def);
  return new Set([...(lay.landing ? [lay.landing] : []), ...lay.stones, ...lay.places.values(), ...lay.high]);
}
const decoFor = new Map<string, Set<string>>();
/** A few of the island's own features (boulders, palms, rock layers) on open ground, so it reads as a different place. */
function islandDeco(def: IslandDef): Set<string> {
  if (!def.land.length) return new Set();
  if (!decoFor.has(def.id)) {
    const marks = marksOn(def), seed = [...def.id].reduce((h, ch) => h + ch.charCodeAt(0), 0);
    const spots = new Set(placesOf(def).flatMap((p) => spotsAround(def, p.at)));
    const open = islandTiles(def).filter((t) => t.region !== 'peaks' && t.region !== 'beach' && !marks.has(`${t.r},${t.c}`) && !spots.has(`${t.r},${t.c}`));
    decoFor.set(def.id, new Set(open.sort((a, b) => noise(b.r * 7 + seed, b.c * 5) - noise(a.r * 7 + seed, a.c * 5)).slice(0, 3).map((t) => `${t.r},${t.c}`)));
  }
  return decoFor.get(def.id)!;
}
/** The build spots around a place: the land next to it. */
function spotsAround(def: IslandDef, at: string): string[] {
  const [r, c] = at.split(',').map(Number);
  const land = new Set(islandTiles(def).map((t) => `${t.r},${t.c}`)), marks = marksOn(def);
  const out: string[] = [];
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const k = `${r + dr},${c + dc}`;
    if ((dr || dc) && land.has(k) && !marks.has(k)) out.push(k);
  }
  return out;
}
function reservedOn(def: IslandDef) {
  return def.land.length ? new Set([...marksOn(def), ...islandDeco(def)]) : reserved;
}
/** LTF-48: things he built before an island had its own shape stay where they can, and otherwise stand on the nearest
 * free spot. His log is never rewritten. */
export function settle(placed: Placed[], def: IslandDef): Placed[] {
  if (!def.land.length) return placed;
  const tiles = islandTiles(def), res = reservedOn(def), used = new Set<string>();
  return placed.map((p) => {
    const free = (t: Tile) => !res.has(`${t.r},${t.c}`) && !used.has(`${t.r},${t.c}`);
    const far = (t: Tile) => (t.r - p.y) ** 2 + (t.c - p.x) ** 2;
    const beach = !!pieceById.get(p.piece)?.beach;
    const near = (list: Tile[]) => [...list].sort((a, b) => far(a) - far(b))[0];
    const t = tiles.find((x) => x.r === p.y && x.c === p.x && free(x)) ?? near(tiles.filter((x) => free(x) && (x.region === 'beach') === beach)) ?? near(tiles.filter(free));
    if (!t) return p;
    used.add(`${t.r},${t.c}`);
    return t.r === p.y && t.c === p.x ? p : { ...p, x: t.c, y: t.r };
  });
}
export interface IslandProps {
  paths?: Partial<Record<'functional' | 'narrative' | 'philosophical', () => void>>;
  placed: Placed[];
  lit: Record<'functional' | 'narrative' | 'philosophical', boolean[]>;
  here: Partial<Record<'functional' | 'narrative' | 'philosophical', number>>;
  peaksOpen: boolean;
  placing?: { piece: string; onPlace: (x: number, y: number) => void };
  fresh?: string;
}

export function islandDescription(island: IslandDef, state?: IslandState) {
  const places = placesOf(island, state);
  return `${island.id === 'home' ? 'Your island' : island.name}. ${island.names.town}, ${island.names.forest} and ${island.names.peaks}.${places.some((p) => !p.open) ? ` Still closed: ${places.filter((p) => !p.open).map((p) => p.name).join(', ')}.` : ''}`;
}
