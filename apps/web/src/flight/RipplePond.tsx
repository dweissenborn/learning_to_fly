import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import { Btn } from '../ui';
import { Frog, PaperBoat, SecretMap, Show } from './RippleArt';
import { boatName, rippleLetters, shores } from './rippleStory';
import type { RippleTrail, SceneId } from './rippleBook';

const pads = [1,2,3,4,5,6,7,8];
const at = (pad: number) => 125 * (pad - .5);

// Move the frog one pad at a time. The resting picture is always the saved
// landing, including when a second move interrupts the animation.
function Jumper({ pad }: { pad: number }) {
  const prior = useRef(pad);
  const actor = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const from = prior.current;
    prior.current = pad;
    const el = actor.current;
    if (!el || pad === from || document.documentElement.dataset.motion !== 'full') return;
    const distance = Math.abs(pad - from), direction = Math.sign(pad - from);
    const frames: Keyframe[] = [];
    for (let i=0; i<=distance; i++) {
      const dx = 125 * (i-distance) * direction;
      frames.push({ transform: 'translate('+dx+'px,0) rotate(0deg)', offset: i/distance, easing: 'ease-out' });
      if (i < distance) frames.push({ transform: 'translate('+(dx+direction*62.5)+'px,-83px) rotate('+(direction*9)+'deg)',
        offset: (i+.5)/distance, easing: 'ease-in' });
    }
    const duration = 275 * distance;
    // Let the landing ring and the island's reply follow the last hop.
    el.ownerSVGElement?.style.setProperty('--travel', duration + 'ms');
    const jump = el.animate(frames, duration);
    return () => jump.cancel();
  }, [pad]);
  return <g transform={'translate('+at(pad)+' 402)'}>
    <ellipse className="pond-splash" key={pad} rx="62" ry="13" stroke="#d4ffff" strokeWidth="5" fill="none"/>
    <g ref={actor}><g className="pond-dot" transform="scale(.91)"><Frog /></g></g>
  </g>;
}

function Water() {
  return <>
    {[0,1,2,3,4,5].map(i => <g key={i} transform={'translate('+(211+i*9)+' '+(154+i*14)+')'}>
      <path className="falls" style={{ animationDelay: i*.14+'s' }} stroke="#fffdeb" strokeWidth="3.5" strokeLinecap="round" fill="none"
        d="M0 0q8 9 10 27" />
    </g>)}
    {[145,815,378,689,284,924,478].map((x,i) =>
      <path key={x} className="pond-glint" d={'M'+x+' '+(272+(i*59)%127)+'q12 4 30 0m8 0h8'} stroke="#ffffce" fill="none"
        strokeLinecap="round" strokeWidth="3.1" style={{ animationDelay: i*.22+'s' }}/>)}
  </>;
}

function Lily({ pad, here, count }: { pad: number; here: boolean; count: boolean }) {
  return <g transform={'translate('+at(pad)+' 404)'}>
    <ellipse cy="13" rx="52" ry="14" fill="#023948" opacity=".68"/>
    <path d="M48 -8C25 -29 -55 -20 -54 1C-52 21 34 27 54 1L17 -1Z"
      stroke="#143f40" strokeWidth="4" fill={here ? '#ffbd36' : count ? '#ffe682' : '#77c843'}/>
    <path d="M-45 0Q-34 -10 -11 -10M-2 0L-28 10M-2 -1L19 10" stroke="#eaff9e" strokeWidth="3" opacity=".82" fill="none"/>
  </g>;
}

type PondProps = {
  trail: RippleTrail; scenes: SceneId[]; pictures: boolean; choose: (i: number) => void;
  hop: (pad: number) => void; beat: number; speaking?: string;
};

export function RipplePond({ trail, scenes, pictures, choose, hop, beat, speaking }: PondProps) {
  const { letter, step, pad, count, shore } = trail;
  const note = rippleLetters[letter];
  const reading = step === 'read', jumping = step === 'hop', arrived = step === 'arrive';
  const goal = shore && shores[shore].pad;
  const trailLit = (n: number) => !!goal && !!count && (n-pad)*(n-goal) <= 0;
  function arrows(e: KeyboardEvent<HTMLDivElement>) {
    if (!['ArrowLeft','ArrowRight'].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
    const buttons = Array.from(e.currentTarget.querySelectorAll('button'));
    const i = buttons.indexOf(e.target as HTMLButtonElement);
    e.preventDefault();
    buttons[i + (e.key === 'ArrowLeft' ? -1 : 1)]?.focus();
  }
  return <div className="ripple-water" data-step={step}>
    <svg className="pond-stage" viewBox="0 0 1000 562.5" aria-hidden>
      <Water />
      {!arrived && scenes.some(id => id.endsWith('-reeds')) && <g transform="translate(569 256) scale(.53)"><Frog friend/></g>}
      {!arrived && scenes.some(id => id.endsWith('-cave')) &&
        <path d="M818 137l8 18 20 3 -15 14 4 20 -17 -10 -18 10 4 -20 -15 -14 20 -3Z" fill="#ffed88" stroke="#e37f36" strokeWidth="3"/>}
      {reading ? <g transform="translate(264 264) scale(.76)">
        <ellipse rx="73" ry="15" fill="#80c843" stroke="#144b37" strokeWidth="4"/>
        <Frog/>
      </g> : <>
        {arrived && shore && <Show letter={letter} shore={shore}/>}
        <g transform={arrived && letter === 'duet' ? 'translate(372 234) scale(.64)' : 'translate(24 221) scale(.69)'}>
          <g className={arrived && letter === 'duet' ? 'song-boat' : undefined}>
            <g className={arrived && letter === 'duet' && shore === 'cave' ? 'flipped-boat' : undefined}>
              <PaperBoat boat={note.boats[note.answer]}/>
            </g>
          </g>
        </g>
        {arrived && letter === 'duet' && <SecretMap tail={shore === 'cave'} />}
        {pads.map(n => <Lily key={n} pad={n} here={n === pad} count={trailLit(n) && jumping}/>)}
        {jumping && count && goal && pads.slice(Math.min(pad,goal)-1,Math.max(pad,goal)-1).map(n => (
          <path key={n} d={'M'+at(n)+' 383q62 -115 125 0'} fill="none" stroke="#fff3a3" strokeWidth="6" strokeDasharray="9 7" />
        ))}
        <Jumper pad={pad} />
        {beat >= 0 && <g transform={'translate('+at(beat+1)+' 408)'}>
          <ellipse rx="58" ry="22" fill="none" stroke="#fff59a" strokeWidth="7"/>
        </g>}
      </>}
    </svg>
    {reading ? <div className="paper-boats" data-pictures={pictures} role="group" aria-label="Pick a boat">
      {note.boats.map((boat,i) => <Btn className="skiff" key={i} onPress={() => choose(i)} aria-pressed={trail.pick === i}>
        {pictures && <svg viewBox="0 0 210 164" aria-hidden><PaperBoat boat={boat}/></svg>}
        <span data-speaking={speaking === boatName(boat)}>{boatName(boat)}</span>
      </Btn>)}
    </div> : <div className="pad-row" onKeyDown={arrows} role="group" aria-label={jumping ? 'Choose a landing pad' : 'Pond pads'}>
      {pads.map(n => jumping ? <Btn key={n} className="pad-number" aria-label={'Hop to pad '+n}
        aria-current={n === pad ? 'location' : undefined} data-lit={trailLit(n)} onPress={() => hop(n)}><span>{n}</span></Btn>
        : <span key={n} className="pad-number" aria-current={n === pad ? 'location' : undefined}>{n}</span>)}
    </div>}
  </div>;
}
