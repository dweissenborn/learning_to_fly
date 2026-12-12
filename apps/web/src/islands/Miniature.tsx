import { useEffect, useRef } from 'react';
import village from './village.webp';
import woods from './woods.webp';
import coast from './coast.webp';
import wilds from './wilds.webp';
import fun from './fun.webp';
import shoreline from './shoreline.webp';

const sprites = new Map<string, { backgroundImage: string; backgroundPosition: string }>();
function sheet(file: string, order: string) {
  order.split(' ').forEach((name, i) => sprites.set(name, {
    backgroundImage: 'url(' + file + ')',
    backgroundPosition: (i % 3) * 50 + '% ' + Math.floor(i / 3) * 50 + '%',
  }));
}
sheet(village, 'house bakery busstop clocktower windmill train market fountain weather');
sheet(woods, 'oak pine tent campfire cabin well treehouse stones garden');
sheet(coast, 'boat seal turtle plane koala kite signal dome ammonite');
sheet(wilds, 'lantern bench telescope flag sapling scale vetbag viewpath koalasign');
sheet(fun, 'arcade goal robot rocket bandstand dino mine doghouse hangar');
sheet(shoreline, 'pool nest dig pier chest leaf letter shell bell');

export const hasMiniature = (piece: string) => sprites.has(piece);

export function Miniature({ piece }: { piece: string }) {
  return <span className="miniature" aria-hidden style={sprites.get(piece) ?? sprites.get('chest')} />;
}

type Effect = 'water' | 'steam' | 'bloom' | 'music' | 'stars' | 'fire' | 'flight' | 'hearts' | 'wind';
export const reactions: Record<string, [Effect, string]> = {
  house: ['steam', 'A little trail of smoke curls out of your chimney.'],
  bakery: ['steam', 'Warm bread! The baker waves through the steam.'],
  busstop: ['music', 'Beep, beep! The little bus is here.'],
  clocktower: ['music', 'The clock calls the birds home.'],
  windmill: ['wind', 'A gust sends the leaves spinning.'],
  train: ['steam', 'Puff, puff! Your engine is ready to go.'],
  market: ['bloom', 'A breeze scatters petals over the fruit.'],
  fountain: ['water', 'The water leaps high. Catch a drop!'],
  weather: ['wind', 'Leaves fly past your weather station.'],
  arcade: ['stars', 'The lights race across the arcade.'],
  goal: ['stars', 'Goal! The crowd cheers for you.'],
  robot: ['music', 'Your robot sings in beeps.'],
  rocket: ['flight', 'Lift off! Your rocket races up.'],
  bandstand: ['music', 'The band plays a tune for you.'],
  boat: ['water', 'A wave splashes the bow.'],
  oak: ['wind', 'The old oak shakes its leaves.'],
  pine: ['wind', 'The wind whistles in your trees.'],
  tent: ['stars', 'Tiny fireflies light up your tent.'],
  campfire: ['fire', 'Sparks dance above the fire.'],
  cabin: ['steam', 'Hot soup is cooking in the cabin.'],
  well: ['water', 'Plop! The bucket hits the water.'],
  treehouse: ['wind', 'The branches swish around your treehouse.'],
  stones: ['stars', 'The circle fills with golden sparks.'],
  garden: ['bloom', 'A shower of petals! Your flowers are open.'],
  dino: ['hearts', 'A dinosaur hug for you!'],
  mine: ['stars', 'Light bounces off your crystals.'],
  doghouse: ['hearts', 'A happy nose peeks out.'],
  lantern: ['fire', 'Your lantern lights the way.'],
  bench: ['bloom', 'Petals land on the seat beside you.'],
  telescope: ['stars', 'A shower of stars fills the sky.'],
  flag: ['wind', 'Wind races over the peak.'],
  seal: ['water', 'A flipper slaps the sea. Splash!'],
  kite: ['wind', 'The wind lifts the kite.'],
  plane: ['flight', 'The Kookaburra takes off!'],
  ammonite: ['stars', 'Your fossil gleams in the sun.'],
  turtle: ['water', 'A trail of bubbles follows the turtle.'],
  dome: ['stars', 'Your dome catches the starlight.'],
  signal: ['music', 'The train whistles back.'],
  sapling: ['wind', 'New leaves wave in the breeze.'],
  scale: ['hearts', 'A joey is big enough to climb a tree!'],
  vetbag: ['hearts', 'A little paw is feeling better.'],
  viewpath: ['bloom', 'Blossoms cover the path.'],
  koalasign: ['hearts', 'Gumnut sends a little love.'],
  koala: ['hearts', 'A sleepy koala snuggles in.'],
  pool: ['water', 'Bubbles rise from the rocks.'],
  nest: ['music', 'Little peeps come from the nest.'],
  dig: ['stars', 'A fossil shines through the sand.'],
  hangar: ['wind', 'The wind rushes through the open doors.'],
};

// One small, short-lived canvas at the selected building. No interval, global
// particle system or frame updates through React. Its caption works without it.
export function Reaction({ piece }: { piece: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const kind = reactions[piece]?.[0] ?? 'stars';
  useEffect(() => {
    const pen = ref.current!.getContext('2d');
    if (!pen || document.documentElement.dataset.motion !== 'full') return;
    const origin = piece === 'train' ? [126,197] : piece === 'house' || piece === 'cabin' ? [177,169] : [150,211];
    let frame = 0;
    const start = performance.now();
    function draw(time: number) {
      const t = (time - start) / 1000;
      pen!.clearRect(0,0,300,300);
      if (document.documentElement.dataset.motion !== 'full' || t >= 3.6) return;
      const p = pen!;
      for (let i = 0; i < 24; i++) {
        const age = t - i * .078;
        if (age < 0 || age > 1.75) continue;
        const seed = i * 2.4, vx = Math.sin(seed), vy = Math.cos(seed);
        let x = origin[0] + vx * age * 46, y = origin[1] - (75 + vy * 18) * age;
        if (kind === 'water') {
          x = 150 + 59 * vx * age;
          y = origin[1] - (190 + 45 * vy) * age + 139 * age ** 2;
        } else if (kind === 'steam') {
          x = origin[0] + 36 * age + vx * 9 + 9 * Math.sin(age * 6);
        } else if (kind === 'wind' || kind === 'bloom') {
          x = 99 + 68 * age + 26 * vx;
          y += 31 * Math.sin(seed + 4 * age);
        }
        if (i % 2 && (kind === 'music' || kind === 'hearts')) continue;
        p.save();
        p.translate(x, y);
        p.globalAlpha = Math.min(1, age * 9, (1.75 - age) * 2.5);
        if (kind === 'steam' || kind === 'water' || kind === 'fire') {
          const steam = kind === 'steam';
          p.fillStyle = steam ? '#fffcec90' : kind === 'water' ? '#41d9ff' : i % 2 ? '#ff7e18' : '#ffe556';
          p.strokeStyle = steam ? '#fff3' : '#fff'; p.lineWidth = 1.7;
          p.beginPath(); p.arc(0,0,steam ? 6 + age * 15 : 4 + 2 * vx, 0, Math.PI * 2); p.fill(); p.stroke();
        } else if (kind === 'wind' || kind === 'bloom') {
          p.rotate(seed + 4 * age);
          p.fillStyle = kind === 'wind' ? (i%2 ? '#ffe463' : '#9cdd52') : (i%2 ? '#ff8ca3' : '#fee4ea');
          p.strokeStyle = '#34451fa0'; p.lineWidth = 1.3;
          p.beginPath(); p.moveTo(-9,0); p.quadraticCurveTo(0,11,9,0); p.quadraticCurveTo(0,-11,-9,0); p.fill(); p.stroke();
        } else {
          const mark = kind === 'music' ? '♪' : kind === 'hearts' ? '♥' : '✦';
          p.font = 'bold 23px sans-serif'; p.fillStyle = kind === 'hearts' ? '#ff6076' : '#ffdf4b';
          p.strokeStyle = '#493020'; p.lineWidth = 2.8;
          p.strokeText(mark,-9,6); p.fillText(mark,-9,6);
        }
        p.restore();
      }
      frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [kind, piece]);
  return <canvas className="reaction" ref={ref} width="300" height="300" aria-hidden />;
}
