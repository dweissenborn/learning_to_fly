import { useState } from 'react';
import { Btn, saveModuleSettings, SpeakBtn, StopArt, stopSpeaking, useBookmarkState } from '@wayfinder/web/host';
import { PORTS, type Delivery } from '../letters';

export interface Mail { delivery: Delivery; stage: 'pack' | 'arrived' }
export type Inboxes = Record<string, Delivery>;
export function messageOn(d: Delivery) {
  return PORTS.find(p => p.id === d.origin)?.letters.find(l => l.id === d.letter)?.branches[d.branch]?.memory;
}

/** The child can send the same news onward as often as they like. Each island keeps its most recent card. */
export function PostBoat({ mail, inboxes, change, land }: { mail: Mail; inboxes: Inboxes; change: (m: Mail) => void; land: (id: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [counting, setCounting] = useBookmarkState('countMail', false);
  const d = mail.delivery, from = PORTS.find(p => p.id === d.from)!, to = PORTS.find(p => p.id === d.to)!;
  const copies = d.packs * d.copies, story = messageOn(d) ?? '';
  const edit = (part: Partial<Delivery>) => { stopSpeaking(); change({ stage: 'pack', delivery: { ...d, ...part } }); };
  const send = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await saveModuleSettings('story', { inboxes: { ...inboxes, [to.id]: d } });
      change({ stage: 'arrived', delivery: d }); window.scrollTo(0, 0);
    } finally { setBusy(false); }
  };
  if (mail.stage === 'arrived') return <main className="stack letter-desk">
    <div className="letter-heading"><h2>Mail for {to.name}</h2><StopArt id={to.id} name={to.name} /></div>
    <article className="card stack letter-paper"><p>From {from.name} · {from.stamp} stamp</p><p>{story}</p><p>{to.reply}</p>
      <SpeakBtn lines={[story, to.reply]} k={'mail-at-' + to.id} /></article>
    <Btn className="primary big" onPress={() => land(to.id)}>Open a letter from {to.name}</Btn>
    <Btn onPress={() => { setCounting(false); edit({ from: to.id, to: from.id }); }}>Send the news on</Btn>
  </main>;
  const howMany = d.packs === 1 ? `One envelope holds ${copies} copies.` : `${d.packs} envelopes with ${d.copies} copies in each make ${copies} copies.`;
  return <main className="stack letter-desk">
    <h2>Pack the post boat</h2>
    <article className="card stack letter-paper"><p>{story}</p><SpeakBtn lines={[story]} k="news-on-card" /></article>
    <label className="field">Where shall the news go?
      <select className="input" value={to.id} onChange={e => edit({ to: e.target.value })}>
        {PORTS.filter(p => p.id !== from.id).map(p => <option key={p.id} value={p.id}>{p.name} · {p.sender}</option>)}
      </select>
    </label>
    <section className="card stack" aria-label="Pack envelopes">
      <div className="row"><b>Envelopes · {d.packs}</b><Btn className="small" isDisabled={d.packs <= 1} onPress={() => edit({ packs: d.packs - 1 })}>One fewer</Btn>
        <Btn className="small" isDisabled={d.packs >= 6} onPress={() => edit({ packs: d.packs + 1 })}>One more</Btn></div>
      <div role="group" aria-label="Copies per envelope" className="tiles">{[2, 3].map(n =>
        <Btn key={n} className="small" aria-pressed={d.copies === n} onPress={() => edit({ copies: n })}>{n} in each</Btn>)}</div>
      <div className="mail-packets" aria-label={howMany} role="img">{Array.from({ length: d.packs }, (_, i) =>
        <span key={i} aria-hidden>{'● '.repeat(d.copies).trim()}</span>)}</div>
      <Btn className="small" aria-expanded={counting} onPress={() => setCounting(!counting)}>Count with me</Btn>
      {counting && <p aria-live="polite">{Array.from({ length: d.packs }, (_, i) => (i + 1) * d.copies).join(', ')}. {howMany}</p>}
      <SpeakBtn lines={[`The boat goes from ${from.name} to ${to.name}.`, howMany]} k={'pack-' + to.id + copies} />
    </section>
    <Btn className="primary big" isDisabled={busy} onPress={() => void send()}>Send to {to.name}</Btn>
  </main>;
}
