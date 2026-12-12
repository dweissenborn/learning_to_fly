import { type ReactNode, useEffect, useRef } from 'react';
import { Btn } from '../ui';
import { names, type Leg, type Sign, type Stop, type routeOf } from './starChart';
import aurora from './aurora.webp';
import cove from './cove.webp';
import calf from './calf.webp';
import mist from './mist.webp';
import plane from './plane.webp';

// Each outline doubles as a chain of stars. The two choices use the same glow and scale.
const paths: Record<Sign, string[]> = {
  boat: ['10,61 110,61 92,83 30,83 10,61','57,61 57,8 99,51 57,51','47,21 47,50 20,50 47,21'],
  whale: ['9,53 15,37 31,29 53,30 74,47 86,50 87,35 78,20 94,24 100,31 113,21 111,37 101,43 98,59 83,72 55,78 25,75 10,64 9,53', '9,53 24,58 39,56','54,58 67,66 58,70 48,65','28,44 29,44'],
  bell: ['14,70 27,54 30,31 39,19 54,14 60,5 67,14 80,19 90,31 93,54 106,70 14,70','48,71 54,83 66,83 72,71'],
  arch: ['8,79 13,41 25,22 49,10 77,12 98,25 109,45 112,79 86,79 84,54 75,41 61,36 45,41 37,54 34,79 8,79'],
  flower: ['59,32 44,42 30,38 28,25 42,19 47,5 63,9 76,4 82,19 95,23 92,37 80,42 69,34 68,48 57,50 52,40 59,32','59,50 59,82 82,75 92,57 72,61 59,78 41,62 27,61 38,75 59,82'],
  fruit: ['60,27 43,22 24,29 19,50 29,72 43,82 60,78 73,82 91,72 100,46 95,32 80,22 60,27 51,5','60,24 69,10 89,5 79,17 60,24'],
  shell: ['59,82 11,43 14,27 27,21 40,23 43,10 60,6 76,10 81,23 94,21 107,27 110,43 59,82 40,23','59,82 81,23'],
  drum: ['19,26 30,12 60,7 89,12 101,26 99,66 85,78 60,82 34,78 20,66 19,26 43,37 77,37 101,26','20,66 43,37 60,82 77,37 100,66'],
};
const star = 'M0 -6L1.7 -1.7L6 0L1.7 1.7L0 6L-1.7 1.7L-6 0L-1.7 -1.7Z';
function Chain({ points }: { points: string }) {
  return <g>
    <polyline points={points} fill="none" stroke="#ffea99" strokeWidth="1.6" strokeLinejoin="round" />
    {points.split(' ').map((pair, i) => <circle key={i} transform={'translate(' + pair + ')'} r="2.3" fill="#ffffe4" />)}
  </g>;
}

export function StarTrail() {
  return <svg aria-hidden viewBox="0 0 120 46" className="star-trail">
    <Chain points="5,39 38,24 68,30 88,8 111,16" />
    {['38,24','68,30','88,8','111,16'].map(xy => <path key={xy} transform={'translate(' + xy + ')'} d={star} fill="#ffda54" />)}
  </svg>;
}
export function SkyChoice({ sign, pictures, onPress }: { sign: Sign; pictures: boolean; onPress: () => void }) {
  return <Btn className="sky-choice" onPress={onPress}>
    {pictures && <svg viewBox="0 0 120 90" aria-hidden>
      {paths[sign].map(points => <Chain key={points} points={points} />)}
    </svg>}
    <span>{names[sign]}</span>
  </Btn>;
}
export function Animal({ id }: { id: Stop }) {
  return <span className="sky-pal" data-pal={id} aria-hidden />;
}

function Lights({ finished }: { finished: Leg[] }) {
  return <svg aria-hidden className="land island-lights" viewBox="0 0 1000 562.5">
    {finished.includes('arch') && <g data-gift="arch">
      <path className="bay-beam" d="M170 140L680 40 680 218Z" fill="url(#beam)" />
      <defs><linearGradient id="beam"><stop stopColor="#fff9ac" /><stop offset="1" stopColor="#ffe491" stopOpacity="0" /></linearGradient></defs>
      <circle cx="170" cy="140" r="12" fill="#fffce1" className="lit-lamp" />
    </g>}
    {finished.includes('tree') && <g data-gift="tree" className="lit-lamp">
      {[[437,100],[477,50],[537,68],[584,95],[551,133],[473,133],[505,92]].map(([x,y],i) =>
        <path key={x} transform={'translate(' + x + ',' + y + ') scale(1.85)'} d={star} fill="#fffbaa" style={{ animationDelay: i * 120 + 'ms' }} />)}
    </g>}
    {finished.includes('shell') && <g data-gift="shell" className="lit-lamp" fill="#fff492">
      {[[788,137],[833,85],[888,122]].map(([x,y],i) => <path key={x} style={{ animationDelay: i * 180 + 'ms' }}
        transform={'translate(' + x + ',' + y + ') rotate(10)'} d="M0 0v-35l20 -5v11l-15 4v25c0 12 -21 16 -21 5q0 -8 16 -5" />)}
    </g>}
  </svg>;
}

const xAt = (light: number) => 80 + 84 * light;
export function PathLights({ light, steps, model }: { light: number; steps: number[]; model: boolean }) {
  const start = steps[0];
  return <svg className="land" viewBox="0 0 1000 562.5" aria-hidden>
    <path d="M80 380H920" stroke="#0b2358" strokeWidth="19" strokeLinecap="round" />
    <path d="M80 380H920" stroke="#c2efff" strokeWidth="4" />
    <path d={'M' + xAt(start) + ' 380H' + xAt(light)} stroke="#ffce3d" strokeWidth="9" />
    {Array.from({ length: 11 }, (_, i) =>
      <g key={i} transform={'translate(' + xAt(i) + ' 380)'}>
        <circle r="18" fill="#17346f" stroke={i === start ? '#ffcd32' : '#a4dfff'} strokeWidth={i === start ? 7 : 3} />
        <path d={star} transform={'scale(' + (i === light ? 5 : 2) + ')'} fill={i === light || i === start ? '#ffde62' : '#fff'} />
      </g>)}
    {model && steps.slice(1).map((n,i) => {
      const a = xAt(steps[i]), b = xAt(n), up = b > a ? -1 : 1;
      return <g key={i} className="sky-hop" style={{ animationDelay: i * 340 + 'ms' }}>
        <path d={'M' + a + ' 380 q' + (b-a)/2 + ' ' + (up*105) + ' ' + (b-a) + ' 0'} stroke="#fff292" fill="none" strokeWidth="6" />
        <path d="M-11 -11L10 0 -11 11Z" fill="#fff292" transform={'translate(' + (a+b)/2 + ' ' + (380 + up*52) + ') scale(' + -up + ' 1)'} />
      </g>;
    })}
  </svg>;
}

const bay = { song: [696, 380], mist: [241, 161], arch: [210, 78], tree: [499, 78], shell: [803, 151] };

// A short, bounded flight. A static pilot and the whole result remain without a canvas or motion.
function Approach({ leg, light }: { leg: Leg; light: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pilot = useRef<HTMLImageElement>(null);
  const [tx, ty] = bay[leg];
  useEffect(() => {
    const image = pilot.current!, layer = canvas.current!;
    const pen = layer.getContext('2d');
    const moving = () => document.documentElement.dataset.motion === 'full';
    if (!pen || !moving()) return;
    const width = Math.max(400, Math.min(1500, Math.round(layer.clientWidth * devicePixelRatio)));
    layer.width = width;
    layer.height = Math.round(width * 9 / 16);
    pen.setTransform(width / 1000, 0, 0, width / 1000, 0, 0);
    const start = xAt(light), dir = tx < start ? 1 : -1;
    const at = (u: number) => ({
      x: start + (tx - start) * u + dir * 120 * Math.sin(Math.PI * u),
      y: 236 + (ty - 236) * u - 90 * Math.sin(Math.PI * u),
    });
    let frame = 0;
    const epoch = performance.now();
    const draw = (time: number) => {
      const ms = time - epoch;
      pen.clearRect(0, 0, 1000, 563);
      if (!moving() || ms > 3800) { image.hidden = false; return; }
      const t = Math.min(1, ms / 1850);
      const u = t * t * (3 - 2 * t);
      if (t < 1 && image.naturalWidth) {
        image.hidden = true;
        for (let i = 1; i <= 40; i++) {
          const a = i / 42, v = u - a * .52;
          if (v < 0) break;
          const point = at(v);
          pen.globalAlpha = (1 - a) * (1 - u * u);
          pen.fillStyle = i % 3 ? '#fffbdc' : '#ffda58';
          pen.beginPath(); pen.arc(point.x, point.y + 5 * Math.sin(i), 5 - 2 * a, 0, 2 * Math.PI); pen.fill();
        }
        pen.globalAlpha = 1;
        const p = at(u), size = 1 + .48 * Math.sin(t * Math.PI);
        pen.save();
        pen.translate(p.x, p.y);
        pen.scale(dir * size, size);
        pen.rotate(.24 * Math.sin(2 * Math.PI * t));
        pen.drawImage(image, -95, -53, 190, 106);
        pen.fillStyle = '#e2ffff73';
        pen.beginPath(); pen.ellipse(-50, 3, 6, 34, .4 * Math.sin(ms / 21), 0, Math.PI * 2); pen.fill();
        pen.restore();
      } else image.hidden = false;
      // Staggered droplets follow arcs rather than stretching the painted animals.
      for (let i = 0; i < 58; i++) {
        const f = (ms - 1470 - 550 * (i % 11) / 11) / 1540;
        if (f < 0 || f > 1) continue;
        const spray = leg === 'song' || leg === 'mist';
        const x = (spray ? leg === 'song' ? 410 : 546 : tx) + Math.cos(i * 5.11) * 215 * f;
        const y = (spray ? leg === 'song' ? 480 : 337 : ty + 90) - f * (235 + i % 8 * 52) + f * f * 598;
        pen.fillStyle = spray ? i % 2 ? '#b8ffff' : '#fff' : i % 2 ? '#ffce4c' : '#fff6c4';
        pen.globalAlpha = 1 - f * f;
        pen.beginPath(); pen.arc(x, y, 2 + i % 4, 0, 2 * Math.PI); pen.fill();
      }
      pen.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [leg, light, tx, ty]);
  return <>
    <img alt="" className="parked-plane" src={plane} ref={pilot} style={{ left: tx/10 + '%', top: ty/5.625 + '%', scale: tx < xAt(light) ? '1' : '-1 1' }} />
    <canvas aria-hidden className="land" ref={canvas} />
  </>;
}

export function IslandView({ finished, children }: { finished: Leg[]; children: ReactNode }) {
  return <div className="night-frame" data-map="true">
    <img className="land" src={cove} alt="" />
    <Lights finished={finished} />
    {children}
  </div>;
}

export function NightSky({ leg, finished, light, landed, island, route, model, children }: {
  leg: Leg; finished: Leg[]; landed: boolean; island: boolean; light?: number;
  route: ReturnType<typeof routeOf>; model: boolean; children: ReactNode;
}) {
  if (island) return <IslandView finished={finished}>{children}</IslandView>;
  const destination = landed && leg !== 'song';
  const friend = leg === 'song' || leg === 'mist' ? null : leg;
  return <div className="night-frame" data-arrived={landed} data-plot={light !== undefined}>
    <img className="land" src={destination ? cove : aurora} alt="" />
    {destination && <Lights finished={finished} />}
    {!landed && <>
      <div className="sky-spark" aria-hidden />
      {light === undefined ? <StarTrail /> : <PathLights light={light} steps={route.steps} model={model} />}
      <img alt="" className="chart-plane" src={plane}
        style={{ left: light === undefined ? '18%' : Math.min(90, Math.max(10, xAt(light)/10)) + '%', scale: route.target >= route.steps[0] ? '-1 1' : '1' }} />
      {leg === 'mist' && <img alt="" className="pip-guide" src={calf} />}
    </>}
    {friend && <Animal id={friend} />}
    {landed && <>
      {leg === 'song' && <img alt="" className="leaping-pip" src={calf} />}
      <img alt="" className="fog-bank far-bank" src={mist} />
      <Approach leg={leg} light={route.target} />
      <img alt="" className="fog-bank near-bank" src={mist} />
    </>}
    {children}
  </div>;
}
