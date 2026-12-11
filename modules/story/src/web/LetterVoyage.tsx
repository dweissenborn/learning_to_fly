import { useState } from 'react';
import { Btn, SpeakBtn, StopArt } from '@wayfinder/web/host';
import { countWords, portName, type Pick } from '../adventures';
import { invitation } from '../encores';
import { PORTS } from '../letters';
import { StampPlace } from './BellMystery';
import { CargoWorkshop } from './BellCargo';
import { atPort, DOCKS, firstVisitLine, letterKey, memoryLine, parcel, planDelivery, type LetterTrip, type Postbook } from '../letterVoyages';

export function PortMemory({ port, book, atDock = true, pictures = false }: { port: string; book: Postbook; atDock?: boolean; pictures?: boolean }) {
  const [open, setOpen] = useState(false);
  const visits = book.landings.filter(d => atPort(d, port)).reverse();
  const originals = Object.values(book.trips).filter(t => invitation(t.id).port === port);
  const workshop = atDock && <CargoWorkshop port={port} book={book} pictures={pictures} />;
  if (!visits.length && !originals.length) return workshop;
  return <>{workshop}{atDock && <StampPlace port={port} landings={book.landings} />}<details className="card port-memory" onToggle={event => setOpen(event.currentTarget.open)}><summary>{portName(port)} remembers · {visits.length + originals.length}</summary>
    {open && <><ol>{visits.map((d, i) => {
      const trip = book.trips[d.letter], v = invitation(trip.id);
      return <li key={visits.length - i}><p>{memoryLine(book, d, port)}</p>
        <p>From {v.trails[trip.page.trail].mark} · {parcel(trip).record}</p></li>;
    })}{originals.map(t => <li key={letterKey(t.id, t.edition, t.page)}>
      <p>{firstVisitLine(t)}</p><p>{parcel(t).record}</p></li>)}</ol>
    <SpeakBtn lines={[...visits.flatMap(d => [memoryLine(book, d, port), parcel(book.trips[d.letter]).record]),
      ...originals.flatMap(t => [firstVisitLine(t), parcel(t).record])]} k={'memory-' + port + '-' + (visits.length + originals.length)} /></>}</details></>;
}

export function LetterShelf({ book, onOpen }: { book: Postbook; onOpen: (key: string) => void }) {
  const entries = Object.entries(book.trips);
  if (!entries.length) return null;
  return <section className="card stack voyage-shelf" aria-labelledby="letter-voyages"><h2 id="letter-voyages">My letter voyages</h2>
    {entries.map(([key, t]) => {
      const v = invitation(t.id), box = parcel(t);
      const port = t.step === 'landed' ? planDelivery(key, t)!.to : t.from;
      return <details key={key}><summary>{portName(port)} · {box.find} · {v.trails[t.page.trail].mark} · {countWords(box.marks, box.unit)}</summary>
        <div className="stack voyage-entry"><p>{box.source}</p><p>{box.record}</p>
          <Btn onPress={() => onOpen(key)}>{t.step === 'landed' ? 'Read my landing letter' : t.step === 'read' && t.route === null ? 'Open this letter' : 'Carry on with this letter'}</Btn></div></details>;
    })}
    {Object.keys(DOCKS).map(port => <PortMemory key={port} book={book} port={port} atDock={false} />)}
  </section>;
}

export function LetterVoyage({ trip, book, slot, pictures, change, onLand, onNext, onMystery, onSource, onShow, onBreak }: {
  trip: LetterTrip; book: Postbook; slot: string; pictures: boolean; change: (patch: Partial<LetterTrip>) => void;
  onLand: () => void; onNext: () => void; onMystery: (index: number) => void; onSource: () => void; onShow: () => void; onBreak: () => void;
}) {
  const v = invitation(trip.id), box = parcel(trip), dock = DOCKS[trip.from];
  const last = book.landings.findLast(d => d.letter === slot);
  const landed = trip.step === 'landed', port = landed ? last!.to : trip.from;
  const name = portName(port), host = PORTS.find(p => p.id === port)!.sender;
  const motif = v.act === 'tune' ? '♪' : v.act === 'lantern' ? '✦' : trip.edition.find ? '◎' : '❧';
  const welcome = last ? DOCKS[last.to].letter : v.replies[trip.page.trail];
  const route = trip.route === null ? undefined : dock.routes[trip.route], d = planDelivery(slot, trip);
  const stamp = (n: number) => countWords(n, 'stamp');
  const address = d ? 'Take ' + stamp(d.hand) + ' to ' + portName(d.to) + '. Post ' + stamp(d.post) + ' to ' + portName(d.other) + '.' : '';
  const otherStack = !d ? '' : d.post === d.hand ? 'Both stacks have ' + stamp(d.hand) + '.' :
    portName(d.post > d.hand ? d.other : d.to) + ' has ' + countWords(Math.abs(d.hand - d.post), 'more stamp') +
    ' than ' + portName(d.post > d.hand ? d.to : d.other) + '.';
  const prior = landed ? book.landings.findLast(p => p !== last && atPort(p, port)) : undefined;
  const first = landed && !prior ? Object.values(book.trips).findLast(t => invitation(t.id).port === port) : undefined;
  const remembered = prior ? memoryLine(book, prior, port) : first ? firstVisitLine(first) : '';
  const stampScene = landed && last ? DOCKS[port].atLanding[Math.min(2, last.hand)] : '';
  return <main className="stack letter-desk voyage-desk letter-voyage">
    <div className="letter-heading"><div><p>{name} · {host}</p><h2>{landed ? 'A letter from ' + name : trip.step === 'pack' ? 'Pack the picture stamps' : 'Two notes at the dock'}</h2></div>
      {pictures && <StopArt id={port} name={name} />}</div>
    {trip.step === 'read' && <>
      <article className="card stack letter-paper">{!last && <><p>{welcome}</p><p>{firstVisitLine(trip)}</p></>}<p>{dock.letter}</p>
        <SpeakBtn lines={last ? [dock.letter] : [welcome, firstVisitLine(trip), dock.letter]} k={slot + '-dock-' + port} /></article>
      <section className="card stack shore-notice"><h3>Who will you take your {box.item} to?</h3>
        <div className="voyage-trails" role="group" aria-label="Read the two requests">{dock.routes.map((r, i) =>
          <Btn key={r.to} className="voyage-trail" aria-pressed={trip.route === i} aria-labelledby={'request-job-' + i} aria-describedby={'request-line-' + i}
            onPress={() => change({ route: i as Pick })}><b id={'request-job-' + i}>{r.job} · {portName(r.to)}</b><span id={'request-line-' + i}>{r.request}</span></Btn>)}</div>
        <div className="row"><Btn className="small" aria-expanded={trip.clue} onPress={() => change({ clue: !trip.clue })}>Find a clue in the notes</Btn>
          <SpeakBtn lines={dock.routes.flatMap(r => [r.request, r.job, portName(r.to)]).concat(trip.clue ? [dock.clue] : [])} k={slot + port + '-requests-' + trip.clue} /></div>
        {trip.clue && <p>{dock.clue}</p>}</section>
      <div><Btn className="primary big" isDisabled={!route} onPress={() => change({ step: 'pack' })}>Pack for this trip</Btn></div>
    </>}
    {trip.step === 'pack' && d && <>
      <article className="card stack letter-paper"><h3>A fresh sheet for the post</h3><p>{box.record}</p><p>{box.pattern}</p>
        <p>{countWords(box.marks, box.unit)} + 1 picture of your {box.item} = {stamp(box.total)}.</p>
        <SpeakBtn lines={[box.record, box.pattern, 'That makes ' + stamp(box.total) + '.']} k={slot + '-sheet'} /></article>
      <section className="card stack"><h3>How many will you take to {portName(d.to)}?</h3>
        <p>Your {box.item} rides with you. The other stack goes by post. You can change boats when you see the two stacks.</p>
        <div className="row amount-control" role="group" aria-label="Stamps to take with me">
          <Btn aria-label="Take one fewer stamp" isDisabled={trip.hand === 0} onPress={() => change({ hand: trip.hand - 1 })}>−</Btn>
          <b>{trip.hand}</b><Btn aria-label="Take one more stamp" isDisabled={trip.hand === box.total} onPress={() => change({ hand: trip.hand + 1 })}>+</Btn></div>
        <div className="row"><Btn className="small" onPress={() => change({ hand: 0 })}>Post them all</Btn>
          <Btn className="small" onPress={() => change({ hand: Math.ceil(box.total / 2) })}>Share as evenly as I can</Btn>
          <Btn className="small" onPress={() => change({ hand: box.total })}>Take them all</Btn></div>
        <div className="voyage-count stamp-trays" aria-hidden>{[{ n: d.hand, id: d.to }, { n: d.post, id: d.other }].map(({ n, id }) =>
          <div className="voyage-count-row" key={id}><span>{portName(id)}</span><span className="voyage-marks">
            {n === 0 ? <b>0</b> : Array.from({ length: n }, (_, i) => <i className="inked" key={i}>{motif}</i>)}</span></div>)}</div>
        <p aria-live="polite">{address}</p>
        <div className="row"><Btn className="small" aria-expanded={trip.count} onPress={() => change({ count: !trip.count })}>Count my stamps</Btn>
          <SpeakBtn lines={[address, otherStack, ...(trip.count ? [d.hand + ' plus ' + d.post + ' makes ' + box.total + '.'] : [])]} k={slot + '-split-' + d.to + d.hand + trip.count} /></div>
        {trip.count && <p className="count-note">{d.hand} + {d.post} = {box.total}</p>}
        <p>{otherStack}</p><div><Btn onPress={() => change({ route: trip.route === 0 ? 1 : 0, hand: d.post })}>
          {d.post === 0 ? 'Take just my ' + box.item + ' to ' : d.post === d.hand ? 'Take the same number to ' :
            'Ride with the ' + (d.post > d.hand ? 'bigger' : 'smaller') + ' stack to '}{portName(d.other)}</Btn></div></section>
      <div className="row"><Btn onPress={() => change({ step: 'read' })}>Back to the requests</Btn>
        <Btn className="primary big" onPress={onLand}>Sail to {portName(d.to)}</Btn></div>
    </>}
    {landed && last && route && <>
      <article className="card stack letter-paper"><h3>{route.job}</h3><p>{route.scene}</p><p>{memoryLine(book, last, port)}</p><p>{stampScene}</p>
        {last.post > 0 && <p>{portName(last.other)} got {countWords(last.post, 'picture stamp')} by post. {DOCKS[last.other].byPost}</p>}
        {remembered && <blockquote>From our island book · {remembered}</blockquote>}
        <SpeakBtn lines={[route.scene, memoryLine(book, last, port), stampScene, ...(last.post ? [memoryLine(book, last, last.other), DOCKS[last.other].byPost] : []),
          ...(remembered ? [remembered] : [])]} k={slot + '-land-' + book.landings.length} /></article>
      <article className="card stack shore-notice"><h3>Two notes for your next trip</h3><p>{welcome}</p>
        <div className="row"><Btn className="primary big" onPress={onNext}>Follow the next letter</Btn>
          <SpeakBtn lines={[welcome]} k={slot + '-new-' + port} /></div></article>
      <section className="card stack bell-invite"><h3>The bell boat</h3>
        <p>{senderAt(last.to)} saw a sign on its sail. {senderAt(last.other)} saw the skipper's tally.</p>
        <div><Btn onPress={() => onMystery(book.landings.lastIndexOf(last))}>Read the two mystery letters</Btn></div></section>
    </>}
    <details className="card port-memory"><summary>Inside my travelling bag</summary>
      <p>{box.source}</p><p>{v.trails[trip.page.trail].scene}</p><p>{box.record}</p><p>{v.replies[trip.page.trail]}</p>
      <SpeakBtn lines={[box.source, v.trails[trip.page.trail].scene, box.record, v.replies[trip.page.trail]]} k={slot + '-bag'} /></details>
    <PortMemory port={port} book={book} pictures={pictures} />
    <div className="row"><Btn onPress={onSource}>Back to my island visit</Btn><Btn onPress={onShow}>Back to my harbour show</Btn>
      <Btn className="quiet" onPress={onBreak}>I need a break</Btn></div>
  </main>;
}

const senderAt = (port: string) => PORTS.find(p => p.id === port)!.sender;
