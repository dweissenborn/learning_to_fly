// Screens for the family cloud copy: who is learning on a new device, and the grown-ups' cloud card.
import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Dialog, DialogTrigger, Popover } from 'react-aria-components';
import { hosted, recoveryPath, familyLogin } from './Recovery';
import { Boarding } from './flight/Boarding';
import { Btn } from './ui';
import { db, useSettings } from './db';
import { questStatus, useQuestStatus } from './questSync';
import { cloudStatus, createAndLink, isFamily, link, listLearners, openLearner, startSomeoneNew, syncNow, useCloudStatus, useLink, type Learner } from './cloud';

/** First screen on a device with no learner yet, when a family member is signed in: carry on as someone saved, or set up someone new. */
export function WhoIsLearning({ onNew }: { onNew: () => void }) {
  const [list, setList] = useState<Learner[] | null | 'error'>(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  useEffect(() => { listLearners().then(setList, () => setList('error')); }, []);
  useEffect(() => { if (Array.isArray(list) && !list.length) onNew(); }, [list, onNew]); // nobody saved yet: straight to setup

  const pick = async (l: Learner) => {
    setBusy(l.name); setErr('');
    try { await openLearner(l.id); }
    catch {
      setBusy('');
      setErr('Could not open this game. Check the connection or use Find my progress to check the saved copy.');
    }
  };

  return <Boarding>
    <h1>Who is learning on this device?</h1>
    <p>Pick a learner to carry on where they left off. Their progress comes from your family's cloud copy.</p>
    {list === null && <p role="status">Looking for learners…</p>}
    {list === 'error' && <p role="status">The family cloud copy could not be reached. You can still set up someone new on this device.</p>}
    {Array.isArray(list) && <div className="stack">{list.map((l,i) =>
      <Btn key={l.id} className="primary big" isDisabled={!!busy} onPress={() => pick(l)}>
        {l.name}{list.some(o => o !== l && o.name === l.name) && ' · Game ' + (i+1) + ' · ' + new Date(l.created).toLocaleDateString()}
      </Btn>)}</div>}
    {busy && <p role="status">Getting {busy}'s progress…</p>}
    {err && <p role="alert">{err}</p>}
    <a className="btn small" href={recoveryPath}>Find my progress</a>
    <Btn className="quiet" isDisabled={!!busy} onPress={onNew}>Someone new</Btn>
  </Boarding>;
}

const time = (t?: number) => (t ? new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : '');

function questLine(q:ReturnType<typeof useQuestStatus>) {
  if (!q) return 'Checking side quests…';
  if (q.unreadable) return 'A side quest could not be read. Keep this device and ask a grown-up for help.';
  if (q.pending) return q.pending === 1 ? '1 side quest still needs to be sent.' : q.pending + ' side quests still need to be sent.';
  if (q.waiting) return 'New side quests will open when you return to your island.';
  if (q.saved) return q.saved === 1 ? '1 side quest backed up.' : q.saved + ' side quests backed up.';
  return 'Side quests save as you play.';
}

/** Who is signed in, and where this learner's progress is kept. Hidden where there is no sign-in, such as a local dev server. */
export function CloudCard({ name }: { name: string }) {
  const s = useCloudStatus();
  const lk = useLink();
  const quests = useQuestStatus(lk?.learner);
  const pending = useLiveQuery(() => db.outbox.count(), []);
  const [others, setOthers] = useState<Learner[] | null>(null);
  const [msg, setMsg] = useState('');
  if (!s.checked || (!hosted && s.me === undefined)) return null;
  const signIn = familyLogin;
  if (!s.me || !isFamily(s.me)) return <section className="card stack">
    <h2>Sign-in and cloud copy</h2>
    <p style={{ margin: 0 }}>This device is not signed in right now. The app keeps working and saves on this device. Sign in to keep the family cloud copy up to date and to get new versions.</p>
    <div className="row"><a className="btn primary" href={signIn}>Sign in with Microsoft</a></div>
  </section>;

  const load = () => listLearners().then(setOthers, () => setMsg('The cloud copy could not be reached. Try again when this device is online.'));
  const attempt = (f: () => Promise<unknown>) => f().catch(() => setMsg('That did not work. Check the connection and try again.'));
  const line = { idle: 'Connecting…', syncing: 'Saving…', ok: pending || quests?.pending || quests?.unreadable ? 'Changes on this device are waiting.' : `Saved at ${time(s.at)}.`,
    unconfirmed: 'The family copy has not confirmed every side quest. We will try again.', offline: 'Offline. Changes stay on this device and go up when the connection is back.',
    'signed-out': 'The sign-in has expired. Sign in again to keep the cloud copy up to date.', gone: 'This learner was removed from the cloud copy. Progress on this device is kept.' }[s.state];

  return <section className="card stack">
    <h2>Sign-in and cloud copy</h2>
    <p style={{ margin: 0 }}>Signed in as <b>{s.me.userDetails}</b>.</p>
    <a className="btn small" href={recoveryPath}>Find my progress</a>
    {lk ? <>
      <p style={{ margin: 0 }}>This device is linked to {name} in your family’s cloud copy.</p>
      <p role="status" className="tagline">{line} {questLine(quests)}</p>
      <p className="tagline">Learning records, builds, saved notes, settings and side quests back up automatically for {name}. This includes sketches, mail, island shows, Story adventures and arcade games. Use Download game backup to keep a private file with unfinished lessons and writing too.</p>
      {s.state === 'signed-out' && <a className="btn primary" href={signIn}>Sign in again</a>}
      <div className="row"><Btn className="small" onPress={() => syncNow()}>Save now</Btn><Btn className="small" onPress={load}>Switch learner</Btn></div>
      {others && <div className="row">
        {others.filter((o) => o.id !== lk.learner).map((o) => <Btn key={o.id} className="small" onPress={() => attempt(() => openLearner(o.id))}>Open {o.name}</Btn>)}
        <Btn className="small quiet" onPress={startSomeoneNew}>Someone new</Btn>
      </div>}
    </> : <>
      <p style={{ margin: 0 }}>{name}'s progress is only in this browser. Save it to the cloud copy to open it on other devices.</p>
      {s.state === 'gone' && <p role="status" className="tagline">{line}</p>}
      <div className="row"><Btn className="primary small" onPress={() => attempt(() => createAndLink(name))}>Save {name} to the cloud</Btn>
        <Btn className="small" onPress={load}>Already saved from another device?</Btn></div>
      {others && <div className="stack">
        {others.length ? others.map((o) => <div key={o.id} className="stack">
          <Btn className="primary small" onPress={() => attempt(() => openLearner(o.id))}>Open {o.name}</Btn>
          <Btn className="quiet small" onPress={() => attempt(() => link(o.id, 'join'))}>Add this device's progress to {o.name}</Btn>
        </div>)
          : <p className="tagline">Nobody is saved in the cloud copy yet.</p>}
      </div>}
    </>}
    {msg && <p role="status">{msg}</p>}
    <div className="row"><a className="btn small quiet" href="/.auth/logout?post_logout_redirect_uri=/">Sign out</a></div>
    <p className="tagline">Only Microsoft accounts invited to the family role can open the app or its cloud copy. Invite people in the Azure portal: the Static Web App, then Role management.</p>
  </section>;
}

/**
 * "Save my progress", for him. Everything is already saved on this device as he goes; this asks the browser to keep it,
 * sends it to the family copy now when this device is linked, and says plainly where it is saved.
 */
export function SaveProgress({ close }: { close?: () => void } = {}) {
  const [msg, setMsg] = useState('');
  const save = async () => {
    setMsg('Saving…');
    await navigator.storage?.persist?.().catch(() => false);
    const linked = (await db.kv.get('cloud'))?.value as {learner:string} | undefined;
    if (linked && isFamily(cloudStatus().me)) await syncNow();
    const q = linked && await questStatus(linked.learner);
    const state = !linked ? 'local' : !isFamily(cloudStatus().me) ? 'signed-out'
      : q?.unreadable ? 'unconfirmed'
      : cloudStatus().state === 'ok' && (q?.pending || await db.outbox.count()) ? 'syncing' : cloudStatus().state;
    const at = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    setMsg(state === 'ok' ? `Saved at ${at}, on this device and in your family's copy.`
      : state === 'local' ? `Saved at ${at} on this device.`
      : state === 'syncing' ? 'Saved on this device. Still sending changes to your family’s copy.'
      : state === 'unconfirmed' ? 'Saved on this device. Your family copy has not confirmed every side quest yet.'
      : state === 'gone' ? 'Saved on this device. Ask a grown-up to check the family copy.'
      : state === 'signed-out' ? `Saved at ${at} on this device. A grown-up needs to sign in again to send it to your family's copy.`
      : `Saved at ${at} on this device. The family copy was offline.`);
  };
  return <div className="stack" style={{ gap: '0.3rem' }}>
    {close ? <div className="row save-actions">
      <Btn className="primary small" onPress={save}>Save my progress</Btn>
      <Btn className="small" onPress={close}>Done</Btn>
    </div> : <Btn className="big" onPress={save}><span className="ico" aria-hidden>💾</span>Save my progress</Btn>}
    <p role="status" className="tagline" style={{ margin: 0 }}>{msg}</p>
  </div>;
}

function SaveLocation() {
  const learner = useSettings()?.name;
  const link = useLink();
  const cloud = useCloudStatus();
  const quests = useQuestStatus(link?.learner);
  const pending = useLiveQuery(() => db.outbox.count(), []);
  const status = !cloud.checked || link === undefined ? 'Checking your family copy…'
    : !link ? 'This device only. A grown-up can set up a family copy.'
    : cloud.state === 'offline' || !navigator.onLine ? 'Offline. Your changes are here on this device.'
    : !isFamily(cloud.me) || cloud.state === 'signed-out' ? 'A grown-up needs to sign in to update your family copy.'
    : cloud.state === 'unconfirmed' || quests?.unreadable ? 'Some progress is still on this device.'
    : cloud.state === 'ok' && pending === 0 && quests?.pending === 0 ? 'Family copy updated at ' + time(cloud.at) + '.'
    : 'Your family copy is updating…';
  return <>
    <strong>{learner && <span className="save-learner">{learner}</span>}{status}</strong>
    <p>{link ? questLine(quests) : 'Your side quests stay here. A grown-up can download a game backup.'}</p>
    <p>Every answer is saved the moment you give it. Keep this browser for unfinished lessons and writing.</p>
    {(hosted || cloud.me !== undefined) && <a className="btn small" href={recoveryPath}>Find my progress</a>}
  </>;
}

/** His request (2026-10-26): a save menu in the top bar while he reads or tells about today, so he can save any time. */
export function SaveMenu() {
  return <DialogTrigger>
    <Btn className="quiet small save-btn"><span aria-hidden>💾</span><span className="lbl"> Save</span></Btn>
    <Popover placement="bottom end" className="save-menu">
      <Dialog aria-label="Save" className="stack">
        {({ close }) => <>
          <SaveProgress close={close} />
          <SaveLocation />
        </>}
      </Dialog>
    </Popover>
  </DialogTrigger>;
}
