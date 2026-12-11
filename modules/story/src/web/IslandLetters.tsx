import { PostBoat, messageOn, type Mail, type Inboxes } from './PostBoat';
import { useState } from 'react';
import { Btn, Guide, saveModuleSettings, SpeakBtn, StopArt, stopSpeaking, useBookmarkState, useModuleSettings, type Settings } from '@wayfinder/web/host';
import { PORTS, sumFor, type Letter, type Port, type Postmarks } from '../letters';
import { ADVENTURES, type AdventureId } from '../adventures';
import type { Postbook } from '../letterVoyages';
import { PortMemory } from './LetterVoyage';

interface Place {
  letter: number; stage: 'open' | 'try' | 'sent'; branch: 0 | 1; way: 'words' | 'numbers';
  tried: string[]; help: boolean; model: boolean;
}
const start = (letter: number): Place => ({ letter, stage: 'open', branch: 0, way: 'words', tried: [], help: false, model: false });
const heading = (port: Port, place?: Place) => place ? port.letters[place.letter].title : port.name;

export function IslandLetters({ settings, onShelf, onAdventure, postbook }: { settings: Settings; onShelf: () => void; onAdventure: (id: AdventureId) => void; postbook: Postbook }) {
  const [portId, setPort] = useBookmarkState<string | null>('letterPort', null);
  const [places, setPlaces] = useBookmarkState<Record<string, Place>>('letterPlaces', {});
  const [mail, setMail] = useBookmarkState<Mail | null>('postBoat', null);
  const [mailOpen, setMailOpen] = useBookmarkState('postOpen', false);
  const own = useModuleSettings<{ postmarks?: Postmarks; inboxes?: Inboxes }>('story');
  const [sending, setSending] = useState(false);
  if (!own) return null;
  const postmarks = own.postmarks ?? {};
  const port = PORTS.find(p => p.id === portId);
  const open = (id: string | null) => { stopSpeaking(); setMailOpen(false); setPort(id); window.scrollTo(0, 0); };
  const top = <header className="topbar strand-story"><h1>Island letters</h1><span className="spacer" />
    {(port || mailOpen) && <Btn className="small" onPress={() => open(null)}>All island letters</Btn>}
    <Btn className="small" onPress={() => { stopSpeaking(); onShelf(); }}>Story shelf</Btn></header>;
  const inboxes = own.inboxes ?? {};
  if (mailOpen && mail) return <>{top}<PostBoat mail={mail} inboxes={inboxes} change={setMail} land={open} /></>;
  if (!port) return <>{top}<main className="stack letter-desk">
    <p>Pick a place. Its letters take you there on paper. You can leave one open and visit another.</p>
    {mail && <Btn onPress={() => setMailOpen(true)}>Carry on with my post boat</Btn>}
    <div className="letter-rack">{PORTS.map(p => <button className="card letter-card" key={p.id} onClick={() => open(p.id)}
      aria-labelledby={'letter-port-' + p.id} aria-describedby={'letter-status-' + p.id + (inboxes[p.id] ? ' letter-mail-' + p.id : '')}>
      <StopArt id={p.id} name={p.name} /><span><b id={'letter-port-' + p.id}>{p.name}</b>
        <small id={'letter-status-' + p.id}>{places[p.id] ? 'Open again · ' + heading(p, places[p.id]) : 'From ' + p.sender}</small>
        {inboxes[p.id] && <small id={'letter-mail-' + p.id}>A postcard is here</small>}</span>
    </button>)}</div>
  </main></>;

  const place = places[port.id] ?? start(0);
  const update = (patch: Partial<Place>) => setPlaces(previous => ({ ...previous, [port.id]: { ...place, ...patch } }));
  const letter = port.letters[place.letter], branch = letter.branches[place.branch];
  const other = letter.branches[1 - place.branch];
  const earlier = port.letters[1 - place.letter], earlierPick = postmarks[earlier.id];
  const { answer, clue, model } = sumFor(letter.operation, branch.numbers);
  const words = place.way === 'words';
  const correct = words ? branch.meaning : String(answer);
  const example = words ? 'Watch. A note says “Put the cup on my desk.” I look for the action, “put”, and the place, “my desk”.' : model;
  const prompt = words ? 'What does the note ask you to do?' : branch.problem;
  const options = words ? [branch.meaning, other.meaning] : [String(answer), String(answer - 1), String(answer + 1)];
  const offset = (letter.id.length + place.branch) % options.length;
  const answers = [...options.slice(offset), ...options.slice(0, offset)];
  const solved = place.tried.includes(correct);
  const given = !solved && place.tried.length >= 2;
  const previousLine = earlierPick === undefined ? '' : earlier.branches[earlierPick].memory;
  const readKey = 'letter-' + letter.id;
  const trip = ADVENTURES.find(a => a.find.port === port.id) ?? ADVENTURES.find(a => a.make.port === port.id || a.share.port === port.id);
  const go = (next: Place) => { stopSpeaking(); update(next); window.scrollTo(0, 0); };

  const reply = async () => {
    if (sending) return;
    setSending(true);
    try {
      await saveModuleSettings('story', { postmarks: { ...postmarks, [letter.id]: place.branch } });
      go({ ...place, stage: 'sent' });
    } finally { setSending(false); }
  };
  return <>{top}<main className="stack letter-desk">
    <div className="letter-heading"><div><p>{port.name} · {port.sender}</p><h2>{letter.title}</h2></div>
      <StopArt id={port.id} name={port.name} /></div>
    <PortMemory port={port.id} book={postbook} pictures={settings.pictures} />
    {inboxes[port.id] && <details className="card letter-inbox"><summary>The postcard on the board</summary>
      <p>{messageOn(inboxes[port.id])}</p><p>{port.reply}</p>
      <SpeakBtn lines={[messageOn(inboxes[port.id]) ?? '', port.reply]} k={'board-' + port.id} /></details>}
    {place.stage === 'open' && <>
      <article className="card stack letter-paper"><p>{port.invite}</p>{previousLine && <p>{previousLine}</p>}<p>{letter.opening}</p>
        <SpeakBtn lines={[port.invite, previousLine, letter.opening, letter.choice, ...letter.branches.map(b => b.label)].filter(Boolean)} k={readKey} /></article>
      <h3>{letter.choice}</h3><div className="tiles">{letter.branches.map((b, i) =>
        <Btn key={b.label} className="big" onPress={() => go({ ...start(place.letter), stage: 'try', branch: i as 0 | 1 })}>{b.label}</Btn>)}</div>
    </>}
    {place.stage === 'try' && <>
      <div className="card stack letter-paper"><p>{branch.note}</p>
        <SpeakBtn lines={[branch.note, prompt, ...answers]} k={readKey + place.way} /></div>
      <div role="group" aria-label="How to help" className="tiles">{(['words', 'numbers'] as const).map(way =>
        <Btn key={way} aria-pressed={place.way === way} onPress={() => { if (way !== place.way) { stopSpeaking(); update({ way, tried: [], help: false, model: false }); } }}>{way === 'words' ? 'Read the note' : 'Work with numbers'}</Btn>)}</div>
      <h3>{prompt}</h3>
      <div className="tiles" role="group" aria-label="Try an answer">{answers.map(a =>
        <Btn className="big" key={a} isDisabled={solved || given || place.tried.includes(a)} onPress={() => update({ tried: [...place.tried, a] })}>{a}</Btn>)}</div>
      <div aria-live="polite">{(place.help || place.tried.length > 0) && <div className="feedback neutral"><Guide id={settings.guide} size={44} />
        <span>{solved ? 'You found it. ' : given ? 'Let’s do it together. ' : 'Try it with me. '}{words ? branch.note : clue}</span></div>}</div>
      <div className="row letter-tools"><Btn className="small" onPress={() => update({ model: !place.model })}>Watch an example</Btn>
        <Btn className="small" onPress={() => update({ help: true })}>A clue, please</Btn></div>
      {place.model && <p className="card">{example}</p>}
      {(place.help || place.model || place.tried.length > 0) && <SpeakBtn lines={[...(place.model ? [example] : []), words ? branch.note : clue]} k={readKey + '-help'} />}
      <div className="row letter-tools"><Btn onPress={() => go(start(place.letter))}>Choose another way</Btn>
        <Btn className="primary big" isDisabled={sending} onPress={() => void reply()}>See what happens</Btn></div>
    </>}
    {place.stage === 'sent' && <>
      <article className="card stack letter-paper"><p>{branch.ending}</p><SpeakBtn lines={[branch.ending]} k={readKey + '-ending'} /></article>
      <div className="tiles"><Btn className="primary big" onPress={() => go(start(1 - place.letter))}>Open the other letter · {earlier.title}</Btn>
        <Btn onPress={() => {
          const to = PORTS[(PORTS.indexOf(port) + 1) % PORTS.length];
          setMail({ stage: 'pack', delivery: { from: port.id, to: to.id, origin: port.id, letter: letter.id, branch: place.branch, packs: 2, copies: 2 } });
          setMailOpen(true); stopSpeaking(); window.scrollTo(0, 0);
        }}>Send this news by post boat</Btn>
        {trip && <Btn onPress={() => { stopSpeaking(); onAdventure(trip.id); }}>Go on an adventure · {trip.title}</Btn>}
        <Btn onPress={() => go(start(place.letter))}>Try the other choice</Btn><Btn onPress={() => open(null)}>Visit another island</Btn></div>
    </>}
  </main></>;
}

export function LetterPreview() {
  return <section className="stack"><h3>Island letters</h3>
    <p>Each place has two letters. Children can read a note, work with its numbers, or go straight to the ending. The next letter from that place remembers their choice.</p>
    {PORTS.map(port => <details key={port.id}><summary>{port.name} · {port.sender}</summary>
      <p>{port.reply}</p>
      {port.letters.map((l: Letter) => <article className="stack card" key={l.id}><h4>{l.title}</h4><p>{l.opening}</p><p>{l.choice}</p>
        {l.branches.map(b => <div key={b.label}><b>{b.label}</b><p>{b.note} {b.meaning}</p>
          <p>{b.problem} {sumFor(l.operation, b.numbers).clue}</p><p>{b.ending}</p></div>)}</article>)}</details>)}</section>;
}
