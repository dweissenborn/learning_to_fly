// One current side-quest board per installation, per quest, per learner.
// A delayed tab can never erase another device's save. The game combines
// discovered pages and picks the current route when it opens the learner.
const animals = ['home','gull','cape','fossil','reef','star','rail','airfield','australia'];
// The four replies each hold an independent trip. An older client still
// writes its existing Seal Rocks act book, never the new writers' boards.
const writers = ['zig','flick','rusty','fern'];
const names = new Set(['airmail','ripple','moon','flag','seal','story-shelf','island-adventures',
  ...animals.flatMap(x => ['animal-' + x, 'arcade-' + x]), ...writers.map(x => 'reply-' + x)]);
const uuid = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;
const object = v => v && typeof v === 'object' && !Array.isArray(v);
const privateKey = /^(?:__proto__|constructor|prototype|text|writing|notes?|answers?|photos?|photoCue|pin|settings|outbox|learner|userDetails|token|prompt|draftText|cloud)$/i;

function gameData(v, depth = 0) {
  if (depth > 24) return false;
  if (v === null || typeof v === 'boolean' || Number.isFinite(v)) return true;
  if (typeof v === 'string') return v.length <= 256;
  if (Array.isArray(v)) return v.every(x => gameData(x, depth + 1));
  return object(v) && Object.entries(v).every(([k,x]) =>
    k.length <= 128 && !privateKey.test(k) && gameData(x, depth + 1));
}

// The client projects each board onto the fields authored by that game.
// Validate again here. Never accept a general IndexedDB export or a lesson.
export function questDocuments(learner, list, bad) {
  if (list.length > names.size) throw bad('too many side quests');
  const used = new Set();
  return list.map(q => {
    const { name, device, revision, value } = q ?? {};
    if (!names.has(name) || used.has(name) || typeof device !== 'string' || !uuid.test(device) ||
        !Number.isSafeInteger(revision) || revision < 1) throw bad('bad side quest');
    used.add(name);
    if (!object(value) || value.page !== '' || !Number.isSafeInteger(value.ts) || value.ts < 0 ||
        !object(value.fields) || !Object.keys(value.fields).length || !gameData(value.fields)) throw bad('bad game board');
    const fields = Object.keys(value.fields);
    const allow = name === 'airmail' ? /^(mail|stars|hint|tune)$/ :
      name === 'island-adventures' ? /^(adventureView|adventureTrips|harbourActs|onStage|stageInvitations|islandLogbook|prop-(?:[a-zA-Z0-9-]+|voyage-[a-z-]+\/[0-9-]+))$/ :
      name === 'story-shelf' ? /^(lettersOpen|adventuresOpen|tripFromLetter|islandLetterVoyages|reread|rereadStep|rereadChoices|letterPort|letterPlaces|postBoat|postOpen|countMail)$/ : /^(book|move)$/;
    if (fields.some(k => !allow.test(k)) || (allow.test('book') && !object(value.fields.book)))
      throw bad('unexpected game fields');
    const data = { name, device, revision, value: { page: '', ts: value.ts, fields: value.fields } };
    // Older copies only send the save time. Newer ones also distinguish
    // asking for help from changing the course of a game.
    if (q.played !== undefined) {
      if (!Number.isSafeInteger(q.played) || q.played < 0) throw bad('bad play time');
      data.played = q.played;
    }
    if (Buffer.byteLength(JSON.stringify(data)) > 1_500_000) throw bad('side quest too large');
    return { id: 'quest:' + device + ':' + name, learner, kind:'quest', data };
  });
}

// Retrying after a connection drops is safe. A write in another tab may
// have overtaken this request between the read and conditional replacement.
export async function saveQuest(repo, doc) {
  for (let i = 0; i < 4; i++) {
    const prior = await repo.get(doc.learner, doc.id);
    if (prior && prior.data.revision >= doc.data.revision) return prior.data;
    if (await repo.saveIfCurrent(doc, prior?._etag)) return doc.data;
  }
  throw new Error('Concurrent side quest changes. Retry on the next sync.');
}

export function isStoryQuest(doc) {
  return doc.kind === 'quest' && (doc.data.name === 'story-shelf' || doc.data.name === 'island-adventures');
}
