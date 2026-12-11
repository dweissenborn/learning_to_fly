import { Btn, SpeakBtn, StopArt } from '@wayfinder/web/host';
import { ADVENTURES, bookLabel, buildModel, editionKey, portName, type AdventureId, type Edition } from '../adventures';
import { actKey, INVITATIONS, voyageKey, type Invitation, type IslandId, type Logbook, type Voyage } from '../encores';
import { ReturnLetter, type FollowLetter } from './IslandVoyage';
import { Workshop } from './Workshop';

export interface Act { id: AdventureId; edition: Edition }
const prop = { tune: 'The sound box', lantern: 'The paper lantern', museum: 'The pocket museum' };
const close = { tune: 'The last tap fades.', lantern: 'The lamp goes dim.', museum: 'The case closes with a soft click.' };
const curtain = 'Ada draws the harbour curtain. A ferry bell rings outside. The visitors have left notes on the front bench. Each one has a place for you aboard.';

function VisitorNote({ v, visit, pictures, label, pressed, onChoose, onLetter }: {
  v: Invitation; visit?: Voyage; pictures: boolean; label: string; pressed?: boolean; onChoose: () => void; onLetter: FollowLetter;
}) {
  const port = portName(v.port), page = visit?.pages[0];
  return <div className="stack voyage-invite"><div className="letter-heading"><div><p><b>{v.host} · {port}</b></p><p>{v.invite}</p></div>
    {pictures && <StopArt id={v.port} name={port} />}</div>
    <div className="row"><Btn className={pressed === undefined ? 'primary' : ''} aria-pressed={pressed} onPress={onChoose}>{label}</Btn>
      <SpeakBtn lines={[v.host, port, v.invite]} k={'invitation-' + v.id} /></div>
    {visit && page && <ReturnLetter voyage={visit} page={page} onLetter={onLetter} />}
  </div>;
}

export function HarbourShow({ books, acts, setActs, act, setAct, onAdventures, replies, onReply, onSail, onLetter, pictures, logbook }: {
  books: Act[]; acts: Act[]; setActs: (a: Act[]) => void; act: number | null; setAct: (n: number | null) => void; onAdventures: () => void;
  pictures: boolean; logbook: Logbook; replies: Record<string, IslandId>; onReply: (key: string, id: IslandId) => void; onSail: (v: Invitation, e: Edition) => void; onLetter: FollowLetter;
}) {
  if (act === null || !acts.length) {
    const move = (from: number, to: number) => {
      const next = [...acts]; [next[to], next[from]] = [next[from], next[to]]; setActs(next);
    };
    return <main className="stack letter-desk"><h2>Set the programme</h2>
      <p>Ada has opened the little hall by the harbour. Put your creations on stage in the order you like.</p>
      {!!acts.length && <ol className="programme">{acts.map(({ id, edition }, i) => {
        const a = ADVENTURES.find(a => a.id === id)!, versions = books.filter(b => b.id === id);
        return <li key={id} className="card stack"><h3>{i + 1}. {prop[id]}</h3>
          {versions.length > 1 ? <label className="field">Which version of {a.title}?<select className="input" value={editionKey(edition)}
            onChange={event => { const picked = versions.find(b => editionKey(b.edition) === event.target.value); if (picked) setActs(acts.map(x => x.id === id ? picked : x)); }}>
            {versions.map(b => <option key={editionKey(b.edition)} value={editionKey(b.edition)}>{bookLabel(a, b.edition)}</option>)}</select></label>
            : <p>{bookLabel(a, edition)}</p>}
          <div className="row"><Btn className="small" isDisabled={i === 0} onPress={() => move(i, i - 1)}>Move earlier</Btn>
            <Btn className="small" isDisabled={i === acts.length - 1} onPress={() => move(i, i + 1)}>Move later</Btn>
            <Btn className="small" onPress={() => setActs(acts.filter(x => x.id !== id))}>Leave out of the show</Btn></div></li>;
      })}</ol>}
      <div className="tiles">{ADVENTURES.filter(a => !acts.some(x => x.id === a.id)).map(a => {
        const ready = books.find(b => b.id === a.id);
        return ready && <Btn key={a.id} onPress={() => setActs([...acts, ready])}>Add {prop[a.id].toLowerCase()}</Btn>;
      })}</div>
      <div className="row"><Btn className="primary big" isDisabled={!acts.length} onPress={() => setAct(0)}>Open the curtain</Btn>
        <Btn onPress={onAdventures}>Back to my storybooks</Btn></div>
    </main>;
  }
  if (act >= acts.length) return <main className="stack letter-desk"><h2>The curtain call</h2>
    <div className="card stack letter-paper"><p>{close[acts[acts.length - 1].id]} {curtain}</p><SpeakBtn lines={[close[acts[acts.length - 1].id], curtain]} k="curtain-call" /></div>
    <h3>Invitations from the islands</h3><ol className="programme">{acts.map(x => {
      const key = actKey(x.id, x.edition), picked = replies[key];
      const visitors = INVITATIONS.filter(v => v.act === x.id);
      const note = (v: Invitation) => <VisitorNote key={v.id} v={v} pictures={pictures} onLetter={onLetter} visit={logbook[voyageKey(v.id, x.edition)]}
        label={'Sail to ' + portName(v.port)} onChoose={() => { onReply(key, v.id); onSail(v, x.edition); }} />;
      return <li className="card stack" key={x.id}><h3>{prop[x.id]}</h3>
        {visitors.filter(v => !picked || picked === v.id).map(note)}
        {picked && <details><summary>Read the other invitation</summary>{visitors.filter(v => picked !== v.id).map(note)}</details>}</li>;
    })}</ol>
    <div className="tiles"><Btn onPress={() => setAct(0)}>Play my show again</Btn><Btn onPress={() => setAct(null)}>Change my show</Btn></div></main>;
  const { id, edition: e } = acts[act], a = ADVENTURES.find(a => a.id === id)!;
  const size = a.make.plans[e.plan].size, line = buildModel(id, size, e.amount).line;
  const arrival = act ? close[acts[act - 1].id] : 'The curtain opens. Ada makes room on the front bench.';
  return <main className="stack letter-desk"><div className="letter-heading"><div><p>Act {act + 1} of {acts.length}</p><h2>{prop[id]}</h2></div></div>
    <section className="card stack harbour-stage"><p>{arrival}</p><div className="show-set"><Workshop key={id} adventure={a} find={e.find} amount={e.amount} size={size} slot={'show-' + id} /></div>
      <p>{line}</p><p>{a.share.visitors[e.find]}</p>
      <SpeakBtn lines={[arrival, line, a.share.visitors[e.find]]} k={'show-' + act + id} /></section>
    <section className="card stack" aria-label="Visitors at the stage door"><h3>Who will you visit after the show?</h3>
      {INVITATIONS.filter(v => v.act === id).map(v => <VisitorNote key={v.id} v={v} pictures={pictures} onLetter={onLetter} visit={logbook[voyageKey(v.id, e)]}
        label={'Choose ' + portName(v.port)} pressed={replies[actKey(id, e)] === v.id} onChoose={() => onReply(actKey(id, e), v.id)} />)}
      <p className="tagline">You can also choose at the curtain call.</p></section>
    <div className="row"><Btn onPress={() => setAct(null)}>Backstage</Btn>
      {act > 0 && <Btn onPress={() => setAct(act - 1)}>Previous act</Btn>}
      <Btn className="primary big" onPress={() => setAct(act + 1)}>{act + 1 === acts.length ? 'Take a bow' : 'Next act'}</Btn></div>
  </main>;
}
