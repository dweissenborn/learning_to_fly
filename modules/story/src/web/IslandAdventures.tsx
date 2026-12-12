import { useEffect, useRef, type Dispatch, type SetStateAction } from 'react';
import { useFlightLeg, Btn, SpeakBtn, StopArt, stopSpeaking, useBookmarkState, useModuleSettings } from '@wayfinder/web/host';
import { ADVENTURES, bookLabel, buildModel, editionKey, newDraft, portName, withItem, type AdventureId, type Draft, type Edition, type Pick } from '../adventures';
import { HarbourShow, type Act } from './HarbourShow';
import { invitation, openVoyage, voyageKey, type Invitation, type IslandId, type Logbook } from '../encores';
import { IslandVoyage, VoyageShelf, type FollowLetter } from './IslandVoyage';
import { land, letterKey, nextLetter, openLetter, type Postbook } from '../letterVoyages';
import { LetterShelf, LetterVoyage, PortMemory } from './LetterVoyage';
import { bellIndex, bellView, moveSearch, newSearch, type BellView } from '../bellBoat';
import { BellMystery, BellShelf } from './BellMystery';
import { Workshop } from './Workshop';
import { messageOn, type Inboxes } from './PostBoat';

interface Trip { draft?: Draft; books: Edition[] }
type Trips = Partial<Record<AdventureId, Trip>>;
type View = { page: 'rack' | 'show' } | { page: 'trip'; id: AdventureId } | { page: 'book'; id: AdventureId; edition: Edition } | { page: 'voyage' | 'letter'; key: string } | BellView;
const blank: Trip = { books: [] };

export function IslandAdventures({ onShelf, onBreak, fromLetter, pictures, arrival, onArrive, postbook, setPostbook }: {
  onShelf: () => void; onBreak: () => void; fromLetter: boolean; pictures: boolean; arrival: AdventureId | null; onArrive: () => void;
  postbook: Postbook; setPostbook: Dispatch<SetStateAction<Postbook>>;
}) {
  const [view, setView] = useBookmarkState<View>('adventureView', { page: 'rack' });
  const [trips, setTrips] = useBookmarkState<Trips>('adventureTrips', {});
  const [acts, setActs] = useBookmarkState<Act[]>('harbourActs', []);
  const [act, setAct] = useBookmarkState<number | null>('onStage', null);
  const [replies, setReplies] = useBookmarkState<Record<string, IslandId>>('stageInvitations', {});
  const [logbook, setLogbook] = useBookmarkState<Logbook>('islandLogbook', {});
  const voyage = view.page === 'voyage' ? logbook[view.key] : undefined;
  const letter = view.page === 'letter' ? postbook.trips[view.key] : undefined;
  const index = view.page === 'bell' ? bellIndex(postbook.landings, view) : -1;
  const tide = postbook.landings[index];
  const search = tide ? postbook.bellSearches?.[index] ?? newSearch : undefined;
  const mail = useModuleSettings<{ inboxes?: Inboxes }>('story');
  const title = useRef<HTMLHeadingElement>(null);
  const a = 'id' in view ? ADVENTURES.find(a => a.id === view.id) : undefined;
  const trip = a ? trips[a.id] ?? blank : blank;
  const d = trip.draft ?? newDraft();
  const cargo = search?.step === 'cargo' ? search.cargo : undefined;
  const stageOnChart = cargo ? ['requests', 'pack', 'map', 'visit'].indexOf(cargo.page) + 3
    : search ? ['letters', 'chart', 'shore'].indexOf(search.step)
    : letter ? ['read', 'pack', 'landed'].indexOf(letter.step)
    : voyage ? ['read', 'make', 'kept'].indexOf(voyage.step)
    : view.page === 'book' ? 2 : d.step;
  useFlightLeg(stageOnChart, search ? 6 : 2);
  // A kept page earns its letter immediately, including pages saved before letter voyages existed.
  useEffect(() => {
    setPostbook(prev => {
      let next = prev;
      for (const visit of Object.values(logbook)) {
        for (const page of visit.pages) next = openLetter(next, visit.id, visit.edition, page);
      }
      return next;
    });
  }, [logbook, setPostbook]);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    return () => stopSpeaking();
  }, [view, d.step, act, voyage?.step, letter?.step, search?.step, search?.port,
    search?.step === 'cargo' && search.cargo?.page, search?.step === 'cargo' && search.cargo?.port]);
  function start(id: AdventureId) {
    setTrips(prev => {
      const t = prev[id] ?? blank;
      return t.draft ? prev : { ...prev, [id]: { ...t, draft: newDraft() } };
    });
    setView({ page: 'trip', id });
  }
  useEffect(() => { if (arrival) { start(arrival); onArrive(); } }, [arrival]);
  function change(patch: Partial<Draft>) {
    if (!a) return;
    stopSpeaking();
    setTrips(prev => {
      const t = prev[a.id] ?? blank;
      return { ...prev, [a.id]: { ...t, draft: { ...(t.draft ?? newDraft()), ...patch } } };
    });
  }
  function finish() {
    if (!a || d.find === null || d.ending === null) return;
    const edition = { find: d.find, plan: d.plan, amount: d.amount, ending: d.ending };
    setTrips(prev => {
      const books = prev[a.id]?.books ?? [];
      return { ...prev, [a.id]: { books: [edition, ...books.filter(e => editionKey(e) !== editionKey(edition))] } };
    });
    setView({ page: 'book', id: a.id, edition });
  }
  function putOnShow(id: AdventureId, edition: Edition) {
    setActs(prev => prev.some(x => x.id === id) ? prev.map(x => x.id === id ? { id, edition } : x) : [...prev, { id, edition }]);
    setAct(null);
    setView({ page: 'show' });
  }
  function sail(v: Invitation, edition: Edition) {
    const key = voyageKey(v.id, edition);
    setLogbook(prev => prev[key] ? prev : { ...prev, [key]: openVoyage(v, edition) });
    setView({ page: 'voyage', key });
  }
  const followLetter: FollowLetter = (visit, page) => {
    const key = letterKey(visit.id, visit.edition, page);
    setPostbook(prev => openLetter(prev, visit.id, visit.edition, page));
    setView({ page: 'letter', key });
  };
  function openMystery(index: number) {
    const target = bellView(postbook.landings, index);
    setPostbook(prev => moveSearch(prev, bellIndex(prev.landings, target), 'open'));
    setView(target);
  }
  const top = <header className="topbar strand-story"><h1 ref={title} tabIndex={-1}>{view.page === 'show' ? 'My harbour show' : tide ? 'The bell boat' : letter ? 'My letter voyage' : voyage ? invitation(voyage.id).title : a?.title ?? 'Island adventures'}</h1>
    <span className="spacer" />{view.page !== 'rack' && <Btn className="small" onPress={() => setView({ page: 'rack' })}>All adventures</Btn>}
    <Btn className="small" onPress={onShelf}>{fromLetter ? 'Back to my letter' : 'Story shelf'}</Btn></header>;
  const books = ADVENTURES.flatMap(a => (trips[a.id]?.books ?? []).map(edition => ({ id: a.id, edition })));
  if (view.page === 'show') return <>{top}<HarbourShow books={books} acts={acts} setActs={setActs} act={act} setAct={setAct}
    logbook={logbook} pictures={pictures} replies={replies} onReply={(key, id) => setReplies(prev => ({ ...prev, [key]: id }))} onSail={sail} onLetter={followLetter}
    onAdventures={() => setView({ page: 'rack' })} /></>;
  if (view.page === 'voyage' && voyage) return <>{top}<IslandVoyage voyage={voyage} pictures={pictures} onLetter={followLetter} postbook={postbook}
    update={next => { stopSpeaking(); setLogbook(prev => ({ ...prev, [view.key]: next })); }}
    onShow={() => setView({ page: 'show' })} onBreak={onBreak} /></>;
  if (view.page === 'letter' && letter) return <>{top}<LetterVoyage key={view.key + letter.from + letter.step} trip={letter} book={postbook} slot={view.key} pictures={pictures}
    change={patch => { stopSpeaking(); setPostbook(prev => ({ ...prev, trips: { ...prev.trips, [view.key]: { ...prev.trips[view.key], ...patch } } })); }}
    onLand={() => setPostbook(prev => land(prev, view.key))} onNext={() => setPostbook(prev => nextLetter(prev, view.key))} onMystery={openMystery}
    onSource={() => setView({ page: 'voyage', key: voyageKey(letter.id, letter.edition) })} onShow={() => setView({ page: 'show' })} onBreak={onBreak} /></>;
  if (view.page === 'bell' && tide && search) return <>{top}<BellMystery key={index + '/' + search.step + '/' + search.port}
    book={postbook} index={index} pictures={pictures} move={m => { stopSpeaking(); setPostbook(prev => moveSearch(prev, bellIndex(prev.landings, view), m)); }}
    onVoyage={() => setView({ page: 'letter', key: tide.letter })} onBreak={onBreak} /></>;
  if (!a || view.page === 'rack') return <>{top}<main className="stack adventure-desk">
    {books.length > 0 && <div className="row"><Btn className="primary" onPress={() => setView({ page: 'show' })}>Open my harbour show</Btn></div>}
    <VoyageShelf logbook={logbook} onOpen={key => setView({ page: 'voyage', key })} />
    <LetterShelf book={postbook} onOpen={key => setView({ page: 'letter', key })} />
    <BellShelf book={postbook} onOpen={openMystery} />
    <div className="adventure-rack">{ADVENTURES.map(story => {
      const t = trips[story.id] ?? blank;
      return <section className="card stack adventure-cover" key={story.id} aria-label={story.title}>
        {pictures && <img width={864} height={576} src={new URL(`../covers/${story.id}.webp`, import.meta.url).href} alt={story.cover} />}
        <h2>{story.title}</h2><p>{story.blurb}</p>
        <Btn className="big" onPress={() => start(story.id)}>{t.draft ? 'Carry on at stop ' + (t.draft.step + 1) : t.books.length ? 'Make another version' : 'Start this adventure'}</Btn>
        {!!t.books.length && <details><summary>My storybooks · {t.books.length}</summary><div className="stack">
          {t.books.map(e => <Btn key={editionKey(e)} onPress={() => setView({ page: 'book', id: story.id, edition: e })}>{bookLabel(story, e)}</Btn>)}</div></details>}
      </section>;
    })}</div>
  </main></>;
  if (view.page === 'book') {
    const e = view.edition, find = a.find.choices[e.find], ending = a.share.choices[e.ending], size = a.make.plans[e.plan].size;
    const pages = [[a.find, [a.find.opening, find.result]],
      [a.make, [withItem(a.make.opening, find.item), a.make.plans[e.plan].made, buildModel(a.id, size, e.amount).line]],
      [a.share, [withItem(a.share.opening, find.item), ending.result]]] as const;
    return <>{top}<main className="stack letter-desk"><h2>My finished storybook</h2>
      <div className="row"><Btn className="primary" onPress={() => putOnShow(a.id, e)}>Put this in my harbour show</Btn>
        <SpeakBtn lines={[a.title, ...pages.flatMap(([p, lines]) => [p.title, ...lines])]} k={'book-' + a.id + editionKey(e)} /></div>
      {pages.map(([p, lines], i) => <article className="card stack book-page" key={p.port}><div className="letter-heading"><div><p>{portName(p.port)}</p><h3>{p.title}</h3></div>
        {pictures && <StopArt id={p.port} name={portName(p.port)} />}</div>{lines.map(line => <p key={line}>{line}</p>)}
        {i === 1 && <Workshop adventure={a} find={e.find} size={size} amount={e.amount} slot={'book-' + a.id + editionKey(e)} />}</article>)}
      <Btn onPress={() => start(a.id)}>{trip.draft ? 'Back to my unfinished version' : 'Make another version'}</Btn>
    </main></>;
  }
  const stops = [a.find, a.make, a.share], stop = stops[d.step], find = a.find.choices[d.find ?? 0];
  const card = mail?.inboxes?.[stop.port], news = card && messageOn(card);
  const opening = withItem(stop.opening, find.item), size = a.make.plans[d.plan].size, model = buildModel(a.id, size, d.amount);
  const hear = [opening, ...(d.step === 0 ? [...a.find.notice, a.find.ask, ...a.find.choices.map(c => c.label)] :
    d.step === 1 ? [a.make.ask, ...a.make.plans.map(p => p.label), a.make.instruction] : [model.line, a.share.ask, ...a.share.choices.map(c => c.label)])];
  return <>{top}<main className="stack letter-desk">
    <div className="letter-heading"><div><p>Stop {d.step + 1} of 3 · {portName(stop.port)}</p><h2>{stop.title}</h2></div>
      {pictures && <StopArt id={stop.port} name={portName(stop.port)} />}</div>
    <PortMemory port={stop.port} book={postbook} pictures={pictures} />
    <div className="card stack letter-paper"><p>{opening}</p><SpeakBtn lines={hear} k={'adventure-' + a.id + d.step} /></div>
    {news && <details className="card letter-inbox"><summary>The postcard at {portName(stop.port)}</summary><p>{news}</p>
      <SpeakBtn lines={[news]} k={'adventure-mail-' + stop.port} /></details>}
    {d.step === 0 && <>
      <section className="card stack shore-notice"><h3>The notice</h3>
        {d.clue ? <><p>{a.find.question}</p><div role="group" aria-label="Lines on the notice" className="tiles">{a.find.notice.map((line, i) =>
          <Btn key={line} aria-pressed={d.line === i} onPress={() => change({ line: i })}>{line}</Btn>)}</div>
          {d.line !== null && <p role="status">{a.find.feedback[d.line]}</p>}
          <div className="row"><SpeakBtn lines={[a.find.question, ...a.find.notice, ...(d.line === null ? [] : [a.find.feedback[d.line]])]} k={'notice-' + a.id} />
            <Btn className="small" onPress={() => change({ clue: false })}>Close the clue</Btn></div></> :
          <>{a.find.notice.map(line => <p key={line}>{line}</p>)}<Btn className="small" onPress={() => change({ clue: true })}>Look for a clue</Btn></>}
      </section>
      <h3>{a.find.ask}</h3><div className="tiles">{a.find.choices.map((c, i) => <Btn key={c.label} aria-pressed={d.find === i}
        onPress={() => change({ find: i as Pick })}>{c.label}</Btn>)}</div>
      {d.find !== null && <div className="card stack letter-paper"><p role="status">{find.result}</p><SpeakBtn lines={[find.result]} k={'find-' + a.id + d.find} /></div>}
    </>}
    {d.step === 1 && <>
      <h3>{a.make.ask}</h3><div className="tiles">{a.make.plans.map((plan, i) => <Btn key={plan.label} aria-pressed={d.plan === i}
        onPress={() => change({ plan: i as Pick, amount: Math.min(d.amount, buildModel(a.id, plan.size, d.amount).max) })}>{plan.label}</Btn>)}</div>
      <section className="card stack"><p>{a.make.instruction}</p>
      <Workshop key={[a.id, d.plan, d.amount].join('-')} adventure={a} find={d.find ?? 0} size={size} amount={d.amount} slot={'draft-' + a.id} />
      <div className="row amount-control" role="group" aria-label={model.control}>
        <Btn className="small" aria-label="One fewer" isDisabled={d.amount <= model.min} onPress={() => change({ amount: d.amount - 1 })}>−</Btn>
        <b>{model.control} · {d.amount}</b><Btn className="small" aria-label="One more" isDisabled={d.amount >= model.max} onPress={() => change({ amount: d.amount + 1 })}>+</Btn>
      </div>
      <p aria-live="polite">{model.line}</p>
      <div className="row"><Btn className="small" aria-expanded={d.help} onPress={() => change({ help: !d.help })}>Count with me</Btn>
        <SpeakBtn lines={[model.line, ...(d.help ? [a.make.example, model.count] : [])]} k={'count-' + a.id + d.plan + '-' + d.amount + '-' + d.help} /></div>
      {d.help && <div className="stack count-note"><p>{a.make.example}</p><p>{model.count}</p></div>}</section>
    </>}
    {d.step === 2 && <>
      <p>{model.line}</p><h3>{a.share.ask}</h3><div className="tiles">{a.share.choices.map((c, i) => <Btn key={c.label} aria-pressed={d.ending === i}
        onPress={() => change({ ending: i as Pick })}>{c.label}</Btn>)}</div>
      {d.ending !== null && <div className="card stack letter-paper"><p role="status">{a.share.choices[d.ending].result}</p>
        <SpeakBtn lines={[a.share.choices[d.ending].result]} k={'ending-' + a.id + d.ending} /></div>}
    </>}
    <div className="row adventure-steps">
      {d.step > 0 && <Btn onPress={() => change({ step: d.step === 2 ? 1 : 0 })}>Previous stop</Btn>}
      <Btn className="primary big" isDisabled={d.step === 0 ? d.find === null : d.step === 2 && d.ending === null}
        onPress={() => d.step === 2 ? finish() : change({ step: d.step === 0 ? 1 : 2 })}>{d.step === 2 ? 'Keep my storybook' : 'Go to ' + portName(stops[d.step + 1].port)}</Btn>
    </div><Btn className="quiet" onPress={onBreak}>I need a break</Btn>
  </main></>;
}
