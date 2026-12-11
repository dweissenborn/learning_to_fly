import { useState } from 'react';
import { Btn, sfx, SpeakBtn, StopArt } from '@wayfinder/web/host';
import { countWords, portName } from '../adventures';
import { BELL, BELL_PORTS, bellTrail, newSearch, stampFinds, stampStock, type SearchMove } from '../bellBoat';
import { parcel, type Landing, type Postbook } from '../letterVoyages';
import { PORTS } from '../letters';
import { CargoVoyage, CargoWorkshop } from './BellCargo';

const sender = (port: string) => PORTS.find(p => p.id === port)!.sender;

export function StampPlace({ port, landings }: { port: string; landings: Landing[] }) {
  const stock = stampStock(landings, port), finds = stampFinds(port, stock);
  if (!finds.length) return null;
  const record = 'You left ' + countWords(stock.hand, 'stamp') + ' here. ' + countWords(stock.post, 'stamp') + ' came by post.';
  return <section className="card stack stamp-place" aria-label={'Stamp finds at ' + portName(port)}>
    <h3>What your stamps changed</h3><p>{record}</p>
    {finds.map(f => <details key={f.open}><summary>{f.open}</summary>{f.lines.map(line => <p key={line}>{line}</p>)}
      <SpeakBtn lines={[record, ...f.lines]} k={port + '-' + f.open + '-' + stock.hand + '-' + stock.post} /></details>)}
  </section>;
}

export function BellShelf({ book, onOpen }: { book: Postbook; onOpen: (i: number) => void }) {
  const [older, setOlder] = useState(false);
  const last = book.landings.length - 1;
  if (last < 0) return null;
  const entry = (d: Landing, i: number) => <Btn key={i} onPress={() => onOpen(i)}>
    {book.bellSearches?.[i]?.rang ? 'Revisit' : book.bellSearches?.[i] ? 'Carry on with' : 'Open'} tide {i + 1} · {portName(d.to)} and {portName(d.other)}</Btn>;
  return <section className="card stack voyage-shelf" aria-label="Bell boat letters"><h2>The bell boat</h2>
    {entry(book.landings[last], last)}
    {last > 0 && <details onToggle={e => setOlder(e.currentTarget.open)}><summary>Letters from earlier tides</summary>
      {older && <div className="stack">{book.landings.slice(0, last).map((d, i) => entry(d, i)).reverse()}</div>}</details>}
  </section>;
}

export function BellMystery({ book, index, pictures, move, onVoyage, onBreak }: {
  book: Postbook; index: number; pictures: boolean; move: (m: SearchMove) => void; onVoyage: () => void; onBreak: () => void;
}) {
  const d = book.landings[index], s = book.bellSearches?.[index] ?? newSearch, trail = bellTrail(d);
  if (s.step === 'cargo' && s.cargo) return <CargoVoyage key={s.cargo.page + '/' + s.cargo.port} book={book} landing={d} index={index} c={s.cargo}
    pictures={pictures} act={cargo => move({ cargo })} boat={() => move('boat')} pause={onBreak} />;
  const box = parcel(book.trips[d.letter]), sign = BELL.signs[trail.sign], slot = 'bell-' + index;
  const sighting = 'You brought your ' + box.item + ' to our dock. I remember ' + box.find + '. ' + BELL_PORTS[d.to].lookout;
  const card = trail.cards.find(c => c.port === s.port);
  const dock = card && BELL_PORTS[card.port], found = card?.port === trail.mooring;
  const place = (p: string) => pictures && <StopArt id={p} name={portName(p)} />;
  const title = s.step === 'letters' ? 'Two letters about one boat' : s.step === 'chart' ? 'Where will you look?' : 'At ' + portName(card!.port);
  const numberLine = (n: number) => 'Dock number ' + n;
  const requests = s.rang && <section className="card stack bell-invite"><h3>The bell brought two requests</h3>
    <p>{portName(d.to)} and {portName(d.other)} sent skiffs for boards.</p>
    <div><Btn className="primary" onPress={() => move({ cargo: 'open' })}>
      {s.cargo?.page === 'visit' && s.cargo.port ? 'Return to the workshop at ' + portName(s.cargo.port) :
        s.cargo?.page === 'map' ? 'Visit my cargo workshops' : s.cargo?.page === 'pack' ? 'Carry on loading the cargo' : 'Open the two cargo requests'}</Btn></div></section>;
  return <main className="stack letter-desk letter-voyage bell-desk">
    <div className="letter-heading"><div><p>Tide {index + 1}</p><h2>{title}</h2></div>{s.step === 'shore' && card && place(card.port)}</div>
    {s.step === 'letters' && <>
      <p>{BELL.opening}</p>
      <article className="card stack letter-paper"><div className="letter-heading"><div><p>From {sender(d.to)} at {portName(d.to)}</p><h3>The mark on the sail</h3></div>{place(d.to)}</div>
        <p>{sighting}</p><p>{sign.clue}</p>
        <div className="row"><Btn className="small" aria-expanded={s.hint} onPress={() => move('hint')}>Trace the sign</Btn>
          <SpeakBtn lines={[BELL.opening, sighting, sign.clue, ...(s.hint ? [sign.hint] : [])]} k={slot + '-sign-' + s.hint} /></div>
        {s.hint && <p>{sign.hint}</p>}</article>
      <article className="card stack letter-paper"><div className="letter-heading"><div><p>From {sender(d.other)} at {portName(d.other)}</p><h3>The skipper's tally</h3></div>{place(d.other)}</div>
        <p>{BELL_PORTS[d.other].counting}</p><p>{trail.tally}</p>
        <div className="row"><Btn className="small" aria-expanded={s.count} onPress={() => move('count')}>Lay out the dots</Btn>
          <SpeakBtn lines={[BELL_PORTS[d.other].counting, trail.tally, ...(s.count ? [trail.sum] : [])]} k={slot + '-tally-' + s.count} /></div>
        {s.count && <div className="stack count-note"><span className="voyage-marks bell-dots" aria-hidden>
          {Array.from({ length: trail.rub ? d.post : trail.number }, (_, i) =>
            <i key={i} className={trail.rub && i >= trail.number ? 'rubbed' : i >= d.post ? 'extra' : 'inked'} />)}</span><p>{trail.sum}</p></div>}</article>
      <div><Btn className="primary big" onPress={() => move('chart')}>Open the sailing chart</Btn></div>
    </>}
    {s.step === 'chart' && <><p>{BELL.chart}</p>
      <div className="stack"><div><Btn className="small" aria-expanded={s.pocket} onPress={() => move('pocket')}>
        {s.pocket ? 'Fold the clue slip' : 'Keep the clues beside the chart'}</Btn></div>
        {s.pocket && <aside className="card stack letter-paper" aria-label="Clues beside the chart"><p><b>{portName(d.to)}</b> · {sign.clue}</p>
          <p><b>{portName(d.other)}</b> · {trail.tally}</p>{s.count && <p>{trail.sum}</p>}
          <SpeakBtn lines={[sign.clue, trail.tally, ...(s.count ? [trail.sum] : [])]} k={slot + '-pocket'} /></aside>}</div>
      <div className="bell-chart" role="group" aria-label="Four docks on this tide">{trail.cards.map(c => {
        const name = portName(c.port), signs = BELL.signs[c.sign].name + ' · ' + numberLine(c.number);
        return <Btn key={c.port} className="tide-card" aria-label={'Sail to ' + name} aria-describedby={'dock-sign-' + c.port}
          onPress={() => move({ sail: c.port })}>{place(c.port)}<b>{name}</b><span id={'dock-sign-' + c.port}>{signs}{s.visits.includes(c.port) && ' · Visited'}</span></Btn>;
      })}</div>
      <div className="row"><Btn onPress={() => move('letters')}>Reread the two clues</Btn>
        <SpeakBtn lines={[BELL.chart, ...trail.cards.map(c => portName(c.port) + '. ' + BELL.signs[c.sign].name + '. ' + numberLine(c.number) + '.')]} k={slot + '-chart'} /></div>
    </>}
    {s.step === 'shore' && card && dock && <>
      <article className="card stack letter-paper"><h3>{found ? 'You found the bell boat' : 'A look around the dock'}</h3>
        <p>{dock.shore}</p><p>{BELL.signs[card.sign].name} · {numberLine(card.number)}</p>
        {found ? <><p>{dock.found}</p>{s.rang && <p role="status">{dock.ring} Two skiffs bring notes for you.</p>}
          <div><Btn className="primary" onPress={() => { sfx.bell(); move('ring'); }}>{s.rang ? 'Ring it again' : 'Pull the bell rope'}</Btn></div></> :
          <p>{card.sign === trail.sign ? 'The sail sign fits. Check the number in the other letter.' :
            card.number === trail.number ? 'The dock number fits. Look again at the shape on the sail.' :
            'This dock has a different sign and number. The crew lends you its chart.'}</p>}
        <SpeakBtn lines={[dock.shore, BELL.signs[card.sign].name, numberLine(card.number),
          ...(found ? [dock.found, ...(s.rang ? [dock.ring] : [])] : [sign.clue, trail.tally])]} k={slot + '-shore-' + card.port + s.rang} /></article>
      {found && requests}
      <StampPlace port={card.port} landings={book.landings} />
      <CargoWorkshop port={card.port} book={book} pictures={pictures} />
      <div className="row"><Btn onPress={() => move('chart')}>Back to the sailing chart</Btn><Btn onPress={() => move('letters')}>Reread the two clues</Btn></div>
    </>}
    {!(s.step === 'shore' && found) && requests}
    <div className="row"><Btn onPress={onVoyage}>Back to my letter voyage</Btn><Btn className="quiet" onPress={onBreak}>I need a break</Btn></div>
  </main>;
}
