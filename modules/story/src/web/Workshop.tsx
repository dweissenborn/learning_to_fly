import { useEffect, useRef, useState } from 'react';
import { Btn, sfx, stopSpeaking, useBookmarkState } from '@wayfinder/web/host';
import { buildModel, type Adventure, type Pick } from '../adventures';

/** A creation can be played again when its maker opens the finished book. */
export function Workshop({ adventure, find, size, amount, slot, rounds }: { adventure: Adventure; find: Pick; size: number; amount: number; slot: string; rounds?: number }) {
  const { id } = adventure;
  const model = buildModel(id, size, amount);
  const [open, setOpen] = useBookmarkState('prop-' + slot, false);
  const [beat, setBeat] = useState<number | null>(null);
  const timers = useRef<number[]>([]);
  function stopTune() {
    timers.current.forEach(window.clearTimeout);
    timers.current = [];
    setBeat(null);
  }
  useEffect(() => {
    const pause = () => { if (document.hidden) stopTune(); };
    document.addEventListener('visibilitychange', pause);
    return () => { document.removeEventListener('visibilitychange', pause); timers.current.forEach(window.clearTimeout); };
  }, []);
  function playTune() {
    if (beat !== null) { stopTune(); return; }
    stopSpeaking();
    const perRound = size * amount;
    const tap = (i: number) => { setBeat(i % perRound); sfx.tap(find === 1); };
    tap(0);
    const total = perRound * (rounds ?? 1);
    const at = (i: number) => i * 360 + Math.floor(i / size) * 420 + Math.floor(i / perRound) * 480;
    for (let i = 1; i < total; i++) timers.current.push(window.setTimeout(() => tap(i), at(i)));
    timers.current.push(window.setTimeout(stopTune, at(total - 1) + 360));
  }
  const hiddenCase = id === 'museum' && !open;
  const play = rounds === undefined ? 'Play my tune' : 'Play ' + rounds + (rounds === 1 ? ' round' : ' rounds');
  const label = id === 'tune' ? beat === null ? play : 'Stop the tune'
    : id === 'lantern' ? open ? 'Turn the lamp off' : 'Light my lantern'
    : open ? 'Close my case' : 'Open my case';
  return <div className="stack workshop">
    <div className={'workshop-object prop-' + id + (open ? ' open' : '')} role="img"
      aria-label={hiddenCase ? 'A closed pocket museum' : model.line + ' ' + model.key}>
      {hiddenCase ? <span className="case-title">Pocket museum</span> : model.groups.map((group, row) =>
        <span className="workshop-group" key={row} aria-hidden>{group.map((filled, i) =>
          <span key={i} className={'workshop-cell' + (filled ? ' filled' : '') + (row * size + i === beat ? ' beat' : '')}>
            {id === 'tune' ? '●' : id === 'museum' && filled ? (find === 0 ? '❧' : '◎') : ''}
          </span>)}</span>)}
    </div>
    <div className="row"><Btn className="small" aria-pressed={id === 'tune' ? beat !== null : open}
      onPress={id === 'tune' ? playTune : () => setOpen(!open)}>{label}</Btn></div>
    {!hiddenCase && <p className="tagline">{model.key}</p>}
  </div>;
}
