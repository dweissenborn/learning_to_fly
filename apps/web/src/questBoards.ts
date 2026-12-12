import { cartridges, harbours, recordMove, validBook, type GameBook } from './arcade/games';
import { encounters } from './islands/atlas';
import { chart, stops } from './flight/starChart';
import { places, ports } from './flight/mailMap';
import { rippleAlbum } from './flight/rippleSave';
import { moonAlbum } from './flight/moonSave';
import { sealAlbum } from './flight/sealSave';
import { passports } from './flight/replies/passport';
import { flagAlbum } from './flight/flagSave';

type Fields = Record<string, unknown>;
type Story = (key: string, primary: unknown, secondary?: unknown, sourceShelf?: unknown) => Fields | undefined;
export type Board = { page: ''; ts: number; fields: Fields };
export type Quest = { name: string; value: Board };
// Hints, worked examples and the random identity of an autosave are useful
// to restore, but none should take precedence over a newer game move. This
// compares projected boards only, never a learner's open-ended answers.
const supports = new Set(['move','help','hint','model','missed','count','countMail']);
export function gameTime(value:Board, prior?:{serial:string; played?:number}) {
  if (!prior) return value.ts;
  const last:Board = JSON.parse(prior.serial);
  const played=prior.played ?? last.ts;
  const position=(board:Board)=>JSON.stringify(board.fields,(key,v)=>supports.has(key)?undefined:v);
  return position(value)===position(last) ? played : Math.max(played+1,value.ts);
}
// The flag puzzle allows several equally full arrangements. If they differ,
// remember which one the player last counted. Taking back a flag, placing
// another one or reaching a parade is still decided by the actual move.
export function differentArrangements(name:string,a:Board,b:Board) {
  if (name!=='flag' || !flagAlbum.valid(a) || !flagAlbum.valid(b)) return false;
  const left=a.fields.book.trail, right=b.fields.book.trail;
  return left.step==='flags' && right.step==='flags' && left.flags.length===right.flags.length
    && left.flags.some(f=>!right.flags.includes(f));
}
const reply = (rules:typeof passports.zig) => ({rules,list:'stamps',keys:'edition first second'});
const albums = {
  'reply-zig':reply(passports.zig), 'reply-flick':reply(passports.flick),
  'reply-rusty':reply(passports.rusty), 'reply-fern':reply(passports.fern),
  seal: { rules:sealAlbum, list:'acts', keys:'letter row crew mark ticket help model sent' },
  ripple: { rules:rippleAlbum, list:'scenes', keys:'letter step pad shore pick hint count missed jumpedFrom' },
  moon: { rules:moonAlbum, list:'shows', keys:'bridge step arch wet group count wave' },
  flag: { rules:flagAlbum, list:'parades', keys:'step flags train count' },
};
export const questNames = ['airmail', ...Object.keys(albums), 'story-shelf', 'island-adventures',
  ...Object.keys(encounters).map(id => 'animal-' + id), ...harbours.map(id => 'arcade-' + id)];
export const isVoyage = (name: string) => name === 'story-shelf' || name === 'island-adventures';
const record = (x: unknown): x is Fields => !!x && typeof x === 'object' && !Array.isArray(x);
function select(x: Fields, keys: string) {
  return Object.fromEntries(keys.split(' ').filter(k => Object.hasOwn(x,k) && x[k] !== undefined).map(k=>[k,x[k]]));
}
const range = (x: unknown, max: number) => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0 && x <= max;
const one = (x: unknown, options: readonly string[]) => typeof x === 'string' && options.includes(x);
const bools = (v: Fields, keys: string[]) => keys.every(k => v[k] === undefined || typeof v[k] === 'boolean');
const unique = (x: unknown, options: readonly string[]) =>
  Array.isArray(x) && x.length <= options.length && new Set(x).size === x.length && x.every(k=>one(k,options));
const legs = Object.keys(chart);
const hints = ['','Try another stop.', 'Right stop! Pack a few more and fly here again.', 'Right stop! Take some out and fly here again.',
  ...ports.map(port => places[port].hint + ' Try another stop.')];

function air(fields: Fields): Fields | undefined {
  const { mail, stars, tune, hint } = fields;
  const clean: Fields = {};
  if (record(mail) && range(mail.next,7) && range(mail.packed,8) && typeof mail.delivered === 'boolean' &&
      (mail.here === undefined || one(mail.here,ports)) && unique(mail.stamps,ports)) {
    clean.mail = select(mail,'next packed here delivered stamps');
    if (one(hint,hints)) clean.hint = hint;
  }
  if (record(stars) && one(stars.leg,legs) && one(stars.page,['flight','arrival','island']) &&
      unique(stars.finished,legs) && record(stars.drafts)) {
    const drafts: Fields = {};
    for (const id of legs) {
      const d = stars.drafts[id];
      if (record(d) && range(d.light,10) && bools(d,['plotting','hint','model','missed']))
        drafts[id] = select(d,'plotting light hint model missed');
    }
    clean.stars = { ...select(stars,'leg page finished'), drafts };
  }
  if (Array.isArray(tune) && tune.length <= 8 && tune.every(x=>one(x,['pip','mum',...stops]))) clean.tune = tune;
  // Older home screens sometimes created an untouched mail board without a flight.
  if (!clean.stars && !clean.tune && record(mail) && !mail.next && !mail.packed && !mail.here &&
      Array.isArray(mail.stamps) && !mail.stamps.length && !mail.delivered) return;
  if (clean.mail || clean.stars || clean.tune) return clean;
}

function arcade(id: string, raw: unknown) {
  if (!validBook(id,raw)) return;
  const book: GameBook = { patches:raw.patches, stars:raw.stars, games:{} };
  for (const game of cartridges) {
    const run = raw.games[game];
    if (!run) continue;
    if (!run.found.every(n=>range(n,100))) return;
    const { round, step, x, y, facing, found, secret, won } = run;
    book.games[game] = { game, round, step, x, y, facing, found, secret, won };
  }
  return { book };
}

// Reconstruct authored data, never a general-purpose bookmark. The file
// importer also accepts older rows and fields no game would write today.
export function project(name: string, v: unknown, story?: Story, sourceShelf?: unknown): Board | undefined {
  if (!questNames.includes(name) || !record(v) || v.page !== '' || !record(v.fields) ||
      typeof v.ts !== 'number' || !range(v.ts,8640000000000000)) return;
  const { fields:f, ts } = v, b = f.book;
  let fields: Fields | undefined;
  if (isVoyage(name)) fields = story?.('bookmark:'+name,f,undefined,sourceShelf);
  else if (name === 'airmail') fields = air(f);
  else if (name.startsWith('arcade-')) fields = arcade(name.slice(7),b);
  else if (name.startsWith('animal-')) {
    if (record(b) && range(b.episode,1) && range(b.at,10) && one(b.phase,['read','count','choose','result']) &&
        Array.isArray(b.sketches) && b.sketches.length <= 4 && b.sketches.every(n=>range(n,3)) && bools(b,['hint','missed','model']))
      fields = { book:select(b,'episode phase at sketches hint model missed') };
  } else if (Object.hasOwn(albums,name) && record(b) && record(b.trail)) {
    const {rules,list,keys} = albums[name as keyof typeof albums];
    if (rules.valid(v)) {
      fields = { book: { trail:select(b.trail,keys), [list]:b[list] }, ...select(f,'move') };
      if (!rules.valid({page:'',ts,fields})) return;
    }
  }
  if (fields) return {page:'', ts, fields};
}

// The first argument owns the live position. Add previously unseen
// collectibles without changing the last sketch or rearranging a song.
const collect = (a: unknown[], b: unknown[]) => [...b.filter(x=>!a.includes(x)), ...a];
export function combine(name: string, current: Board, incoming: Board, story?: Story): Board {
  const a = current.fields, b = incoming.fields;
  if (isVoyage(name)) return { ...current, fields: story?.('bookmark:'+name,a,b) ?? a };
  if (Object.hasOwn(albums,name)) {
    const rules = albums[name as keyof typeof albums].rules;
    return ('reconcile' in rules ? rules.reconcile(current,incoming) : rules.restore(current,incoming)) as Board;
  }
  if (name === 'airmail') {
    const fields = { ...b, ...a };
    if (record(a.mail) && record(b.mail)) fields.mail = { ...a.mail, stamps:collect(a.mail.stamps as string[],b.mail.stamps as string[]) };
    if (record(a.stars) && record(b.stars)) {
      const finished = collect(a.stars.finished as string[],b.stars.finished as string[]);
      const drafts = { ...(a.stars.drafts as Fields) };
      for (const [k,v] of Object.entries(b.stars.drafts as Fields)) if (!drafts[k] && !finished.includes(k)) drafts[k] = v;
      fields.stars = { ...a.stars, finished, drafts };
    }
    return { ...current, fields };
  }
  if (name.startsWith('arcade-')) {
    const main = a.book as GameBook, extra = b.book as GameBook;
    let book = { ...main, games:{...main.games} };
    for (const id of cartridges) {
      const run = extra.games[id];
      if (!run) continue;
      book = recordMove(book,run);
      if (main.games[id]) book = recordMove(book,main.games[id]!);
    }
    for (const k of ['patches','stars'] as const) book[k] = [...new Set([...book[k], ...extra[k]])];
    // recordMove builds an equivalent object in a different key order.
    // Store exactly the projection the next local read will compare.
    return { ...current,fields:arcade(name.slice(7),book) ?? a };
  }
  const book = a.book as Fields;
  const sketches = collect(book.sketches as number[],(b.book as Fields).sketches as number[]);
  return { ...current, fields:{book:{...book,sketches}} };
}
