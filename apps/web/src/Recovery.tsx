import { useEffect, useState } from 'react';
import { checkSignIn, deviceGames, isFamily, listLearners, openLearner, savedCopy, useCloudStatus, type Learner } from './cloud';
import { currentDb, rememberDb, switchDb } from './db';
import { Boarding } from './flight/Boarding';
import { Btn } from './ui';

export const recoveryPath = '/?recover=1';
export const familyLogin = '/.auth/login/aad?post_login_redirect_uri=' + encodeURIComponent(recoveryPath);
export const hosted = location.hostname.endsWith('.azurestaticapps.net');

type Copy = Awaited<ReturnType<typeof savedCopy>>;
const date = (value: number) => new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });

/** Separate from the game shell so looking for a learner never links, autosaves or changes a board. */
export function Recovery() {
  const status = useCloudStatus();
  const [list, setList] = useState<Learner[]>();
  const [err, setErr] = useState('');
  const [checking, setChecking] = useState('');
  const [selected, setSelected] = useState<{ learner: Learner; copy: Copy }>();
  const [opening, setOpening] = useState(false);
  const family = isFamily(status.me);
  useEffect(() => { void checkSignIn(); }, []);
  useEffect(() => {
    if (!family) return;
    let active = true;
    listLearners().then(l => { if (active) setList(l); }, () => {
      if (active) setErr('Could not reach the family copy. Check the connection and sign in again.');
    });
    return () => { active = false; };
  }, [family]);

  async function check(learner: Learner) {
    setChecking(learner.id); setErr(''); setSelected(undefined);
    try { setSelected({ learner, copy: await savedCopy(learner.id) }); }
    catch { setErr('Could not read that copy. Your open game is unchanged. Try signing in again.'); }
    finally { setChecking(''); }
  }
  async function open() {
    if (!selected) return;
    setOpening(true); setErr('');
    try { await openLearner(selected.learner.id, selected.copy); }
    catch { setOpening(false); setErr('Could not open the saved game. Check your connection and browser storage.'); }
  }

  const answers = selected?.copy.events.filter(e => e.type === 'answer') ?? [];
  const last = answers.reduce((ts, e) => Math.max(ts, e.ts), 0);
  return <div className="shell recovery"><Boarding>
    <h1>Find my progress</h1>
    {!status.checked || (family && !list && !err) ? <p role="status">Looking for saved learners…</p>
      : !family ? <p>Ask a grown-up to sign in with an invited Microsoft account. You can check your saved game before opening it.</p>
      : list && <>
        <p>{list.length ? 'Choose a name to check its saved progress. This keeps your current game separate.' :
          'No saved learners were found in this family copy. Check the account before starting a new game.'}</p>
        {list.map((l,i) => <Btn key={l.id} isDisabled={!!checking || opening} onPress={() => check(l)} aria-pressed={selected?.learner.id === l.id}>
          {l.name} · Game {i+1} · Started {date(l.created)}
        </Btn>)}
        {checking && <p role="status">Checking saved progress…</p>}
        {selected && <section className="stack" aria-label="Saved progress">
          <strong>{selected.learner.name}</strong>
          <p role="status">{answers.length} {answers.length === 1 ? 'answer' : 'answers'} · {selected.copy.notes.length} {selected.copy.notes.length === 1 ? 'note' : 'notes'}
            {last > 0 && <><br />Last answer on {date(last)}</>}</p>
          {selected.copy.quests && <p>Side quests in this family copy · {new Set(selected.copy.quests.map(q=>q.name)).size}</p>}
          {selected.copy.settings?.onboarded
            ? <Btn className="sun-btn" isDisabled={opening} onPress={open}>{opening ? 'Opening…' : 'Open saved game'}</Btn>
            : <p>Setup was not finished for this name. Check another copy.</p>}
        </section>}
      </>}
    {err && <p role="alert">{err}</p>}
    {status.checked && (!family || err) && <a className="btn sun-btn" href={familyLogin}>Sign in with Microsoft</a>}
    <LocalGames />
    <a className="btn small" href="/">Back to this device’s game</a>
  </Boarding></div>;
}

// Clearing site preferences can detach a local learner even if the database survived.
// Only inspect game databases on this origin, on request. Never combine them by nickname.
function LocalGames() {
  const [games, setGames] = useState<Awaited<ReturnType<typeof deviceGames>>>();
  const [error, setError] = useState(false);
  if (!indexedDB.databases) return null;
  async function find() {
    try { setGames(await deviceGames()); setError(false); }
    catch { setError(true); }
  }
  return <section className="stack" aria-label="Device copies">
    <Btn className="small" onPress={find}>Find games on this device</Btn>
    {error && <p role="status">Could not check this browser’s storage.</p>}
    {games?.length === 0 && <p role="status">No saved game was found in this browser.</p>}
    {games?.map(g => <Btn key={g.id} className="small" isDisabled={g.id === currentDb()}
      onPress={() => {
        try { if (g.learner) rememberDb(g.learner, g.id); switchDb(g.id); }
        catch { setError(true); }
      }}>
      {g.id === currentDb() ? 'Current' : 'Open'} · {g.name} · {g.answers} {g.answers === 1 ? 'answer' : 'answers'}
    </Btn>)}
  </section>;
}
