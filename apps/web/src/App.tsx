import { useLiveQuery } from 'dexie-react-hooks';
// The app shell: home island, and a calm, predictable move between screens.
import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Bookmark, loadBookmarks } from './Bookmark';
import { Dialog, Heading, Modal, ModalOverlay, ToggleButton } from 'react-aria-components';
import type { SkillId, Strand } from '@wayfinder/schema';
import { choices, dayKey, flightPeak, flightPoints, focusSkill, gate, GEAR, gearState, pictureBalance, sessionsToday, skillsOf, stepOf, strandOf } from '@wayfinder/engine';
import { applyRetention, currentDb, db, saveSettings, useAllModuleSettings, useEvents, useProgress, useSettings, type Settings } from './db';
import { SKILL, STRAND } from './content';
import { BrandMark, Guide, Island, islandOf, ISLANDS, pieceById } from './art';
import { Finish, type Reward, Session, litFrom, placedFrom } from './Session';
import { Today } from './Today';
import { Onboarding, ComfortPanel } from './Onboarding';
import { Adult } from './Adult';
import { Btn, NewThing } from './ui';
import { FEATURES, nextFeature, opinions } from './features';
import { arcStart, finishedCount, forkMigration, islandArrival, islandsReached, IslandQuest, islandView, journeyNow, JourneyMap, Keepsakes, koalasAhead, LegDots, JOURNEY, questDone } from './journey';
import { setSound, setVoice, stopSpeaking } from './media';
import { autoSave, isFamily, useCloudSync } from './cloud';
import { SaveMenu, SaveProgress, WhoIsLearning } from './CloudScreens';
import { PicturePanel } from './Pictures';
import { GearCelebration, KitPanel } from './gear';
import { MODULES } from './modules';
import { maybeSwitch, startUpdates } from './update';
import { Lounge } from './Lounge';
import { ActivitySky } from './flight/ActivitySky';
import { FlightLogo } from './flight/Boarding';
import { AirMail, IslandFlights } from './flight/AirMail';
import pilot from './flight/plane.webp';

type Screen = 'home' | 'session' | 'today' | 'adult' | 'rescout' | 'regrammar' | 'map' | 'lounge' | 'module' | 'mail' | 'stars';

interface Route {
  screen: Screen; ext?: string; strand?: Strand; mapFrom?: 'lounge'; breakFrom?: string;
  why?: 'break' | 'rapid'; waits?: string; settingsTab?: boolean;
}
const home: Route = { screen: 'home' };

function useApplySettings(s: Settings | undefined) {
  useEffect(() => {
    if (!s) return;
    const r = document.documentElement;
    if (s.theme === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = s.theme;
    r.dataset.size = String(s.size);
    r.dataset.font = s.font;
    r.dataset.spacing = s.spacing;
    const device = matchMedia('(prefers-reduced-motion: reduce)');
    const applyMotion = () => { r.dataset.motion = s.motion === 'auto' ? device.matches ? 'reduced' : 'full' : s.motion; };
    applyMotion();
    device.addEventListener('change', applyMotion);
    setSound(s.sound);
    setVoice({ rate: s.rate, voice: s.voice });
    return () => device.removeEventListener('change', applyMotion);
  }, [s]);
}

/** If a screen fails, show a calm way back instead of a blank page. Progress is already saved. */
export class Safe extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="center" style={{ minHeight: '80vh' }}><div className="card stack center" style={{ maxWidth: 460 }}>
      <h2>Something did not load.</h2>
      <p>Everything you did is saved. Let's go back to your island.</p>
      <button className="btn primary big" onClick={() => location.reload()}>Back to my island</button>
    </div></main>;
  }
}

export function App() {
  const settings = useSettings();
  const events = useEvents();
  const progress = useProgress(events, settings?.fastTrack ?? true);
  const [route, setRoute] = useState<Route>(home);
  const { screen, ext } = route;
  const [visitId] = useState(() => crypto.randomUUID());
  useEffect(() => {
    const mark = { visitId, learner: currentDb() };
    history.replaceState({ ...mark, route: home }, '');
    const back = (e: PopStateEvent) => {
      const next: Route = e.state?.visitId === visitId && e.state?.learner === currentDb() ? e.state.route : home;
      stopSpeaking(); setDialog(null);
      setRoute(next.screen === 'rescout' || next.screen === 'regrammar' ? { screen: 'adult', settingsTab: true } : next);
      window.scrollTo(0, 0);
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, [visitId]);
  const [dialog, setDialog] = useState<null | 'comfort' | 'shelf' | 'kit' | 'pictures'>(null);
  const cloud = useCloudSync();
  const [newHere, setNewHere] = useState(false);
  const [asked, setAsked] = useState<string>(); // the one "What do you think?" card for this visit
  const [visit, setVisit] = useState<string | null>(null); // LTF-36: an earlier island he is looking at
  const rewards = useLiveQuery(() => db.kv.where('key').startsWith('reward:').primaryKeys(), [], [] as string[]);
  const own = useAllModuleSettings(); // each module's own settings (LTF-39)
  useApplySettings(settings);
  // New versions switch in only on the home screen with nothing open, even while the app is in the background (LTF-64).
  const safe = useRef(false);
  safe.current = screen === 'home' && !dialog && !!settings?.onboarded;
  useEffect(() => { void startUpdates(() => safe.current); }, []);
  useEffect(() => { if (safe.current) maybeSwitch(); }, [screen, dialog, settings?.onboarded]);
  useEffect(() => { applyRetention(); }, []);
  // LTF-20: once per fork, keep the old route for a learner who was already past it when the routes arrived.
  useEffect(() => {
    if (!settings?.onboarded || !events) return;
    const fix = forkMigration(settings, finishedCount(progress));
    const arc = arcStart({ ...settings, ...fix }, finishedCount(progress)); // LTF-30
    const ashore = islandArrival({ ...settings, ...fix, ...arc }, finishedCount(progress)); // LTF-36
    if (fix || arc || ashore) void saveSettings({ ...fix, ...arc, ...ashore });
  }, [settings, events, progress]);
  useEffect(() => {
    if (isFamily(cloud.me) && cloud.link === null && settings?.onboarded && settings.name) void autoSave(settings.name);
  }, [cloud.me, cloud.link, settings?.onboarded, settings?.name]);

  // A device with no learner yet waits for the sign-in check, so it can offer the learners saved in the cloud.
  const deciding = settings && !settings.onboarded && (!cloud.checked || cloud.link === undefined);
  if (!settings || !events || !own || deciding) return <div className="center" style={{ minHeight: '100vh' }}><span style={{ width: 80 }}><BrandMark /></span></div>;
  const go = (screen: Screen, options: Omit<Route, 'screen'> = {}) => {
    const next = { ...options, screen };
    stopSpeaking();
    history.pushState({ visitId, learner: currentDb(), route: next }, '');
    setDialog(null); setRoute(next);
    window.scrollTo(0, 0);
  };
  const budgetUsed = !!settings.perDay && sessionsToday(events) >= settings.perDay;
  const on = (m: (typeof MODULES)[number]) => !m.enabled || m.enabled(own[m.id] ?? {});
  const available = MODULES.filter(on);
  const openActivity = (id: string, strand?: Strand) => {
    const m = available.find(m => m.id === id);
    if (!m) return go('home');
    if (settings.lastModule !== id) void saveSettings({ lastModule: id });
    go(m.screen ?? 'module', { ext: id, strand });
  };
  const active = screen === 'session' ? 'reading' : screen === 'today' ? 'today' : screen === 'module' ? ext : undefined;
  const nav = <nav className="activity-nav no-print" aria-label="Activities">
    <Btn className="small" aria-label="My island" onPress={() => go('home')}><span className="wide-label">My island</span><span className="short-label">Island</span></Btn>
    {available.map(m => <Btn key={m.id} className="small" autoFocus={active === m.id} aria-current={active === m.id ? 'page' : undefined}
      onPress={() => { if (active !== m.id) openActivity(m.id); }}>{m.id === 'reading' ? 'Reading' : m.id === 'today' ? 'Today' : m.title}</Btn>)}
  </nav>;
  const tools = <>{nav}<SaveMenu /></>;
  const rest = (why: 'break' | 'rapid', waits?: string) => go('lounge', { why, waits: waits ?? (active === 'reading' ? 'reading' : 'math'), breakFrom: active });

  if (!settings.onboarded && screen !== 'rescout' && screen !== 'regrammar' && isFamily(cloud.me) && !cloud.link && !newHere)
    return <div className="shell"><WhoIsLearning onNew={() => setNewHere(true)} /></div>;
  if (!settings.onboarded || screen === 'rescout' || screen === 'regrammar')
    return <div className="shell"><Onboarding settings={settings} startAt={screen === 'rescout' ? 'scout' : screen === 'regrammar' ? 'grammar' : 'hello'} onDone={() => go('home')} onSettings={settings.onboarded ? () => go('adult', { settingsTab: true }) : undefined} /></div>;
  if (active) {
    const m = available.find(m => m.id === active);
    const Activity = m?.Screen;
    return <div className={active === 'reading' ? 'shell reading-shell' : 'shell'}>
      <ActivitySky key={active} scene={active} tools={tools}>
        <ActivityEntry id={active} enabled={!!m} settings={settings} events={events} progress={progress} limited={budgetUsed && !!m?.sessions && !m.freeReading} onExit={() => go('home')}>
          {active === 'reading' ? <Session settings={settings} events={events} progress={progress} strand={route.strand} onExit={() => go('home')} onBreak={rest} />
            : active === 'today' ? <Bookmark name="today"><Today settings={settings} progress={progress} events={events} onExit={() => go('home')} /></Bookmark>
            : Activity ? <Activity settings={settings} events={events} progress={progress} onExit={() => go('home')} onBreak={rest} limited={budgetUsed} />
            : <main><p>This activity is turned off in Settings.</p><Btn onPress={() => go('home')}>Back to my island</Btn></main>}
        </ActivityEntry>
      </ActivitySky></div>;
  }
  if (screen === 'mail' || screen === 'stars') return <div className="shell"><div className="activity-tools">{tools}</div><Bookmark name="airmail"><AirMail stars={screen === 'stars'} pictures={settings.pictures} onStars={() => go('stars')} onMail={() => go('mail')} onExit={() => go('home')} /></Bookmark></div>;
  if (screen === 'lounge') return <div className="shell"><div className="activity-tools">{tools}</div><Lounge settings={settings} events={events} why={route.why ?? 'break'} waits={route.waits}
    onBack={() => openActivity(route.breakFrom ?? 'reading')} onJourney={() => go('map', { ...route, mapFrom: 'lounge' })} onHome={() => go('home')} /></div>;
  if (screen === 'map') return <div className="shell"><div className="activity-tools">{tools}</div><JourneyMap settings={settings} progress={progress} backLabel={route.mapFrom ? 'Back to the lounge' : undefined}
    onExit={() => route.mapFrom ? go('lounge', { why: route.why, waits: route.waits, breakFrom: route.breakFrom }) : go('home')} /></div>;
  if (screen === 'adult') return <div className="shell"><Adult settings={settings} events={events} progress={progress} settingsTab={route.settingsTab}
    onExit={() => go('home')} onRescout={() => go('rescout')} onGrammar={() => go('regrammar')} /></div>;

  const g = gate(progress, settings.gate);
  const lit = litFrom(progress);
  const strands: Strand[] = ['functional', 'narrative', 'philosophical'];
  const paths: Partial<Record<Strand, () => void>> = {};
  if (!budgetUsed) for (const c of choices(progress, g, Date.now())) if (c.kind === 'strand') paths[c.strand] = () => openActivity('reading', c.strand);
  const here: Partial<Record<Strand, number>> = {};
  for (const s of strands) {
    const f = focusSkill(progress, s);
    if (!progress.skills[f].everMastered && (s !== 'philosophical' || g.available)) here[s] = stepOf(f) - 1;
  }
  const shelf = strands.flatMap((s) => skillsOf(s).filter((id) => progress.skills[id].everMastered));
  const todayDone = progress.sessions.some((x) => x.finished && dayKey(x.start) === dayKey(Date.now()));
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const jn = journeyNow(finishedCount(progress), settings);
  // LTF-36: the island he is on, or an earlier one he chose to look at.
  const isles = islandsReached(jn);
  const atIsle = islandOf(jn.here.id);
  const isle = visit && isles.includes(visit) ? visit : atIsle;
  const allPlaced = placedFrom(events);
  const builtOn = (id: string) => new Set(allPlaced.filter((p) => p.island === id).map((p) => p.piece));
  const view = islandView(isle, jn, settings, lit, builtOn(isle));
  const placed = allPlaced.filter((p) => p.island === isle);
  const keepsakes = isle === 'home' ? isles.filter((id) => ISLANDS[id].keepsake).map((id) => ({ def: ISLANDS[id], done: questDone(islandView(id, jn, settings, lit, builtOn(id)).state) })) : [];
  const lastPiece = placed.at(-1);
  const story = jn.fork ? (jn.fork.kind === 'path' ? 'Captain Ada has two flight paths to Australia. Open My journey to choose one.'
    : jn.fork.kind === 'home' ? "Captain Ada's boat can take you to one more island on the way home. Open My journey to choose it." : `Sea routes leave ${jn.here.name}. Open My journey to choose which island to sail to.`)
    : jn.beat ? `${jn.beat.text}${jn.beat.cope ? ' ' + jn.beat.cope : ''}${jn.beat.choice && jn.beat.chosen === undefined ? ' Open My journey to choose a plan.' : ''}`
    : jn.trip?.done && JOURNEY.home ? JOURNEY.home.stops.at(-1)!.postcard.at(-1)!
    : jn.arc?.done && JOURNEY.arc ? `${JOURNEY.arc.done}${JOURNEY.home && !settings.homeTrip ? ' ' + JOURNEY.home.offer.text + ' Open My journey to choose.' : ''}` : `You made it to Australia. ${JOURNEY.arc ? koalasAhead(jn.after) : 'The koalas are waiting for you.'}`;
  const newThing = asked ? FEATURES.find((f) => f.id === asked) : nextFeature(events);
  const say = `${todayDone ? 'You already read today. ' : ''}${story}`;

  return <div className="shell island-shell">
    <header className="topbar island-bar">
      <FlightLogo />
      <span className="spacer" />
      <SaveMenu />
      <Btn className="quiet small" onPress={() => go('adult')}>Grown-ups</Btn>
      <Btn className="iconbtn" aria-label="Comfort settings" onPress={() => setDialog('comfort')}>⚙️</Btn>
    </header>
    <main className="home">
      <div className="basecamp stack">
        <h1>{hello}, {settings.name}!</h1>
        <div className="dispatch">
          <section className="picker stack" aria-labelledby="pick-h">
            <h2 id="pick-h" className="sr-only">What would you like to do?</h2>
            <Bookmark name="airmail"><IslandFlights onStars={() => go('stars')}>
              {available.map((m) => { const last = (settings.lastModule ?? 'reading') === m.id, full = !!m.sessions && !m.freeReading && budgetUsed && !rewards.includes('reward:' + m.id);
                return <Btn key={m.id} data-port={m.id} className={last && !full ? 'pin selected' : 'pin'}
                  aria-label={m.title + (last && settings.lastModule ? ' · Last time' : '')}
                  autoFocus={last && !full} isDisabled={full} onPress={() => openActivity(m.id)}>
                  <span className="ico" aria-hidden>{m.icon}</span>
                  <span>{m.id === 'reading' ? 'Reading' : m.id === 'today' ? 'Today' : m.title}
                    {last && settings.lastModule && <span className="pick-last">Last time</span>}</span>
                </Btn>; })}
            </IslandFlights></Bookmark>
            {budgetUsed && <p className="tagline" style={{ margin: 0 }}>That's today's session done. You can tell about today, look at your journey, or rest. More tomorrow.</p>}
          </section>
          <div className="stack logbook">
            <div className="guide-row"><Guide id={settings.guide} size={68} mood="happy" /><div className="bubble">{say}</div></div>
            <Btn className="sun-btn" onPress={() => go('mail')}><img className="mail-plane" src={pilot} alt="" />Fly the mail <span aria-hidden>➜</span></Btn>
            <Btn className="journey" onPress={() => go('map')}><span className="ico" aria-hidden>🗺️</span>My journey</Btn>
            {jn.next && !jn.fork && <LegDots now={jn} />}
          </div>
        </div>
      </div>
      <div className="stack">
        {isles.length > 1 && <div className="isle-switch" role="group" aria-label="Your islands">{isles.map((id) =>
          <ToggleButton key={id} className="btn small" isSelected={id === isle} onChange={() => setVisit(id === atIsle ? null : id)}>{ISLANDS[id].name}</ToggleButton>)}</div>}
        <Island paths={paths} placed={placed} lit={lit} here={here} peaksOpen={g.available || g.opened} stage={jn.stop} island={view.def} state={view.state} />
        <p className="muted" style={{ textAlign: 'center', margin: 0 }}>
          {placed.length ? `${isle === 'home' ? 'Your island' : view.def.name} has ${placed.length} ${placed.length === 1 ? 'thing' : 'things'} you added. The newest is the ${pieceById.get(lastPiece!.piece)?.name.toLowerCase()}.` : `Finish a session to add your first thing to ${isle === 'home' ? 'the island' : view.def.name}.`}
        </p>
        {view.def.steps.length > 0 && <IslandQuest def={view.def} state={view.state} current={view.current} />}
        {keepsakes.length > 0 && <Keepsakes items={keepsakes} />}
      </div>
      <aside className="side">
        <div className="hero-actions">
          <Btn className="big" onPress={() => setDialog('shelf')}><span className="ico" aria-hidden>⭐</span>Things I can do · {shelf.length}</Btn>
          <Btn className="big kit" onPress={() => setDialog('kit')}><span className="ico" aria-hidden>🎒</span>Flight kit · {gearState(flightPoints(events), flightPeak(events)).owned.length} of {GEAR.length}</Btn>
          <Btn className="big" onPress={() => setDialog('pictures')}><span className="ico" aria-hidden>🎨</span>Draw a picture · {Math.max(0, pictureBalance(events))} points</Btn>
          <SaveProgress />
        </div>
        {newThing && <NewThing key={newThing.id} feature={newThing} answered={opinions(events).has(newThing.id)} onShown={setAsked} />}
        <section className="paths" aria-label="Your paths">
          {strands.map((s) => {
            const f = focusSkill(progress, s);
            const closed = s === 'philosophical' && !g.available;
            return <div key={s} className={`path strand-${s}`}>
              <span className="pico" aria-hidden>{STRAND[s].icon}</span>
              <div>
                <div className="pname">{STRAND[s].region}{closed ? ' · coming up' : ''}{isle !== 'home' && <span className="muted"> · {view.def.names[s === 'functional' ? 'town' : s === 'narrative' ? 'forest' : 'peaks']} here</span>}</div>
                <div className="stones" role="img" aria-label={`${lit[s].filter(Boolean).length} of 6 steps done`}>
                  {lit[s].map((on, i) => <span key={i} className={`stone ${on ? 'lit' : ''} ${here[s] === i ? 'here' : ''}`} aria-hidden>{i + 1}</span>)}
                </div>
                <div className="tagline">{closed ? STRAND[s].short : progress.skills[f].everMastered ? 'All steps done. Reviews keep them strong.' : `Next: ${SKILL[f].name}`}</div>
                <Btn className="small path-go" isDisabled={!paths[s]}
                  onPress={paths[s]}>Visit {STRAND[s].region}</Btn>
              </div>
            </div>;
          })}
          {MODULES.filter((m) => m.HomePath && on(m)).map((m) => { const Path = m.HomePath!; return <div key={m.id} className="module-path"><Path events={events} /><Btn className="small path-go" isDisabled={budgetUsed && !m.freeReading} onPress={() => openActivity(m.id)}>Visit {m.title}</Btn></div>; })}
        </section>
      </aside>
    </main>

    <GearCelebration peak={flightPeak(events)} guide={settings.guide} seen={settings.kitSeen ?? 0} />
    <ModalOverlay className="overlay" isOpen={!!dialog} onOpenChange={(o) => !o && setDialog(null)} isDismissable>
      <Modal><Dialog className="dialog island-dialog">
        <div className="dialog-head">
          <Heading slot="title">{dialog && { comfort: 'How do you like it?', pictures: 'Draw a picture', kit: 'Flight kit', shelf: 'Things I can do' }[dialog]}</Heading>
          <Btn className="primary small" autoFocus onPress={() => setDialog(null)}>Done</Btn>
        </div>
        {dialog === 'comfort' && <ComfortPanel settings={settings} />}
        {dialog === 'pictures' && <PicturePanel events={events} settings={settings} />}
        {dialog === 'kit' && <KitPanel points={flightPoints(events)} peak={flightPeak(events)} guide={settings.guide} />}
        {dialog === 'shelf' && <>
          {!shelf.length && <p>Your shelf fills up as you learn. Each skill you master adds a line here.</p>}
          <ul className="shelf" style={{ padding: 0 }}>{shelf.map((id: SkillId) => <li key={id} className={`strand-${strandOf(id)}`}><span aria-hidden>{STRAND[strandOf(id)].icon}</span>{SKILL[id].ican}</li>)}</ul></>}
      </Dialog></Modal>
    </ModalOverlay>
  </div>;
}

/** The session that uses the last slot can still show its finish and island reward. */
function ActivityEntry({ id, enabled, limited, children, onExit, settings, events, progress }: {
  id: string; enabled: boolean; limited: boolean; children: ReactNode; onExit: () => void;
  settings: Settings; events: NonNullable<ReturnType<typeof useEvents>>; progress: ReturnType<typeof useProgress>;
}) {
  const [reward, setReward] = useState<Reward | null>();
  useEffect(() => { let here = true; void Promise.all([db.kv.get('reward:' + id), loadBookmarks()]).then(([row]) => { if (here) setReward(row?.value as Reward ?? null); });
    return () => { here = false; }; }, [id]);
  const [restDay] = useState(limited);
  if (reward === undefined) return null;
  if (enabled && reward) return <Finish {...reward} events={events} progress={progress} settings={settings} onExit={onExit} />;
  return restDay ? <main className="card stack"><h1>More practice tomorrow</h1><p>Your place is saved. You can tell about today or explore your island.</p><Btn onPress={onExit}>Back to my island</Btn></main> : children;
}
