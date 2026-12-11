import { Btn, SpeakBtn, StopArt } from '@wayfinder/web/host';
import { ADVENTURES, portName, type Pick } from '../adventures';
import { cargo, INVITATIONS, invitation, islandPlan, keepPage, voyageKey, type Logbook, type PageMark, type Voyage } from '../encores';
import { type Postbook } from '../letterVoyages';
import { PortMemory } from './LetterVoyage';
import { Workshop } from './Workshop';

export function VoyageShelf({ logbook, onOpen }: { logbook: Logbook; onOpen: (key: string) => void }) {
  const entries = Object.entries(logbook);
  if (!entries.length) return null;
  return <section className="card stack voyage-shelf" aria-labelledby="voyage-shelf"><h2 id="voyage-shelf">My island logbook</h2>
    {INVITATIONS.map(v => {
      const visits = entries.filter(([, x]) => x.id === v.id);
      if (!visits.length) return null;
      return <details key={v.id}><summary>{v.title} · {portName(v.port)}</summary>
        {visits.map(([key, x]) => <div className="stack voyage-entry" key={key}><p>{cargo(v.act, x.edition).line}</p>
          <Btn onPress={() => onOpen(key)}>{x.step === 'kept' ? 'Read my island page' : 'Carry on with my visit'}</Btn></div>)}</details>;
    })}
  </section>;
}

export type FollowLetter = (voyage: Voyage, page: PageMark) => void;
export function ReturnLetter({ voyage, page, onLetter, open }: { voyage: Voyage; page: PageMark; onLetter: FollowLetter; open?: boolean }) {
  const v = invitation(voyage.id), last = islandPlan(v, cargo(v.act, voyage.edition).n, page.amount);
  return <details className="return-note" open={open}><summary>A note back from {v.host}</summary>
    <p>{v.replies[page.trail]}</p>{!open && <p>{last.line}</p>}
    <div className="row"><Btn className="primary" onPress={() => onLetter(voyage, page)}>Follow this letter</Btn>
      <SpeakBtn lines={[v.replies[page.trail], last.line]} k={'return-note-' + v.id + '-' + page.trail + '-' + page.amount} /></div></details>;
}

export function IslandVoyage({ voyage, update, pictures, onShow, onBreak, onLetter, postbook }: {
  voyage: Voyage; update: (v: Voyage) => void; pictures: boolean; onShow: () => void; onBreak: () => void; onLetter: FollowLetter; postbook: Postbook;
}) {
  const v = invitation(voyage.id), source = cargo(v.act, voyage.edition), plan = islandPlan(v, source.n, voyage.amount);
  const trail = v.trails[voyage.trail ?? 0], slot = voyageKey(v.id, voyage.edition);
  const book = ADVENTURES.find(a => a.id === v.act)!, e = voyage.edition;
  const rounds = v.id === 'railband' && voyage.step !== 'read' ? voyage.amount : undefined;
  const prop = { tune: 'sound box', lantern: 'paper lantern', museum: 'pocket museum' }[v.act];
  function change(patch: Partial<Voyage>) { update({ ...voyage, ...patch }); }
  const propPanel = <section className="stack" aria-label="From my harbour show"><div><Btn aria-expanded={!!voyage.propOpen}
      onPress={() => change({ propOpen: !voyage.propOpen })}>{voyage.propOpen ? 'Put away my ' : 'Try my '}{prop}</Btn></div>
      {voyage.propOpen && <div className="card"><Workshop key={slot + '-' + voyage.step + '-' + rounds} adventure={book} find={e.find} size={book.make.plans[e.plan].size}
        amount={e.amount} rounds={rounds} slot={'voyage-' + slot} /></div>}</section>;
  const place = <div className="letter-heading"><div><p>{portName(v.port)} · {v.host}</p>
    <h2>{voyage.step === 'read' ? v.document : voyage.step === 'make' ? trail.go : 'My island page'}</h2></div>
    {pictures && <StopArt id={v.port} name={portName(v.port)} />}</div>;
  const planDrawing = <div className="voyage-count" aria-hidden>{plan.rows.map(r => <div className="voyage-count-row" key={r.label}>
    <span>{r.label}</span><span className="voyage-marks">{r.spaces ? Array.from({ length: r.spaces }, (_, i) => <i key={i} className={i < r.filled ? 'inked' : ''} />) : <b>0</b>}</span></div>)}</div>;
  return <main className="stack letter-desk voyage-desk">{place}
    {voyage.step === 'read' && <>
      <div className="card stack letter-paper"><p>{source.line}</p><p>{v.opening}</p>
        <SpeakBtn lines={[source.line, v.opening, v.document, 'Which line will you follow?', ...v.trails.flatMap(t => [t.line, t.go])]} k={slot + '-map'} /></div>
      <section className="card stack shore-notice"><h3>Which line will you follow?</h3>
        <div className="voyage-trails" role="group" aria-label="Choose a trail">{v.trails.map((t, i) =>
          <Btn key={t.go} className="voyage-trail" aria-pressed={voyage.trail === i} aria-labelledby={'trail-action-' + i} aria-describedby={'trail-line-' + i}
            onPress={() => change({ trail: i as Pick })}><span id={'trail-line-' + i}>{t.line}</span><b id={'trail-action-' + i}>{t.go}</b></Btn>)}</div>
        <div><Btn className="small" aria-expanded={voyage.clue} onPress={() => change({ clue: !voyage.clue })}>Look for a clue</Btn></div>
        {voyage.clue && <div className="row"><p>{v.clue}</p><SpeakBtn lines={[v.clue]} k={slot + '-clue'} /></div>}</section>
      {voyage.trail !== null && <div className="card stack letter-paper"><p role="status">{trail.scene}</p>
        <SpeakBtn lines={[trail.scene]} k={slot + '-trail-' + voyage.trail} /></div>}
      <div><Btn className="primary big" isDisabled={voyage.trail === null} onPress={() => change({ step: 'make' })}>Go with my choice</Btn></div>
    </>}
    {voyage.step === 'make' && <>
      <div className="card stack letter-paper"><p>{trail.scene}</p><p>{source.line}</p></div>
      <section className="card stack"><h3>{v.control}</h3><p>{v.work}</p>
        <div className="row amount-control" role="group" aria-label={v.control}>
          <Btn aria-label="One fewer" isDisabled={voyage.amount <= plan.min} onPress={() => change({ amount: voyage.amount - 1 })}>−</Btn>
          <b>{voyage.amount}</b>
          <Btn aria-label="One more" isDisabled={voyage.amount >= plan.max} onPress={() => change({ amount: voyage.amount + 1 })}>+</Btn></div>
        {planDrawing}<p aria-live="polite">{plan.line}</p>
        <div className="row"><Btn className="small" aria-expanded={voyage.help} onPress={() => change({ help: !voyage.help })}>Count with me</Btn>
          <SpeakBtn lines={[trail.scene, v.work, plan.line, ...(voyage.help ? [plan.sum] : [])]} k={slot + '-plan-' + voyage.amount + voyage.help} /></div>
        {voyage.help && <p className="count-note">{plan.sum}</p>}
      </section>{propPanel}<div className="row"><Btn onPress={() => change({ step: 'read' })}>Back to the two lines</Btn>
        <Btn className="primary big" onPress={() => update(keepPage(voyage))}>See what happens</Btn></div>
    </>}
    {voyage.step === 'kept' && <>
      <article className="card stack letter-paper"><p>{source.line}</p><blockquote>{trail.line}</blockquote><p>{trail.scene}</p>
        {planDrawing}<p>{plan.line}</p><p>{plan.result}</p>
        <SpeakBtn lines={[source.line, trail.line, trail.scene, plan.line, plan.result]} k={slot + '-page-' + voyage.trail + '-' + voyage.amount} /></article>
      <p>Your visit to {trail.mark} is in your island logbook.</p>
      {voyage.trail !== null && <ReturnLetter voyage={voyage} page={{ trail: voyage.trail, amount: voyage.amount }} onLetter={onLetter} open />}
      {voyage.pages.length > 1 && <details className="card"><summary>My pages from this visit · {voyage.pages.length}</summary><div className="stack">
        {voyage.pages.map(p => <Btn key={p.trail + '-' + p.amount} aria-pressed={voyage.trail === p.trail && voyage.amount === p.amount}
          onPress={() => change(p)}>{v.trails[p.trail].go} · {v.control} · {p.amount}</Btn>)}</div></details>}
      <div className="row"><Btn onPress={() => change({ step: 'read' })}>Try another trail</Btn>
        <Btn onPress={() => change({ step: 'make' })}>Change my numbers</Btn></div>
    </>}
    {voyage.step !== 'make' && propPanel}
    <PortMemory port={v.port} book={postbook} pictures={pictures} />
    <div className="row"><Btn onPress={onShow}>Back to my harbour show</Btn><Btn className="quiet" onPress={onBreak}>I need a break</Btn></div>
  </main>;
}
