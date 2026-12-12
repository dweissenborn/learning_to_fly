import { expect, test, type Page } from '@playwright/test';
import { memoryRepo } from '../api/src/memory.js';
import { createLearner, learners, sync } from '../api/src/store.js';
import { onboard, quiet } from './helpers';

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const untilSynced = { timeout: 15_000 };
const profile = { name: 'Tester', onboarded: true, sound: false, motion: 'off' };

function family() {
  const repo = memoryRepo();
  const requests: string[] = [];
  const api = {
    legacy: false,
    repo,
    async add(id: string) {
      await createLearner(repo, { id, name: profile.name });
      await sync(repo, { learner: id, settings: profile });
    },
    copy: (learner: string) => sync(repo, { learner, since: 0 }),
    async connect(page: Page) {
      await quiet({ page });
      await page.route('**/.auth/me', r => r.fulfill({ json: { clientPrincipal: {
        userDetails: 'grown-up@example.invalid', userRoles: ['authenticated', 'family'],
      } } }));
      await page.route('**/api/learners', async r => r.fulfill({ json: await learners(repo) }));
      await page.route('**/api/sync', async r => {
        const body = r.request().postDataJSON();
        requests.push(JSON.stringify(body));
        if (!api.legacy) return r.fulfill({ json: await sync(repo, body) });
        // An older server can save learning records without acknowledging the new boards.
        const { quests, questAcks, ...old } = await sync(repo, { ...body, quests: undefined });
        await r.fulfill({ json: old });
      });
    },
    requests,
  };
  return api;
}

async function startMail(page: Page) {
  const api = family();
  await api.add('first');
  await api.connect(page);
  await page.goto('/');
  await button(page, 'Tester').click();
  await button(page, 'Fly the mail').click();
  return api;
}

// This device was already linked before games had a cloud queue. No quest needs to be reopened.
async function oldGame(page: Page) {
  await page.route('**/.auth/me', r => r.fulfill({ json: { clientPrincipal: null } }));
  await onboard(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const r = indexedDB.open('wayfinder');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
    const tx = db.transaction(['kv', 'events', 'outbox'], 'readwrite'), kv = tx.objectStore('kv');
    localStorage.setItem('ltf.dbs', JSON.stringify({ first: db.name }));
    kv.put({ key: 'cloud', value: { learner: 'first', since: 0 } });
    tx.objectStore('events').put({ id: 'built', ts: Date.now(), type: 'world', piece: 'house', x: 3, y: 5 });
    tx.objectStore('outbox').put({ key: 'event:built', v: crypto.randomUUID() });

    const names: string[] = [];
    function board(name: string, fields: object) {
      names.push(name);
      kv.put({ key: 'bookmark:' + name, value: { page: '', ts: Date.now(), fields } });
    }
    board('airmail', {
      mail: { next: 4, packed: 3, delivered: false, stamps: ['reading', 'story', 'today', 'math'] },
      stars: { leg: 'mist', page: 'island', finished: ['song', 'mist'], drafts: { arch: { light: 3, plotting: true } } },
      tune: ['pip', 'pip', 'mum', 'pip', 'mum', 'mum', 'mum', 'pip'], draft: 'private-marker',
    });
    board('ripple', { book: { trail: { letter: 'map', step: 'read', pad: 3, hint: true }, scenes: ['map-reeds'] } });
    board('moon', { book: { trail: { bridge: 'sea', step: 'fill', arch: 'moon', group: 2 }, shows: ['pond-leaf'] } });
    board('flag', { book: { trail: { step: 'flags', flags: ['sunLeft'], count: true }, parades: ['speck'] } });
    board('seal', { book: { trail: { letter: 'seals', row: 'A', crew: 'gulls', mark: 'star', model: true },
      acts: [{ letter: 'gulls', row: 'B', crew: 'seals', mark: 'star' }] } });
    const route = 'echo/1-0-2-0';
    board('island-adventures', {
      adventureView: { page: 'voyage', key: route }, ['prop-voyage-' + route]: false,
      islandLogbook: { [route]: { id: 'echo', edition: { find: 1, plan: 0, amount: 2, ending: 0 },
        step: 'make', trail: 0, amount: 1, help: true, pages: [{ trail: 1, amount: 2 }] } },
    });
    board('story-shelf', { adventuresOpen: true, letterPort: 'reef' });
    for (const id of ['home', 'gull', 'cape', 'fossil', 'reef', 'star', 'rail', 'airfield', 'australia']) {
      board('animal-' + id, { book: { episode: 1, phase: 'count', at: 7, sketches: [0], model: true, note: 'private-marker' } });
    }
    for (const id of ['home', 'gull', 'reef', 'airfield', 'australia']) {
      board('arcade-' + id, { book: { games: {}, patches: ['maze', 'jump'], stars: ['maze'] } });
    }
    for (const key of ['today', 'reading-answer', 'math-answer', 'story-answer', 'unknown']) {
      kv.put({ key: 'bookmark:' + key, value: { page: '', ts: Date.now(), fields: { draft: 'private-marker' } } });
    }
    await new Promise<void>((ok, fail) => { tx.oncomplete = () => ok(); tx.onabort = () => fail(tx.error); });
    db.close();
    return names.sort();
  });
}

test('an existing linked game backs up untouched side quests and restores only the chosen learner', async ({ page, browser }) => {
  const api = family();
  const names = await oldGame(page);
  await api.add('first');
  await api.add('second');
  await api.connect(page);
  await page.reload();
  const first = () => api.copy('first');
  await expect.poll(async () => (await first()).quests.map(q => q.name).sort(), untilSynced).toEqual(names);
  expect((await first()).events).toContainEqual(expect.objectContaining({ id: 'built', piece: 'house' }));
  expect(api.requests.join('')).not.toContain('private-marker');

  const other = await browser.newPage();
  try {
    await api.connect(other);
    await other.goto('/');
    await other.getByRole('button', { name: /^Tester/ }).first().click();
    await button(other, 'Fly the mail').click();
    await button(other, 'Mari’s note').click();
    await expect(button(other, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(other, 'Hide counting')).toBeVisible();
    await button(other, 'Zip the crab').click();
    const flags = async () => (await first()).quests.find(q => q.name === 'flag' && q.value.fields.book.trail.flags.includes('zip'));
    await expect.poll(flags, untilSynced).toBeTruthy();
    for (const name of ['My island', 'Grown-ups', 'Data and report', 'Switch learner', 'Open Tester', 'Fly the mail', 'Mari’s note']) {
      await button(other, name).click();
    }
    await button(other, 'Salt ring').click();
    await expect(other.locator('.flag-posts [aria-pressed=true]')).toHaveCount(0);
    await button(other, 'Pearl the crab').click();
    await expect.poll(async () => (await api.copy('second')).quests.map(q => q.value.fields.book.trail.flags), untilSynced)
      .toEqual([['pearl']]);
    expect((await api.copy('second')).events).toEqual([]);
    expect((await flags())?.value.fields.book.trail.flags).toEqual(['sunLeft', 'zip']);
    expect(api.requests.join('')).not.toContain('private-marker');
  } finally { await other.close(); }
});

test('an unacknowledged move survives reconnect and the next move saves automatically', async ({ page }) => {
  const api = await startMail(page);
  api.legacy = true;
  const attempted = page.waitForResponse(r => r.url().endsWith('/api/sync') && r.request().postDataJSON().quests?.length);
  await button(page, 'Add one').click();
  await (await attempted).finished();
  const cargo = async () => (await api.copy('first')).quests.find(q => q.name === 'airmail')?.value.fields.mail.packed;
  expect(await cargo()).toBeUndefined();
  await page.context().setOffline(true);
  api.legacy = false;
  await page.context().setOffline(false);
  await expect.poll(cargo, untilSynced).toBe(1);
  await page.context().setOffline(true);
  await button(page, 'Add one').click();
  await expect(page.locator('.mail-hold .loaded')).toHaveCount(2);
  await page.context().setOffline(false);
  await expect.poll(cargo, untilSynced).toBe(2);
});

test('a parade from another device waits for the island without moving flags under his hands', async ({ page }) => {
  const api = await startMail(page);
  await button(page, 'Mari’s note').click();
  await button(page, 'Salt ring').click();
  await button(page, 'Sun raft, left end').click();
  const local = async () => (await api.copy('first')).quests.find(q => q.name === 'flag');
  await expect.poll(async () => (await local())?.value.fields.book.trail.flags, untilSynced).toEqual(['sunLeft']);

  // A second tab left on Home must not apply the other device's parade to this live puzzle.
  const home = await page.context().newPage();
  await api.connect(home);
  await home.goto('/');
  await expect(button(home, 'Fly the mail')).toBeVisible();
  await page.bringToFront();
  const incoming = { device: crypto.randomUUID(), revision: 1, name: 'flag', value: { page: '', ts: Date.now(),
    fields: { book: { trail: { step: 'flags', flags: ['pearl'] }, parades: ['speck'] } } } };
  await page.context().setOffline(true);
  await sync(api.repo, { learner: 'first', quests: [incoming] });
  const pulls = [page, home].map(tab => tab.waitForResponse('**/api/sync'));
  await page.context().setOffline(false);
  for (const response of await Promise.all(pulls)) expect((await response.json()).quests).toContainEqual(incoming);
  await button(page, 'Count with me').click();
  await expect(button(page, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await local())?.value.fields.book, untilSynced).toEqual({
    trail: { step: 'flags', flags: ['sunLeft'], count: true }, parades: [],
  });
  for (const name of ['My island', 'Fly the mail', 'Mari’s note']) await button(page, name).click();
  await expect(button(page, 'My parades · 1')).toBeVisible();
  await expect(button(page, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Pearl the crab')).toHaveAttribute('aria-pressed', 'false');
});
