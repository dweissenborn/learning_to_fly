import { useState } from 'react';
import { Btn, SpeakBtn, StopArt, WorkshopGuest } from '@wayfinder/web/host';
import { countWords, portName, type Pick } from '../adventures';
import { cargoPlan, islandStock, PROJECTS, type BellCargo, type CargoMove } from '../bellCargo';
import type { Landing, Postbook } from '../letterVoyages';
import { PORTS } from '../letters';

const boards = (n: number) => countWords(n, 'board');
const sides = [0, 1] as const;
const pieces: Record<string, [number, number, number, number, number?][]> = {
  reef: [[31, 36, 116, 15], [31, 52, 116, 15]],
  rail: [[35, 38, 58, 13, -12], [38, 53, 58, 13, -12], [92, 26, 58, 13, -12], [95, 41, 58, 13, -12]],
  star: [[41, 33, 97, 13], [49, 46, 12, 25], [118, 46, 12, 25]],
  cape: [[42, 40, 93, 14, 32], [42, 40, 93, 14, -32]],
  nursery: [[44, 42, 12, 30], [120, 42, 12, 30], [36, 31, 104, 12]],
  fossil: [[50, 14, 77, 10], [49, 25, 10, 37], [117, 25, 10, 37], [50, 62, 77, 10]],
};
const marks: Record<string, string> = {
  reef: 'M58 33 Q64 17 76 31 Q67 41 58 33 Z M63 32 L67 26',
  rail: 'M88 26 l16 -3 2 10 -16 3 Z M89 27 l9 4 6 -7',
  star: 'M70 19 l2 -6 2 6 6 1 -5 3 2 5 -5 -3 -5 3 2 -5 -4 -3 Z',
  cape: 'M73 38 L96 26 M76 42 L99 30 M79 46 L102 34 M102 34 Q133 4 151 17',
  nursery: 'M76 18 h20 l-3 12 H79 Z M85 18 Q82 7 75 9 Q76 15 85 18 M85 18 Q90 8 98 9 Q95 15 85 18',
  fossil: 'M73 50 Q66 25 91 26 Q112 28 103 47 Q94 60 83 47 Q77 36 89 35 Q99 34 95 42 Q91 47 88 42',
};

function ProjectPicture({ port, filled }: { port: string; filled: number }) {
  const p = PROJECTS[port];
  return <svg className="cargo-picture" viewBox="0 0 180 84" role="img" aria-label={p.item + ' plan. ' + filled + ' of ' + boards(p.size) + ' in place.'}>
    <rect width="180" height="84" rx="7" fill="#f4ecdb" />
    {pieces[port].map(([x, y, w, h, angle], i) => <g key={i} className={i < filled ? 'board-in' : undefined} style={{ animationDelay: i * 65 + 'ms' }} transform={angle ? 'rotate(' + angle + ' ' + (x + w / 2) + ' ' + (y + h / 2) + ')' : undefined}>
      <rect x={x} y={y} width={w} height={h} rx="2" stroke={i < filled ? '#624126' : '#786d59'}
        strokeWidth="1.6" strokeDasharray={i < filled ? undefined : '4 3'} fill={i < filled ? '#d8a766' : 'none'} />
      {i < filled && <path d={'M' + (x + 4) + ' ' + (y + h / 2) + ' l' + (w - 8) + ' 0'} stroke="#a7743b" />}
    </g>)}
    {filled === p.size && <path d={marks[port]} fill="none" stroke="#30595d" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
  </svg>;
}

export function CargoWorkshop({ book, port, pictures }: { book: Postbook; port: string; pictures: boolean }) {
  const [detail, setDetail] = useState<{port:string; play:boolean} | null>(null);
  const opened = detail?.port === port;
  const stock = islandStock(book, port);
  if (!stock.boats) return null;
  const p = PROJECTS[port], made = Math.floor(stock.boards / p.size), left = stock.boards % p.size;
  const record = 'Your boats brought ' + boards(stock.boards) + ' in all. Each ' + p.item + ' takes ' + boards(p.size) + '.';
  const built = made + ' ' + (made === 1 ? p.item : p.plural) + ' built.';
  const next = left ? boards(left) + ' set aside. ' + boards(p.size - left) + ' to finish the next ' + p.item + '.' : '';
  const scene = made ? p.made : left ? p.part : p.start;
  return <section className="card stack letter-paper" aria-label={'Cargo workshop at ' + portName(port)}>
    <h3>The {p.item} workshop</h3>
    <div className="cargo-display">
      {pictures && <ProjectPicture port={port} filled={made ? p.size : left} />}
      {made > 0 && !opened && <WorkshopGuest port={port} pictures={pictures} invite={()=>setDetail({port,play:true})}/>}
    </div>
    <p>{scene}</p><p>{record} <b>{built}</b> {next}</p>
    {made > 0 && <details key={port} className="cargo-find" open={opened} onToggle={e => {
      if (e.currentTarget.open !== opened) setDetail(opened ? null : {port,play:false});
    }}>
      <summary>{p.try}</summary><p>{p.result}</p>
      {opened && <WorkshopGuest port={port} pictures={pictures} play={detail.play}/>}
    </details>}
    <div><SpeakBtn lines={[scene, record, built, next, ...(opened ? [p.result] : [])].filter(Boolean)}
      k={'cargo-workshop-' + port + '-' + stock.boards + '-' + opened} /></div>
  </section>;
}

export function CargoVoyage({ book, landing, index, c, pictures, act, boat, pause }: {
  book: Postbook; landing: Landing; index: number; c: BellCargo; pictures: boolean;
  act: (move: CargoMove) => void; boat: () => void; pause: () => void;
}) {
  const ports = [landing.to, landing.other], { needs, total, aboard } = cargoPlan(landing, c);
  const slot = 'bell-cargo-' + index, name = (i: Pick) => portName(ports[i]);
  const title = c.page === 'requests' ? 'Two requests for the bell boat' : c.page === 'pack' ? 'Share the cargo' :
    c.page === 'map' ? 'Sail back to the workshops' : 'Back at ' + portName(c.port!);
  const note = (i: Pick) => 'When we wrote, we had ' + boards(c.held[i]) + ' set aside. Can you send the rest?';
  const sum = c.loads[0] + ' + ' + c.loads[1] + (aboard ? ' + ' + aboard : '') + ' = ' + total;
  const receipt = (i: Pick) => name(i) + ' · ' + boards(c.loads[i]);
  const sail = (i: Pick) => <Btn key={ports[i]} onPress={() => act({ visit: ports[i] })}>{'Sail back to ' + name(i)}</Btn>;
  const art = (port: string) => pictures && <StopArt id={port} name={portName(port)} />;
  return <main className="stack letter-desk letter-voyage bell-desk cargo-desk">
    <div className="letter-heading"><div><p>Tide {index + 1} · The bell boat</p><h2>{title}</h2></div>
      {c.page === 'visit' && c.port && art(c.port)}</div>
    {c.page === 'requests' && <>
      <p>Two skiffs followed your bell. Each skipper hands you a note. The sawmill puts {boards(total)} on your boat.</p>
      {sides.map(i => { const port = ports[i], p = PROJECTS[port];
        return <article key={port} className="card stack letter-paper"><div className="letter-heading"><div>
          <p>From {PORTS.find(place => place.id === port)!.sender} at {name(i)}</p><h3>A {p.item}</h3></div>{art(port)}</div>
          <p>{p.request}</p><p>{note(i)}</p>
          <div><SpeakBtn lines={[name(i), p.request, note(i)]} k={slot + '-note-' + i} /></div></article>;
      })}
      <div><Btn className="primary big" onPress={() => act(c.sent ? 'map' : 'pack')}>{c.sent ? 'See my deliveries' : 'Load the two boats'}</Btn></div>
    </>}
    {c.page === 'pack' && <>
      <p>Load every board. You choose how many each crew gets. Use − to put one back.</p>
      <p className="cargo-aboard" role="status"><b>{boards(aboard)} still aboard</b> out of {total}.</p>
      <div className="cargo-bins">{sides.map(i => { const p = PROJECTS[ports[i]];
        return <section className="card stack letter-paper" key={i} aria-label={'Load for ' + name(i)}><h3>{name(i)}</h3>
          <p>A {p.item} takes {boards(p.size)}. The crew has {c.held[i]}.</p>
          <div className="row amount-control" role="group" aria-label={'Boards for ' + name(i)}>
            <Btn aria-label={'Put one board back from ' + name(i)} isDisabled={c.loads[i] === 0} onPress={() => act({ bin: i, change: -1 })}>−</Btn>
            <b>{boards(c.loads[i])}</b>
            <Btn aria-label={'Load one board for ' + name(i)} isDisabled={aboard === 0} onPress={() => act({ bin: i, change: 1 })}>+</Btn>
          </div>
          <div><Btn className="small" isDisabled={aboard === 0} onPress={() => act({ bin: i, change: 'rest' })}>Load the rest here</Btn></div>
        </section>;
      })}</div>
      <div className="row"><Btn className="small" aria-expanded={c.count} onPress={() => act('count')}>Count the boards with me</Btn>
        <SpeakBtn lines={[...sides.map(i => name(i) + ' wants a ' + PROJECTS[ports[i]].item + '. It takes ' + boards(PROJECTS[ports[i]].size) +
          '. They have ' + boards(c.held[i]) + '. You packed ' + c.loads[i] + '.'), boards(aboard) + ' still aboard.', ...(c.count ? [sum] : [])]}
          k={slot + '-loads-' + c.loads.join('-') + c.count} /></div>
      {c.count && <aside className="card stack count-note" aria-label="Cargo counting mat">
        {sides.map(i => <p key={i}>{name(i)} needs {boards(needs[i])} to finish. You packed {c.loads[i]}.</p>)}
        <div className="cargo-mat" aria-hidden>{[c.loads[0], c.loads[1], aboard].map((n, i) => <div key={i}><span>{i === 2 ? 'Still aboard' : name(i as Pick)}</span>
          <span className="cargo-sticks">{n ? Array.from({ length: n }, (_, j) => <i key={j} />) : '0'}</span></div>)}</div>
        <b>{sum}</b></aside>}
      <div className="row"><Btn onPress={() => act('requests')}>Reread the two requests</Btn>
        <Btn className="primary big" isDisabled={aboard !== 0} onPress={() => act('send')}>Send the cargo</Btn></div>
    </>}
    {c.page === 'map' && <><p>The skiffs have taken your loads. Sail back in either order to see what the crews made.</p>
      {sides.map(i => <article key={i} className="card stack letter-paper"><div className="letter-heading"><div><h3>{name(i)}</h3>
        <p>{boards(c.loads[i])} sent for the {PROJECTS[ports[i]].item}.{c.visits.includes(ports[i]) && ' You visited this workshop.'}</p></div>{art(ports[i])}</div>
        <div>{sail(i)}</div></article>)}
      <div className="row"><Btn onPress={() => act('requests')}>Reread the two requests</Btn>
        <SpeakBtn lines={[receipt(0), receipt(1), 'Which workshop will you visit?']} k={slot + '-map'} /></div></>}
    {c.page === 'visit' && c.port && <><p>This tide brought {boards(c.loads[c.port === ports[0] ? 0 : 1])} to {portName(c.port)}.</p>
      <CargoWorkshop book={book} port={c.port} pictures={pictures} />
      <div className="row">{sail(c.port === ports[0] ? 1 : 0)}<Btn onPress={() => act('map')}>See both deliveries</Btn></div></>}
    <div className="row"><Btn onPress={boat}>Back to the bell boat</Btn><Btn className="quiet" onPress={pause}>I need a break</Btn></div>
  </main>;
}
