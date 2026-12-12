// Live check of the Cosmos DB adapter: creates a throwaway learner, syncs both ways, deletes it.
// Run from api/ with the connection string in the environment (never commit it):
//   COSMOS_CONNECTION="$(az cosmosdb keys list ... --type connection-strings --query "connectionStrings[0].connectionString" -o tsv)" node test/live-check.mjs
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { repo } from '../src/index.js';
import { createLearner, deleteLearner, learners, sync } from '../src/store.js';

const id = `check-${randomUUID()}`;
try {
  await createLearner(repo, { id, name: 'Live check' });
  assert.ok((await learners(repo)).some((l) => l.id === id), 'new learner is listed');
  const events = Array.from({ length: 150 }, (_, i) => ({ id: `ev${i}`, ts: i, type: 'answer' })); // more than one batch of 100
  const up = await sync(repo, { learner: id, since: 0, events, notes: [{ id: 'n1', text: 'hi' }], settings: { name: 'Live check 2', onboarded: true } });
  assert.equal(up.events.length, 150);
  assert.equal(up.settings.onboarded, true);
  assert.ok(up.since > 0, 'server timestamps come back');
  await new Promise((r) => setTimeout(r, 1100)); // Cosmos _ts is whole seconds
  await sync(repo, { learner: id, since: up.since, gone: ['n1'] });
  const later = await sync(repo, { learner: id, since: up.since + 1 });
  assert.deepEqual(later.gone, ['n1']);
  assert.equal(later.events.length, 0, 'an incremental pull does not resend old events');
  assert.equal((await learners(repo)).find((l) => l.id === id)?.name, 'Live check 2', 'the profile follows the nickname');
  // A new installation can recover the show after a delayed tab resends its old ticket.
  const game = { device: randomUUID(), name: 'seal' };
  const act = { letter: 'seals', crew: 'gulls', row: 'B', mark: 'star', sent: true };
  const play = (revision, ticket, acts) => ({ ...game, revision, value: {
    page: '', ts: revision, fields: { book: { trail: { ...act, ticket }, acts } },
  } });
  const tried = play(1, 2, []), shown = play(2, 0, [act]);
  const send = move => sync(repo, { learner: id, since: later.since, quests: [move] });
  assert.deepEqual((await send(tried)).questAcks, [{ ...game, revision: 1 }]);
  assert.deepEqual((await send(shown)).questAcks, [{ ...game, revision: 2 }]);
  assert.deepEqual((await send(tried)).questAcks, [{ ...game, revision: 2 }]);
  assert.deepEqual((await sync(repo, { learner: id, since: 0 })).quests, [shown]);
  console.log('live check passed');
} finally {
  await deleteLearner(repo, id);
  assert.ok(!(await learners(repo)).some((l) => l.id === id), 'deleted learner is gone');
}
