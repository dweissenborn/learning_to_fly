import { describe, expect, it } from 'vitest';
import { editionKey, newDraft, type Edition } from './adventures';
import { bellIndex, bellTrail, bellView, moveSearch, type BellView } from './bellBoat';
import { islandStock, readReefMail } from './bellCargo';
import { actKey, invitation, INVITATIONS, keepPage, openVoyage, voyageKey } from './encores';
import { PORTS } from './letters';
import { emptyPostbook, land, lastLanding, letterKey, nextLetter, openLetter, type Postbook } from './letterVoyages';
import { storyQuests } from './storyQuests';

const shelf = 'bookmark:story-shelf', rack = 'bookmark:island-adventures';
const edition: Edition = { find: 1, plan: 0, amount: 2, ending: 1 }, page = { trail: 0, amount: 2 } as const;
const visit = voyageKey('sailplay', edition), key = letterKey('sailplay', edition, page);
const voyage = keepPage({ ...openVoyage(invitation('sailplay'), edition), ...page, propOpen: true });
const post = (book: Postbook) => ({ islandLetterVoyages: book });
const restored = (a: Postbook, b?: Postbook) => storyQuests(shelf, post(a), b && post(b))!.islandLetterVoyages as Postbook;
const json = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function sail(...routes: (0 | 1)[]) {
  let book = openLetter(emptyPostbook, 'sailplay', edition, page);
  for (const route of routes) {
    book = nextLetter(book, key);
    book.trips[key] = { ...book.trips[key], step: 'pack', route, clue: true, count: true };
    book = land(book, key);
  }
  return book;
}

function ship(book: Postbook, i: number, send = true) {
  const d = book.landings[i];
  book = moveSearch(book, i, 'chart');
  book = moveSearch(book, i, { sail: bellTrail(d).mooring });
  book = moveSearch(book, i, 'ring');
  for (const cargo of ['open', 'pack', 'count', { bin: 0, change: 1 }] as const) book = moveSearch(book, i, { cargo });
  if (send) for (const cargo of [{ bin: 0, change: 'rest' }, 'send', { visit: d.to }] as const) book = moveSearch(book, i, { cargo });
  return book;
}

const desk = {
  lettersOpen: true, adventuresOpen: true, tripFromLetter: null, letterPort: 'reef', postOpen: false, countMail: true,
  letterPlaces: { reef: { letter: 0, stage: 'sent', branch: 0, way: 'numbers', tried: ['7', '8'], help: true, model: true } },
  postBoat: { stage: 'pack', delivery: { origin: 'reef', from: 'home', to: 'star', letter: 'glass-boat', branch: 0, packs: 6, copies: 3 } },
  reread: null, rereadStep: 2, rereadChoices: { tool: 'camera', koala: 'Comet' },
};
const show = {
  adventureView: { page: 'bell', index: 0 },
  adventureTrips: { lantern: { books: [edition] }, museum: { books: [], draft: { ...newDraft(), line: 1, clue: true } } },
  harbourActs: [{ id: 'lantern', edition }], onStage: 1, stageInvitations: { [actKey('lantern', edition)]: 'sailplay' },
  islandLogbook: { [visit]: voyage }, ['prop-voyage-' + visit]: true, ['prop-book-lantern' + editionKey(edition)]: false,
  'prop-show-lantern': true, 'prop-draft-museum': false,
};

describe('Story side quest backup', () => {
  it('round-trips a serialized shelf, drafts, props, show, kept page, cargo and every view', () => {
    const saved = json({ ...desk, ...post(ship(sail(0), 0, false)) });
    expect(storyQuests(shelf, saved)).toStrictEqual(saved);
    for (const adventureView of [show.adventureView, { page: 'rack' }, { page: 'trip', id: 'museum' },
      { page: 'book', id: 'lantern', edition }, { page: 'show' }, { page: 'voyage', key: visit }, { page: 'letter', key }]) {
      const data = json({ ...show, adventureView });
      expect(storyQuests(rack, data)).toStrictEqual(data);
    }
    expect(restored(ship(sail(0), 0))).toStrictEqual(ship(sail(0), 0));
  });

  it('retains both invitations for each act, including the empty museum case', () => {
    for (const v of INVITATIONS) {
      const e: Edition = { ...edition, plan: 1, amount: v.act === 'museum' ? 8 : 4 };
      const trip = keepPage({ ...openVoyage(v, e), trail: 1 });
      const book = openLetter(emptyPostbook, v.id, e, trip.pages[0]);
      const view = { page: 'letter', key: letterKey(v.id, e, trip.pages[0]) };
      const saved = { adventureView: view, islandLogbook: { [voyageKey(v.id, e)]: trip } };
      expect(storyQuests(rack, json(saved))).toStrictEqual(saved);
      expect(restored(json(book))).toStrictEqual(book);
    }
  });

  it('keeps a pre-cargo bell playable and combines a sent load with a second workshop visit', () => {
    const old = moveSearch(ship(sail(0), 0), 0, 'boat');
    delete old.bellSearches![0].cargo;
    expect(restored(json(old))).toStrictEqual(old);
    const sent = ship(sail(0), 0), d = sent.landings[0];
    const visiting = moveSearch(sent, 0, { cargo: { visit: d.other } });
    const both = restored(sent, visiting);
    expect(both.bellSearches![0].cargo).toMatchObject({ sent: true, visits: [d.to, d.other], port: d.to });
    expect(restored(ship(sail(0), 0, false), sent)).toStrictEqual(sent);
    expect(restored(old, sent).bellSearches![0]).toMatchObject({ step: 'shore', cargo: { sent: true } });
  });

  it('keeps repeated trips distinct, matches their searches and never credits an overlapping load twice', () => {
    // Cape → Reef → Rail → Cape → Reef carries the same letter and same stamp split on tides 1 and 4.
    const primary = ship(sail(0, 0, 0, 0), 3, false), other = ship(sail(0, 0, 0, 0), 0);
    const combined = restored(json(primary), json(other));
    expect(combined.landings).toStrictEqual(primary.landings);
    expect(combined.landings[0]).toEqual(combined.landings[3]);
    expect(combined.bellSearches![3]).toEqual(primary.bellSearches![3]);
    expect(combined.bellSearches![0]).toEqual(other.bellSearches![0]);
    expect(readReefMail(post(combined))).toEqual({ stamp: 'hand', raft: true });
    expect(islandStock(combined, 'reef').boats).toBe(1);
    expect(restored(restored(combined, other), primary)).toStrictEqual(combined);
    const first = restored(sail(0), combined);
    expect(first.landings).toStrictEqual(combined.landings);
    expect(first.bellSearches).toStrictEqual(combined.bellSearches);
    expect(lastLanding(first, key)).toBe(first.landings[0]);
    expect(lastLanding(combined, key)).toBe(combined.landings[3]);
    expect(restored(json(first), combined)).toStrictEqual(first);
  });

  it('keeps the selected landing, its cargo and the next letter on the same branch after a fork', () => {
    const reef = ship(sail(0), 0, false), rail = ship(sail(1), 0);
    for (const [a, b] of [[reef, rail], [rail, reef]]) {
      const book = restored(json(restored(a, b)), b);
      expect(lastLanding(book, key)).toBe(book.landings[0]);
      expect(book.bellSearches![0]).toEqual(a.bellSearches![0]);
      const next = nextLetter(book, key);
      expect(next.trips[key].from).toBe(a.landings[0].to);
      expect(next.trips[key]).not.toHaveProperty('landing');
      expect(lastLanding(next, key)).toBe(book.landings[0]);
    }
  });

  it('resolves an old bell view against its source log before a different device adds earlier tides', () => {
    const local = sail(1), remote = ship(sail(0, 0, 0, 0), 3, false);
    const old = { adventureView: { page: 'bell', index: 3 } };
    expect(storyQuests(rack, old)).toStrictEqual(old);
    const fromRemote = storyQuests(rack, old, undefined, post(remote))!;
    expect(fromRemote.adventureView).toEqual(bellView(remote.landings, 3));
    const book = restored(local, remote);
    const view = json(storyQuests(rack, fromRemote)!.adventureView as BellView);
    const index = bellIndex(book.landings, view);
    expect(index).toBe(4);
    expect(book.bellSearches![index]).toEqual(remote.bellSearches![3]);
    expect(bellIndex(local.landings, view)).toBe(-1);
    expect(storyQuests(rack, fromRemote, undefined, post(book))!.adventureView).toEqual(bellView(book.landings, 4));
    const dirty = { ...view, tide: { ...view.tide, writing: 'not a game value' } };
    expect(storyQuests(rack, { adventureView: dirty })).toStrictEqual(fromRemote);
    expect(storyQuests(rack, { adventureView: { ...view, tide: { ...view.tide, letter: 'bad route' } } })).toBeUndefined();
  });

  it('moves new tide searches with their landing and keeps the primary pack and visited shores', () => {
    const main = nextLetter(ship(sail(0), 0), key);
    main.trips[key] = { ...main.trips[key], step: 'pack', route: 1, hand: 0 };
    const other = ship(sail(1), 0), combined = restored(main, other);
    expect(combined.trips).toEqual(main.trips);
    expect(combined.landings).toStrictEqual([...main.landings, ...other.landings]);
    expect(combined.bellSearches).toEqual({ 0: main.bellSearches![0], 1: other.bellSearches![0] });
    expect(restored(combined, other)).toStrictEqual(combined);
    expect(restored(combined, main)).toStrictEqual(combined);
  });

  it('adds other books, pages, draft adventures and island letters without switching shows', () => {
    const second = { ...edition, ending: 0 as const }, alternate = keepPage({ ...voyage, trail: 1, amount: 3 });
    const copy = { ...show, adventureView: { page: 'show' }, onStage: 0, harbourActs: [],
      adventureTrips: { lantern: { books: [second, edition] }, tune: { books: [], draft: newDraft() } },
      stageInvitations: { [actKey('lantern', second)]: 'starmap' }, islandLogbook: { [visit]: alternate } };
    const merged = storyQuests(rack, show, copy);
    expect(merged).toMatchObject({ ...show, adventureTrips: { ...show.adventureTrips, tune: copy.adventureTrips.tune,
      lantern: { books: [edition, second] } }, islandLogbook: { [visit]: { ...voyage, pages: [page, alternate.pages[0]] } },
      stageInvitations: { ...show.stageInvitations, ...copy.stageInvitations } });
    expect(storyQuests(rack, merged, copy)).toStrictEqual(merged);
    const other = { letterPlaces: { reef: { ...desk.letterPlaces.reef, letter: 1 }, rail: { ...desk.letterPlaces.reef, tried: [] } } };
    expect(storyQuests(shelf, desk, other)).toEqual({ ...desk, letterPlaces: { ...desk.letterPlaces, rail: other.letterPlaces.rail } });
  });

  it('rejects other bookmarks, removes untrusted keys and prose, and restricts answers to the actual choices', () => {
    const secret = 'private test text';
    for (const name of ['bookmark:story-answer', 'bookmark:story-shelf-other', 'bookmark:today']) {
      expect(storyQuests(name, desk)).toBeUndefined();
    }
    expect(storyQuests(shelf, { note: secret, postBoat: { stage: 'pack', delivery: { ...desk.postBoat.delivery, copies: 99 } } })).toBeUndefined();
    const boat = ship(sail(0), 0);
    const dirty = json({ ...desk, ...post(boat), [secret]: secret, rereadChoices: { tool: 'camera', [secret]: secret, koala: secret },
      letterPlaces: { [secret]: desk.letterPlaces.reef, reef: { ...desk.letterPlaces.reef, tried: [secret, '7', '8'] } } });
    const everyObject = JSON.parse(JSON.stringify(dirty), (_key, x) => !x || typeof x !== 'object' || Array.isArray(x) ? x : { ...x, [secret]: secret });
    expect(storyQuests(shelf, everyObject)).toStrictEqual({ ...desk, ...post(boat), rereadChoices: { tool: 'camera' } });
    const word = PORTS.find(p => p.id === 'reef')!.letters[0].branches[1].meaning;
    const place = { ...desk.letterPlaces.reef, way: 'words', tried: [secret, '8', word] };
    expect(storyQuests(shelf, { postBoat: null, postOpen: false, letterPlaces: { reef: place } }, desk))
      .toMatchObject({ postBoat: desk.postBoat, postOpen: false, letterPlaces: { reef: { tried: [word] } } });
    expect(storyQuests(rack, { ...show, ['prop-voyage-' + secret]: true, adventureView: { page: 'letter', key: secret },
      stageInvitations: { [secret]: 'echo' }, islandLogbook: { [secret]: voyage } })).toEqual({
      adventureTrips: show.adventureTrips, harbourActs: show.harbourActs, onStage: 1, stageInvitations: {}, islandLogbook: {},
      ['prop-book-lantern' + editionKey(edition)]: false, 'prop-show-lantern': true, 'prop-draft-museum': false,
    });
  });

  it('guards corrupt quantities, ports and landing references before the renderer can use them', () => {
    const input = ship(sail(0), 0);
    const damaged = { islandLetterVoyages: { ...input, landings: [null, ...input.landings, ...sail(1).landings] } };
    const old = { adventureView: { page: 'bell', index: 1 } };
    expect(storyQuests(rack, old, undefined, damaged)).toEqual({ adventureView: bellView(input.landings, 0) });
    expect(storyQuests(rack, { adventureView: show.adventureView }, undefined, damaged)).toBeUndefined();
    const bad = json(input);
    bad.bellSearches![0].cargo!.loads = [100, 0];
    expect(islandStock(restored(bad), 'reef').boards).toBe(0);
    bad.landings[0].to = 'constructor';
    expect(restored(bad)).toMatchObject({ landings: [], trips: { [key]: { step: 'pack' } } });
    bad.trips[key].page.amount = Number.MAX_SAFE_INTEGER;
    expect(restored(bad).trips).toEqual({});
    expect(storyQuests(shelf, { islandLetterVoyages: { trips: {}, landings: [null, [], {}, 'bad'] } })).toEqual(post(emptyPostbook));
  });
});
