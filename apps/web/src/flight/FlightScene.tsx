import { useEffect, useRef, useState, type ReactNode } from 'react';
import island from './map.webp';
import plane from './plane.webp';

// Coordinates are in the same 1000 × 560 space as the painted chart.
export const places = {
  reading: { name: 'Lighthouse', x: 190, y: 142, flag: [248, 187], hint: 'Ships look for a light here.' },
  math: { name: 'Star dome', x: 613, y: 75, flag: [529, 75], hint: 'We watch the stars through a telescope here.' },
  story: { name: 'Treehouse', x: 801, y: 133, flag: [890, 198], hint: 'Our house is in the branches.' },
  today: { name: 'Dock', x: 445, y: 299, flag: [528, 383], hint: 'Boats tie up here.' },
};
export type Port = keyof typeof places;
export const ports = Object.keys(places) as Port[];
type Point = { x: number; y: number };
export type Trip = { from: Point; to: Point; delivered?: Port; parked?: boolean; visit?: Point };
export const start = { x: 130, y: 73 };

function drawFlight(canvas: HTMLCanvasElement, pilot: HTMLImageElement, trip: Trip, elapsed: number) {
  const pen = canvas.getContext('2d');
  if (!pen) return;
  const { from, to, delivered, visit } = trip;
  pen.imageSmoothingQuality = 'high';
  pen.setTransform(canvas.width / 1000, 0, 0, canvas.height / 560, 0, 0);
  pen.clearRect(0, 0, 1000, 560);
  const t = Math.min(1, elapsed / 1550);
  const u = t * t * (3 - 2 * t);
  const dx = to.x - from.x;
  const lift = Math.min(128, Math.min(to.y, from.y) - 59 + Math.abs(to.y - from.y) * .21);
  const loop = !trip.parked && Math.abs(dx) < 125 ? (from.x > 500 ? -160 : 160) : 0;
  const at = (v: number) => ({
    x: from.x + dx * v + loop * Math.sin(Math.PI * v),
    y: from.y + (to.y - from.y) * v - lift * Math.sin(Math.PI * v),
  });
  const { x, y } = at(u);

  // Dots of vapour stay on the actual path, fading from the tail.
  for (let i = 0; i < 38; i++) {
    const v = i / 38;
    if (v > u || v < (elapsed - 1480) / 310) continue;
    const dot = at(v);
    pen.fillStyle = '#fffff4e0';
    pen.beginPath(); pen.arc(dot.x, dot.y, 3.6, 0, 2 * Math.PI); pen.fill();
  }
  const bank = Math.sin(u * Math.PI * 2);
  const dir = dx + loop * Math.PI * Math.cos(Math.PI * u) > 0 ? -1 : 1;
  pen.save();
  pen.translate(x, y + (visit ? 36 : 63) + Math.sin(u * Math.PI) * 46);
  pen.fillStyle = '#05283a45';
  pen.beginPath(); pen.ellipse(0, 0, 52 - 20 * Math.sin(u * Math.PI), 10, 0, 0, 2 * Math.PI); pen.fill();
  pen.restore();

  if (pilot.complete && pilot.naturalWidth) {
    pen.save();
    pen.translate(x, y);
    pen.scale(dir, 1);
    pen.rotate(.2 * bank);
    const scale = Math.min((visit ? .7 : 1) + .36 * Math.sin(u * Math.PI), y / 68);
    pen.scale(scale, scale);
    pen.drawImage(pilot, -95, -54, 190, 108);
    if (t < 1) {
      pen.translate(-50, 3);
      pen.rotate(.23 * Math.sin(elapsed / 25));
      pen.fillStyle = '#fff5'; pen.strokeStyle = '#fff9'; pen.lineWidth = 2;
      pen.beginPath(); pen.ellipse(0, 0, 5, 33, .3, 0, Math.PI * 2); pen.fill(); pen.stroke();
    }
    pen.restore();
  }

  // The pilot drops a star at the exact building we visited.
  if (visit && t === 1 && elapsed < 2620) {
    const fall = Math.min(1, (elapsed - 1550) / 640);
    pen.save();
    pen.translate(x + (visit.x - x) * fall, y + (visit.y - 68 - y) * fall ** 2);
    pen.globalAlpha = Math.min(1, (2620 - elapsed) / 430);
    pen.rotate(fall * Math.PI * 2);
    pen.beginPath();
    for (let i = 0; i < 10; i++) {
      const angle = i * Math.PI / 5, radius = i % 2 ? 11 : 25;
      pen.lineTo(radius * Math.sin(angle), -radius * Math.cos(angle));
    }
    pen.closePath();
    pen.lineJoin = 'round'; pen.lineWidth = 4; pen.strokeStyle = '#653c11'; pen.fillStyle = '#ffde43';
    pen.fill(); pen.stroke(); pen.restore();
  }
  // A successful drop has momentum. The parcel falls, opens and scatters gold paper.
  if (delivered && t === 1 && elapsed < 3200) {
    const fall = Math.min(1, (elapsed - 1550) / 490);
    const [fx, fy] = places[delivered].flag;
    if (fall < 1) {
      pen.save();
      pen.translate(x + (fx - x) * fall, y + (fy - y) * fall * fall);
      pen.rotate(.33 * Math.sin(fall * Math.PI * 2));
      pen.lineWidth = 3; pen.fillStyle = '#fff8db'; pen.strokeStyle = '#133253';
      pen.fillRect(-26, -17, 52, 34); pen.strokeRect(-26, -17, 52, 34);
      pen.beginPath(); pen.moveTo(-26,-17); pen.lineTo(0,4); pen.lineTo(26,-17); pen.stroke(); pen.restore();
    } else {
      const age = (elapsed - 2040) / 1160;
      for (let i = 0; i < 26; i++) {
        const angle = i * 2.4, radius = (75 + i * 4) * Math.sqrt(age);
        pen.save(); pen.globalAlpha = 1 - age * age;
        pen.translate(fx + Math.sin(angle) * radius, fy + Math.cos(angle) * radius + age * age * 116);
        pen.rotate(angle + age * 7);
        pen.fillStyle = ['#fff', '#ffcb3d', '#fa6641', '#fff5ab'][i % 4];
        pen.fillRect(-4,-7,8,14); pen.restore();
      }
    }
  }
}

function Flight({ trip }: { trip: Trip }) {
  const layer = useRef<HTMLCanvasElement>(null);
  const pilot = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const canvas = layer.current!, img = pilot.current!;
    if (!canvas.getContext('2d')) return;
    const pixels = Math.min(1600, Math.ceil(canvas.clientWidth * window.devicePixelRatio));
    if (pixels && pixels !== canvas.width) {
      canvas.width = pixels;
      canvas.height = Math.round(pixels * .56);
    }
    let frame = 0, startTime = 0, disposed = false;
    const paint = (time: number) => {
      if (disposed) return;
      if (!startTime) startTime = time;
      const moving = !trip.parked && document.documentElement.dataset.motion === 'full';
      const ms = moving ? time - startTime : 3400;
      drawFlight(canvas, img, trip, ms);
      if (ms < (trip.delivered ? 3250 : trip.visit ? 2670 : 1800)) frame = requestAnimationFrame(paint);
    };
    const show = () => {
      if (disposed) return;
      img.hidden = true;
      frame = requestAnimationFrame(paint);
    };
    if (img.complete) show(); else img.addEventListener('load', show);
    return () => { disposed = true; cancelAnimationFrame(frame); img.removeEventListener('load', show); };
  }, [trip]);
  return <div className="flight-layer" aria-hidden>
    <img src={plane} ref={pilot} alt="" style={{ left: trip.to.x / 10 + '%', top: trip.to.y / 5.6 + '%' }} />
    <canvas width="1600" height="896" ref={layer} />
  </div>;
}

// Deliveries leave permanent changes on the island. Day and night use the same controls.
function Signals({ stamps }: { stamps: Port[] }) {
  return <svg className="signals" viewBox="0 0 1000 560" aria-hidden>
    {stamps.includes('reading') && <g>
      <circle cx="197" cy="139" r="14" className="lamp" />
      <circle cx="175" cy="239" r="6" className="lamp" />
      <circle cx="210" cy="139" r="6" className="lamp" />
    </g>}
    {stamps.includes('story') && <g>
      <path d="M727 227q72 44 145 -10" fill="none" stroke="#563315" strokeWidth="2" />
      {[0, 1, 2, 3, 4, 5, 6].map(i =>
        <circle key={i} cx={728 + i * 24} cy={230 + i * 14.5 - i * i * 2.7} r="6" className="lamp" style={{ animationDelay: i * 90 + 'ms' }} />)}
    </g>}
    {stamps.includes('today') && <g>
      <path d="M388 402Q486 489 602 401" stroke="#613919" fill="none" strokeWidth="3" />
      {['#ed413a','#ffcd2f','#fb8730','#ffcd2f','#ed413a'].map((paint, i) =>
        <path key={i} className="pennant" style={{ animationDelay: i * 110 + 'ms' }}
          d={'M' + (401 + 41 * i) + ' ' + (413 + i * 30 - i * i * 7.5) + 'h29l-10 32z'} fill={paint} stroke="#fff5ca" strokeWidth="2" />)}
    </g>}
    {stamps.includes('math') && <g className="comet">
      <path d="M531 75L594 52 650 63 683 28 727 43" fill="none" stroke="#ffecad" strokeWidth="3" />
      {[[594,52], [650,63], [683,28], [727,43]].map(([x,y]) =>
        <path key={x} d={'M' + x + ' ' + (y-15) + 'l4 11 11 4 -11 4 -4 11 -4-11 -11-4 11-4z'} className="lamp" />)}
    </g>}
  </svg>;
}

export function FlightScene({ children, stamps, trip, night, explore, onStars, onLand, landscape, description, onFriend, destination }: {
  landscape?: string; description?: string; destination?: Point; onFriend?: () => void;
  children: ReactNode; stamps: Port[]; trip?: Trip; night: boolean; explore?: boolean; onStars?: () => void; onLand?: (port: Port) => void;
}) {
  const [detour, setDetour] = useState<Trip>({ from: { x: 846, y: 142 }, to: landscape ? { x: 510, y: 47 } : start });
  useEffect(() => {
    if (destination) setDetour(last => ({
      from: last.to, to: { x: Math.max(82, destination.x), y: Math.max(48, destination.y - 120) }, visit: destination,
    }));
  }, [destination]);
  return <div className="sky-chart">
    <div data-explore={explore} className={night ? 'seascape night' : 'seascape'} onClick={e => {
      // Decorative free flight, never a prerequisite for a delivery or lesson.
      if (e.button !== 0) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const x = 1000 * (e.clientX - rect.left) / rect.width, y = 560 * (e.clientY - rect.top) / rect.height;
      if (onStars && x >= 525 && x <= 755 && y < 87) return onStars();
      if (onFriend && x > 630 && y > (landscape ? 102 : 260)) return onFriend();
      if (onLand) {
        // Tapping the painting works as well as pressing its labelled pin.
        if (x > 75 && x < 303 && y > 95 && y < 310) return onLand('reading');
        if (x > 695 && x < 942 && y > 95 && y < 315) return onLand('story');
        if (x > 348 && x < 656 && y > 60 && y < 234) return onLand('math');
        if (x > 300 && x < 671 && y > 316 && y < 502) return onLand('today');
      }
      if (!explore) return;
      setDetour({ from: detour.to, to: { x: Math.max(100, Math.min(900, x)), y: Math.max(60, Math.min(495, y)) } });
    }}>
      <img className="land" src={landscape ?? island} alt={description ?? ''} fetchPriority="high" />
      {!landscape && <><div className="beacon" aria-hidden /><Signals stamps={stamps} /></>}
      {stamps.map(id => {
        const [x,y] = places[id].flag;
        return <span key={id} className="post-star" data-new={id === trip?.delivered} role="img" aria-label={'Mail delivered to ' + places[id].name}
          style={{ left: x / 10 + '%', top: y / 5.6 + '%' }}>★</span>;
      })}
      <Flight trip={trip ?? detour} />
    </div>
    {explore ? children : <div className="stops">{children}</div>}
  </div>;
}
