import { ADVENTURES, buildModel, editionKey, type Adventure, type Draft, type Edition } from './adventures';
import { bellIndex, bellTrail, bellView, type BellSearch, type BellView } from './bellBoat';
import { cargoPlan, PROJECTS, type BellCargo, type Pair } from './bellCargo';
import { BOOK, stepsOf } from './book';
import { actKey, cargo, INVITATIONS, islandPlan, voyageKey, type Invitation, type PageMark, type Voyage } from './encores';
import { PORTS, sumFor } from './letters';
import { DOCKS, letterKey, parcel, type Landing, type LetterTrip, type Postbook } from './letterVoyages';

// Backups can come from a file. Rebuild only game values, including the dynamic keys and
// answer labels, from the same choices, plans and letters as the game.
type Fields = Record<string, unknown>;
const record = (x: unknown): x is Fields => !!x && typeof x === 'object' && !Array.isArray(x);
const fields = (x: unknown) => record(x) ? x : {};
const list = (x: unknown): unknown[] => Array.isArray(x) ? x : [];
const int = (x: unknown, min: number, max: number): x is number => typeof x === 'number' && Number.isSafeInteger(x) && x >= min && x <= max;
const pick = (x: unknown) => x === 0 || x === 1;
const port = (x: unknown) => PORTS.find(p => p.id === x);
const dock = (x: unknown): x is string => typeof x === 'string' && Object.hasOwn(DOCKS, x);
const adventure = (id: unknown) => ADVENTURES.find(a => a.id === id);
const invite = (id: unknown) => INVITATIONS.find(v => v.id === id);
const names = (x: unknown, allowed: string[]) => [...new Set(list(x).filter((s): s is string => typeof s === 'string' && allowed.includes(s)))];

function unique<T>(values: T[], key: (v: T) => string) {
  const seen = new Set<string>();
  return values.filter(v => {
    const k = key(v);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

function edition(a: Adventure, raw: unknown): Edition | undefined {
  const { find, plan, amount, ending } = fields(raw);
  if (!pick(find) || !pick(plan) || !pick(ending)) return;
  const { min, max } = buildModel(a.id, a.make.plans[plan].size, 1);
  if (int(amount, min, max)) return { find, plan, amount, ending };
}

function draft(a: Adventure, raw: unknown): Draft | undefined {
  const d = fields(raw), { step, find, ending, line } = d;
  const e = edition(a, { find: find ?? 0, plan: d.plan, amount: d.amount, ending: ending ?? 0 });
  if (e && (step === 0 || step === 1 || step === 2) && (pick(find) || (find === null && step === 0)) &&
      (pick(ending) || ending === null) && (line === null || int(line, 0, a.find.notice.length - 1))) {
    return { ...e, step, find, ending, line, clue: d.clue === true, help: d.help === true };
  }
}

function pageFor(v: Invitation, e: Edition, raw: unknown): PageMark | undefined {
  const { trail, amount } = fields(raw);
  const { min, max } = islandPlan(v, cargo(v.act, e).n, 2);
  if (pick(trail) && int(amount, min, max)) return { trail, amount };
}

function voyage(key: string, x: Fields): Voyage | undefined {
  const v = invite(x.id), { step, trail } = x;
  if (!v || !(step === 'read' || step === 'make' || step === 'kept') || !(pick(trail) || (trail === null && step === 'read'))) return;
  const e = edition(adventure(v.act)!, x.edition);
  if (!e || voyageKey(v.id, e) !== key) return;
  const current = pageFor(v, e, { trail: trail ?? 0, amount: x.amount });
  if (!current) return;
  const pages = list(x.pages).flatMap(p => pageFor(v, e, p) ?? []);
  return { id: v.id, edition: e, step, trail, amount: current.amount, clue: x.clue === true, help: x.help === true,
    ...(typeof x.propOpen === 'boolean' && { propOpen: x.propOpen }), pages };
}

// A letter view points into the other bookmark, so validate its key independently.
function letterOrigin(key: unknown) {
  if (typeof key !== 'string') return;
  const [id, book, mark] = key.split('/', 3), v = invite(id);
  if (!v || !book || !mark) return;
  const [find, plan, amount, ending] = book.split('-', 4).map(Number);
  const e = edition(adventure(v.act)!, { find, plan, amount, ending });
  const [trail, n] = mark.split('-', 2).map(Number);
  const page = e && pageFor(v, e, { trail, amount: n });
  if (e && page && letterKey(v.id, e, page) === key) return { id: v.id, edition: e, page };
}

function savedBell(index: number, raw: unknown, shelf: unknown): BellView | undefined {
  // Filtering a damaged older save can shift the original numeric bookmark.
  const positions: number[] = [];
  const book = postbook(fields(shelf).islandLetterVoyages, undefined, positions);
  if (raw !== undefined) {
    const x = fields(raw), origin = letterOrigin(x.letter);
    const d = origin && landing(x, origin);
    if (!d || !int(x.occurrence, 0, index)) return;
    const view: BellView = { page: 'bell', index, tide: { ...d, occurrence: x.occurrence } };
    if (!book) return view;
    const resolved = bellIndex(book.landings, view);
    if (resolved >= 0) return { ...view, index: resolved };
  } else if (!book) return { page: 'bell', index };
  else if (positions[index] !== undefined) return bellView(book.landings, positions[index]);
}

function adventures(main: Fields, other: Fields, sourceShelf?: unknown): Fields {
  const saved: Fields = {}, trips: Fields = {}, replies: Fields = {}, log: Record<string, Voyage> = {};
  function prop(slot: string) {
    const key = 'prop-' + slot;
    const value = main[key] ?? other[key];
    if (typeof value === 'boolean') saved[key] = value;
  }
  for (const a of ADVENTURES) {
    const versions = [main, other].map(x => fields(x.adventureTrips)[a.id]).filter(record);
    if (versions.length) {
      const books = unique(versions.flatMap(t => list(t.books).flatMap(b => edition(a, b) ?? [])), editionKey);
      const current = draft(a, versions[0].draft);
      trips[a.id] = { books, ...(current && { draft: current }) };
      for (const e of books) {
        prop('book-' + a.id + editionKey(e));
        const key = actKey(a.id, e);
        const v = invite(fields(main.stageInvitations)[key]) ?? invite(fields(other.stageInvitations)[key]);
        if (v?.act === a.id) replies[key] = v.id;
      }
    }
    prop('draft-' + a.id);
    prop('show-' + a.id);
  }
  for (const x of [main, other]) {
    if (record(x.adventureTrips)) saved.adventureTrips = trips;
    if (record(x.stageInvitations)) saved.stageInvitations = replies;
    if (record(x.islandLogbook)) saved.islandLogbook = log;
    for (const [key, raw] of Object.entries(fields(x.islandLogbook))) {
      const v = voyage(key, fields(raw));
      if (!v) continue;
      const prior = log[key];
      log[key] = { ...(prior ?? v), pages: unique([...(prior?.pages ?? []), ...v.pages], p => p.trail + '-' + p.amount) };
      prop('voyage-' + key);
    }
    if (Array.isArray(x.harbourActs) && !saved.harbourActs) {
      const acts = list(x.harbourActs).flatMap(raw => {
        const item = fields(raw), a = adventure(item.id), e = a && edition(a, item.edition);
        return a && e ? [{ id: a.id, edition: e }] : [];
      });
      const show = unique(acts, x => x.id);
      saved.harbourActs = show;
      if (x.onStage === null || int(x.onStage, 0, show.length)) saved.onStage = x.onStage;
    }
  }
  for (const x of [main, other]) {
    const { page, key, id, index, edition: raw } = fields(x.adventureView);
    const a = adventure(id), e = a && edition(a, raw);
    if (page === 'rack' || page === 'show') saved.adventureView = { page };
    if (page === 'trip' && a) saved.adventureView = { page, id: a.id };
    if (page === 'book' && a && e) saved.adventureView = { page, id: a.id, edition: e };
    if (page === 'voyage' && typeof key === 'string' && Object.hasOwn(log, key)) saved.adventureView = { page, key };
    if (page === 'bell' && int(index, 0, 0xfffffffe)) {
      const view = savedBell(index, fields(x.adventureView).tide, x === main ? sourceShelf : undefined);
      if (view) saved.adventureView = view;
    }
    if (page === 'letter' && letterOrigin(key)) saved.adventureView = { page, key };
    if (saved.adventureView) break;
  }
  return saved;
}

function letterTrip(key: string, x: Fields): LetterTrip | undefined {
  const v = invite(x.id), { from, step, route, hand } = x;
  if (!v || !dock(from) || !(step === 'read' || step === 'pack' || step === 'landed') || !(pick(route) || (route === null && step === 'read'))) return;
  const e = edition(adventure(v.act)!, x.edition), page = e && pageFor(v, e, x.page);
  if (!e || !page || letterKey(v.id, e, page) !== key) return;
  const origin = { id: v.id, edition: e, page };
  if (int(hand, 0, parcel(origin).total)) return { ...origin, from, step, route, hand, clue: x.clue === true, count: x.count === true };
}

function landing(x: Fields, origin: ReturnType<typeof letterOrigin>): Landing | undefined {
  const { letter, from, to, other, hand, post } = x;
  if (!origin || typeof letter !== 'string' || !dock(from)) return;
  const routes = DOCKS[from].routes, total = parcel(origin).total;
  if (dock(to) && dock(other) && routes.some((r, i) => r.to === to && routes[1 - i].to === other) &&
      int(hand, 0, total) && int(post, 0, total) && hand + post === total) return { letter, from, to, other, hand, post };
}

function boards(x: Fields, d: Landing): BellCargo | undefined {
  const { page, sent, port } = x, ports = [d.to, d.other];
  const pair = (v: unknown): v is Pair => Array.isArray(v) && v.length === 2 &&
    int(v[0], 0, Number.MAX_SAFE_INTEGER) && int(v[1], 0, Number.MAX_SAFE_INTEGER);
  if (!pair(x.held) || !pair(x.loads) || x.held.some((n, i) => n >= PROJECTS[ports[i]].size)) return;
  if (typeof sent !== 'boolean' || !(page === 'requests' || (page === 'pack' && !sent) || (sent && (page === 'map' || page === 'visit')))) return;
  if (!(port === d.to || port === d.other || (port === null && page !== 'visit'))) return;
  const c: BellCargo = { page, sent, port, held: [...x.held], loads: [...x.loads], count: x.count === true, visits: names(x.visits, ports) };
  const { aboard } = cargoPlan(d, c);
  if (aboard >= 0 && (!sent || !aboard)) return c;
}

function search(x: Fields, d: Landing): BellSearch | undefined {
  const { step, port } = x;
  if (!(step === 'letters' || step === 'chart' || step === 'shore' || step === 'cargo')) return;
  const ports = bellTrail(d).cards.map(c => c.port), rang = x.rang === true;
  if (!(typeof port === 'string' && ports.includes(port)) && !(port === null && step !== 'shore')) return;
  const cargo = rang && boards(fields(x.cargo), d);
  if (step === 'cargo' && !cargo) return;
  return { step, port, visits: names(x.visits, ports), rang, hint: x.hint === true, count: x.count === true,
    pocket: x.pocket === true, ...(cargo && { cargo }) };
}

function combineSearch(a: BellSearch, b: BellSearch): BellSearch {
  // A delivery is irreversible. If one copy has already sent it, don't offer to send it again.
  const cargo = !a.cargo || (!a.cargo.sent && b.cargo?.sent) ? b.cargo : a.cargo;
  if (cargo && a.cargo && b.cargo) cargo.visits = [...new Set([...a.cargo.visits, ...b.cargo.visits])];
  return { ...a, visits: [...new Set([...a.visits, ...b.visits])], rang: a.rang || b.rang, ...(cargo && { cargo }) };
}

function postbook(a: unknown, b: unknown, remap?: number[]): Postbook | undefined {
  const book: Postbook = { trips: {}, landings: [] }, positions = new Map<string, number[]>();
  const latest = new Map<string, number>();
  let found = false;
  for (const raw of [a, b]) {
    if (!record(raw) || !record(raw.trips) || !Array.isArray(raw.landings)) continue;
    found = true;
    const source = raw.trips, active = new Set<string>();
    for (const [key, value] of Object.entries(source)) {
      if (Object.hasOwn(book.trips, key)) continue;
      const trip = letterTrip(key, fields(value));
      if (!trip) continue;
      book.trips[key] = trip;
      if (trip.step === 'landed') active.add(key);
    }
    // Bell views use the primary landing index. A letter can travel the very same route
    // more than once, so match the nth occurrence, not just the set of distinct routes.
    const counts = new Map<string, number>();
    if (record(raw.bellSearches)) book.bellSearches ??= {};
    raw.landings.forEach((value, i) => {
      const x = fields(value), letter = x.letter;
      if (typeof letter !== 'string' || !Object.hasOwn(book.trips, letter)) return;
      const d = landing(x, book.trips[letter]);
      if (!d) return;
      const key = JSON.stringify(d), n = counts.get(key) ?? 0;
      counts.set(key, n + 1);
      const indices = positions.get(key) ?? [];
      if (n === indices.length) {
        latest.set(d.letter, book.landings.length);
        indices.push(book.landings.length);
        positions.set(key, indices);
        book.landings.push(d);
      }
      const index = indices[n], t = book.trips[d.letter];
      if (remap) remap[i] = index;
      // An older save points to the last matching sailing on *its own* device.
      if (active.has(d.letter) && t.from === d.from && t.hand === d.hand && t.route !== null &&
          DOCKS[t.from].routes[t.route].to === d.to) {
        t.landing = index;
        if (fields(source[d.letter]).landing === i) active.delete(d.letter);
      }
      const entry = search(fields(fields(raw.bellSearches)[i]), d);
      if (!book.bellSearches || !entry) return;
      const prior = book.bellSearches[index];
      book.bellSearches[index] = prior ? combineSearch(prior, entry) : entry;
    });
  }
  for (const [key, t] of Object.entries(book.trips)) {
    if (t.step !== 'landed') continue;
    if (t.landing === undefined) t.step = 'pack'; // Recover a damaged trip on its packing page.
    else if (latest.get(key) === t.landing) delete t.landing;
  }
  if (found) return book;
}

function place(id: string, x: Fields) {
  const { letter, stage, branch, way } = x, p = port(id);
  if (!p || !pick(letter) || !pick(branch) || (way !== 'words' && way !== 'numbers') ||
      !(stage === 'open' || stage === 'try' || stage === 'sent')) return;
  const note = p.letters[letter], { answer } = sumFor(note.operation, note.branches[branch].numbers);
  const allowed = way === 'words' ? note.branches.map(b => b.meaning) : [answer, answer - 1, answer + 1].map(String);
  return { letter, stage, branch, way, tried: names(x.tried, allowed).slice(0, 2), help: x.help === true, model: x.model === true };
}

function postBoat(x: Fields) {
  const { stage } = x, { origin, letter, branch, from, to, packs, copies } = fields(x.delivery);
  if ((stage === 'pack' || stage === 'arrived') && port(origin)?.letters.some(l => l.id === letter) &&
      port(from) && port(to) && from !== to && pick(branch) && int(packs, 1, 6) && int(copies, 2, 3)) {
    return { stage, delivery: { origin, letter, branch, from, to, packs, copies } };
  }
}

function shelf(main: Fields, other: Fields): Fields {
  const saved: Fields = {}, choices: Fields = {}, places: Fields = {};
  const book = postbook(main.islandLetterVoyages, other.islandLetterVoyages);
  if (book) saved.islandLetterVoyages = book;
  for (const x of [main, other]) {
    for (const key of ['lettersOpen', 'adventuresOpen', 'postOpen', 'countMail']) {
      if (typeof x[key] === 'boolean') saved[key] ??= x[key];
    }
    if (!('letterPort' in saved) && (x.letterPort === null || port(x.letterPort))) saved.letterPort = x.letterPort;
    if (!('tripFromLetter' in saved) && (x.tripFromLetter === null || adventure(x.tripFromLetter))) saved.tripFromLetter = x.tripFromLetter;
    if (!saved.postBoat) {
      const mail = postBoat(fields(x.postBoat));
      if (mail || x.postBoat === null) saved.postBoat = mail ?? null;
    }
    if (record(x.letterPlaces)) {
      for (const p of PORTS) {
        const here = place(p.id, fields(x.letterPlaces[p.id]));
        if (here) places[p.id] ??= here;
      }
      saved.letterPlaces = places;
    }
    if (!('reread' in saved) && (x.reread === null || int(x.reread, 0, BOOK.chapters.length - 1))) {
      saved.reread = x.reread;
      // The chapter reader updates this cursor during ordinary reading as well as replays.
      const chapters = x.reread === null ? BOOK.chapters : [BOOK.chapters[x.reread]];
      if (chapters.some(ch => int(x.rereadStep, 0, stepsOf(ch).length - 1))) saved.rereadStep = x.rereadStep;
    }
    if (record(x.rereadChoices)) {
      for (const [key, allowed] of Object.entries(BOOK.picks)) {
        const value = x.rereadChoices[key];
        if (typeof value === 'string' && allowed.includes(value)) choices[key] ??= value;
      }
      saved.rereadChoices = choices;
    }
  }
  return saved;
}

export function storyQuests(key: string, primary: unknown, secondary?: unknown, sourceShelf?: unknown): Fields | undefined {
  const clean = key === 'bookmark:story-shelf' ? shelf : key === 'bookmark:island-adventures' ? adventures : undefined;
  if (!clean) return;
  const saved = clean(fields(primary), fields(secondary), sourceShelf);
  if (Object.keys(saved).length) return saved;
}
