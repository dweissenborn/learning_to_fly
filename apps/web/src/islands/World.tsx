import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Bookmark } from '../Bookmark';
import { islandDescription, type IslandDef, type IslandProps, type IslandState } from '../art';
import { IslandFlights } from '../flight/AirMail';
import { sfx, stopSpeaking } from '../media';
import { Btn, SpeakBtn } from '../ui';
import { Invitation } from './AnimalStory';
import { encounters } from './atlas';
import { Landscape, scenes } from './Landscape';
import { Miniature, Reaction, reactions } from './Miniature';
import { plotsFor, type Plot } from './plots';
import type { Spot } from './setting';

type WorldProps = IslandProps & {
  onPlay?: () => void;
  island: IslandDef; state: IslandState; children?: ReactNode; builds?: boolean; previousJourney?: boolean; onFriend?: () => void; onStars?: () => void;
};

const position = ([x,y]: Spot) => ({ left: x / 10 + '%', top: y / 5.6 + '%' });
const pathsByRegion = { functional: 'town', narrative: 'forest', philosophical: 'peaks' } as const;

// Follow the order the learner built in. Each stop waits for a button press.
function BuildRoute({ stops }: { stops: Plot[] }) {
  const path = stops.map(({ spot: [x,y] }, i) => {
    if (i === 0) return 'M' + x + ' ' + y;
    const [a,b] = stops[i-1].spot;
    return 'Q' + (a+x)/2 + ' ' + ((b+y)/2 - Math.min(Math.abs(a-x)/4, 72)) + ' ' + x + ' ' + y;
  }).join('');
  return <svg className="build-route" viewBox="0 0 1000 560" fill="none" strokeLinecap="round" aria-hidden>
    <path d={path} stroke="#132e49" strokeWidth="7" opacity=".7" />
    <path d={path} stroke="#fff6b0" strokeWidth="5" strokeDasharray="4 13" />
  </svg>;
}

function Trail({ island, state, lit, here, paths, peaksOpen }: WorldProps) {
  const steps = state.done;
  if (island.id !== 'home') return <div className="isle-trail" aria-label={island.name + ' quest progress'} role="group">
    <strong>Island quest</strong>
    <div className="step-line" aria-hidden>
      {steps.map((done,i) => <span key={i} data-lit={done} data-next={steps.indexOf(false) === i}>{done ? '✓' : i + 1}</span>)}
    </div>
    <span>{steps.filter(Boolean).length} of {steps.length}</span>
  </div>;
  return <div className="trail-paths">
    {(['functional','narrative','philosophical'] as const).map(s => {
      const name = island.names[pathsByRegion[s]];
      const closed = s === 'philosophical' && !peaksOpen;
      const contents = <>{name}{closed && <span aria-hidden> 🔒</span>}
        <span className="step-line" aria-hidden>
          {lit[s].map((done,i) => <span key={i} data-lit={done} data-next={here[s] === i} />)}
        </span>
      </>;
      const progress = name + ' · ' + (closed ? 'coming up' : lit[s].filter(Boolean).length + ' of 6 lit');
      return paths?.[s] ? <Btn key={s} className="small" aria-label={'Explore ' + progress} onPress={paths[s]}>{contents}</Btn>
        : <div role="img" key={s} aria-label={progress}>{contents}</div>;
    })}
  </div>;
}

export function World(props: WorldProps) {
  const { island, state, placed, peaksOpen, placing, builds, fresh, onFriend, onStars } = props;
  const { id } = island;
  const { plots, sites } = plotsFor(island, state, placed, placing && { piece: placing.piece, peaksOpen });
  const [active, setActive] = useState<{ id: string; turn: number; to: { x: number; y: number } }>();
  const [page, setPage] = useState(0);
  const selected = plots.find(p => p.id === (active?.id ?? fresh));
  const stops = plots.filter(p => p.built);
  const at = selected ? stops.indexOf(selected) : -1;
  const touring = onFriend && at >= 0 && stops.length > 1;
  const last = placed.at(-1);
  const description = islandDescription(island,state) + ' ' + encounters[id].friend + '.';
  const layer = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const wasBuilding = useRef(builds);
  const startingRoute = useRef(false);
  // Only reset the painting on an island change. Keep the activity buttons
  // mounted, or their initial focus pulls him away from the island switcher.
  useLayoutEffect(() => { setActive(undefined); setPage(0); }, [id]);
  const celebrating = !!fresh && !!selected && !active;
  useLayoutEffect(() => {
    if (celebrating) note.current?.querySelector('button')?.focus({ preventScroll: true });
    if (startingRoute.current) {
      note.current?.querySelector<HTMLButtonElement>('.next-stop')?.focus({ preventScroll: true });
      startingRoute.current = false;
    }
    const rect = layer.current?.getBoundingClientRect();
    if (!rect || (!active && !celebrating)) return;
    const bottom = note.current?.getBoundingClientRect().bottom ?? rect.bottom;
    if (rect.top < (onFriend ? 0 : 100) || bottom > innerHeight) layer.current?.scrollIntoView({ block: 'start' });
    const excess = (note.current?.getBoundingClientRect().bottom ?? 0) - innerHeight;
    if (excess > 0) window.scrollBy(0, excess + 8);
  }, [active, celebrating]);
  useLayoutEffect(() => {
    if (!placing) return;
    layer.current?.querySelector<HTMLButtonElement>('.site')?.focus({ preventScroll: true });
    layer.current?.scrollIntoView({ block: 'start' });
  }, [page, !!placing]);
  useLayoutEffect(() => {
    // Reveal the route only when opening My builds. On return the island
    // restores focus to the arcade or animal that opened the side trip.
    if (builds && !wasBuilding.current) list.current?.scrollIntoView({ block: 'nearest' });
    wasBuilding.current = builds;
  }, [builds]);
  const focus = (p: Plot) => {
    const [x,y] = p.spot;
    stopSpeaking();
    setActive({ id: p.id, turn: (active?.turn ?? 0) + 1, to: { x, y } });
    if (reactions[p.piece]?.[0] === 'music') sfx.bell(); else sfx.place();
  };
  // Offer a few separated spots at once. Save the chosen ground tile.
  const options = sites.slice(page*4, page*4+4);
  const showList = builds && !placing && plots.length > 0;
  const caption = selected ? reactions[selected.piece]?.[1] : undefined;
  const progress = touring ? 'Stop ' + (at+1) + ' of ' + stops.length : '';
  const scene = <IslandFlights key={id} landscape={id === 'home' ? undefined : scenes[id]} description={description} destination={selected ? active?.to : undefined}
        onFriend={onFriend} onStars={onStars}>
        <Landscape id={id} />
        <div ref={layer} className="build-layer" role="group" aria-label={island.name + ' places'}>
          {builds && stops.length > 1 && <BuildRoute stops={stops} />}
          {plots.map((p,i) => {
            const lit = selected?.id === p.id;
            return <button type="button" key={p.id} aria-label={(p.built ? 'Visit your ' + p.name.replace(/^the /i, '') : 'Visit ' + p.name) + ' · ' + p.region}
              className="build" data-kind={p.piece} data-earned={p.built} data-fresh={fresh === p.id}
              data-id={p.id} aria-pressed={lit} disabled={!!placing}
              data-stop={builds && p.built ? i+1 : undefined} style={{ ...position(p.spot), width: p.size / 10 + '%' }} onClick={() => focus(p)}>
              <span key={lit ? active?.turn ?? 0 : -1} className="build-art" data-effect={lit ? reactions[p.piece]?.[0] : undefined}>
                <Miniature piece={p.piece} />
                {lit && <Reaction piece={p.piece} />}
              </span>
            </button>;
          })}
          {placing && options.map(({ tile, name, spot },i) => <button key={tile.r + '-' + tile.c} type="button"
            className="site" style={position(spot)} onClick={() => placing.onPlace(tile.c,tile.r)}
            aria-label={'Put it here: ' + name + ', spot ' + (tile.r+1) + '-' + (tile.c+1)}>{i+1}</button>)}
        </div>
        {onFriend && <Bookmark name={'animal-' + id}><Invitation id={id} onPress={onFriend} /></Bookmark>}
      </IslandFlights>;
  return <>
    {onStars ? scene : <Bookmark name="airmail" key={id}>{scene}</Bookmark>}
    {placing ? <div className="site-list">
      {options.map(({tile,name},i) => <Btn className="small" key={i} onPress={() => placing.onPlace(tile.c,tile.r)}>{i+1} · {name}</Btn>)}
      {sites.length > 4 && <Btn className="small" onPress={() => setPage(options.at(-1) === sites.at(-1) ? 0 : page+1)}>Other spots ↻</Btn>}
    </div> : <>
      {selected && <div ref={note} className="place-note" aria-live="polite">
        <Miniature piece={selected.piece} /><div><b>{selected.name}</b> · {selected.region}<br />{caption}</div>
        {touring && <div className="stop-count">{progress}</div>}
        <Btn className="small" onPress={() => focus(selected)}>Again</Btn>
        {selected.piece === 'arcade' && props.onPlay && <Btn className="primary small" onPress={props.onPlay}>Play here</Btn>}
        {touring && <Btn className="primary small next-stop" onPress={() => focus(stops[(at+1) % stops.length])}>
          {at+1 === stops.length ? 'First stop' : 'Next stop'} <span aria-hidden>➜</span>
        </Btn>}
        {onFriend && <SpeakBtn className="small" lines={[progress,selected.name,selected.region,caption ?? ''].filter(Boolean)} k={'visit-' + selected.id} label="" />}
        {onFriend && <Btn className="small" aria-label="Close place" onPress={() => {
          stopSpeaking();
          layer.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
          setActive(undefined);
        }}>×</Btn>}
      </div>}
      {builds && (showList ? <div className="collection">
        <div ref={list} className="build-key">
          {stops.length > 0 && <span>My builds</span>}
          {stops.length < plots.length && <span className="quest-key">Quest places</span>}
          {stops.length > 1 && at < 0 && <Btn className="small primary" onPress={() => { startingRoute.current = true; focus(stops[0]); }}>Fly my route <span aria-hidden>➜</span></Btn>}
        </div>
        <div className="built-list" role="group" aria-label="My island collection">
        {plots.map((p,i) => <Btn key={p.id} className="small" aria-pressed={selected?.id === p.id} onPress={() => focus(p)}>
          <Miniature piece={p.piece} /><span>{p.name}<small>{!p.built ? 'Quest' : (i+1) + ' · ' + (p.id === last?.id ? 'Newest' : p.region)}</small></span>
        </Btn>)}
        </div>
      </div> : <p className="no-builds">Finish a session to choose something to build here.</p>)}
      {props.children}
      {props.previousJourney ? <div className="isle-trail">A visit to {island.name} from another journey</div> : <Trail {...props} />}
    </>}
  </>;
}
