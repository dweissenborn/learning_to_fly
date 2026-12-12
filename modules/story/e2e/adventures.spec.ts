import { test, expect, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { axe, onboard, quiet, setSettings } from '../../../e2e/helpers';
import { withStamps } from '../../../e2e/earned';
import type { Adventure, Pick } from '../src/adventures';
import type { Invitation } from '../src/encores';
import type { DOCKS, LetterTrip, Postbook } from '../src/letterVoyages';
import type { PROJECTS } from '../src/bellCargo';
const projects: typeof PROJECTS = JSON.parse(readFileSync('modules/story/src/bellCargo.json', 'utf8'));
const savedEchoKey = 'echo/1-0-2-0/1-2';
const savedEcho: LetterTrip = { id: 'echo', edition: { find: 1, plan: 0, amount: 2, ending: 0 }, page: { trail: 1, amount: 2 },
  from: 'reef', step: 'landed', route: 0, hand: 1, clue: false, count: false };
async function restorePostbook(p: Page, book: Postbook) {
  await p.evaluate(async postbook => {
    const db = await new Promise<IDBDatabase>(ok => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => ok(r.result); });
    const tx = db.transaction('kv', 'readwrite'), kv = tx.objectStore('kv'), row = kv.get('bookmark:story-shelf');
    row.onsuccess = () => {
      const record = row.result;
      record.value.fields.islandLetterVoyages = postbook;
      kv.put(record);
    };
    await new Promise<void>((ok, fail) => { tx.oncomplete = () => ok(); tx.onerror = () => fail(tx.error); });
    db.close();
  }, book);
}
const invitations: Invitation[] = JSON.parse(readFileSync('modules/story/src/encores.json', 'utf8'));
const ADVENTURES: Adventure[] = JSON.parse(readFileSync('modules/story/src/adventures.json', 'utf8'));
const ports: { id: string; name: string }[] = JSON.parse(readFileSync('modules/story/src/letters.json', 'utf8'));
const portName = (id: string) => ports.find(p => p.id === id)!.name;
const docks: typeof DOCKS = JSON.parse(readFileSync('modules/story/src/letterRoutes.json', 'utf8'));

test.beforeEach(quiet);
const btn = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
const card = (p: Page, a: Adventure) => p.getByRole('region', { name: a.title });
const islandStory = (p: Page) => p.getByRole('region', { name: 'What would you like to do?' }).getByRole('button', { name: /^Story/ });
const nav = (p: Page, name: string) => p.getByRole('navigation', { name: 'Activities' }).getByRole('button', { name, exact: true });
async function disconnectForVoyage(p: Page) {
  if (!test.info().config.metadata.offlineBuild) return;
  await expect.poll(() => p.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await p.context().setOffline(true);
}
async function rack(p: Page, withMath = false) {
  await onboard(p);
  await btn(p, 'Grown-ups').click(); await btn(p, 'Settings').click();
  await p.getByText('Story: a chapter book with choices', { exact: true }).click();
  if (withMath) await p.getByText('Math: fractions, and the skills under them', { exact: true }).click();
  await btn(p, 'Back to the island').click(); await btn(p, 'Story').click(); await btn(p, 'Open island adventures').click();
}
async function firstStop(p: Page, a: Adventure, find: Pick) {
  await card(p, a).getByRole('button', { name: /Start this adventure|Make another version/ }).click();
  await btn(p, a.find.choices[find].label).click(); await btn(p, 'Go to ' + portName(a.make.port)).click();
}
async function keep(p: Page, a: Adventure, ending: Pick) {
  await btn(p, 'Go to ' + portName(a.share.port)).click();
  await btn(p, a.share.choices[ending].label).click();
  await btn(p, 'Keep my storybook').click(); await expect(p.getByRole('heading', { name: 'My finished storybook' })).toBeVisible();
}

for (const a of ADVENTURES) test(a.title + ' keeps both discoveries, both plans and both endings playable', async ({ page: p }) => {
  await rack(p);
  for (const choice of [0, 1] as const) {
    await card(p, a).getByRole('button', { name: choice ? 'Make another version' : 'Start this adventure' }).click();
    await expect(btn(p, 'Go to ' + portName(a.make.port))).toBeDisabled();
    await btn(p, 'Look for a clue').click();
    for (const [i, line] of a.find.notice.entries()) {
      await btn(p, line).click(); await expect(p.getByRole('status')).toHaveText(a.find.feedback[i]);
    }
    await btn(p, a.find.choices[choice].label).click();
    await expect(p.getByText(a.find.choices[choice].result, { exact: true })).toBeVisible();
    await btn(p, 'Go to ' + portName(a.make.port)).click();
    await expect(p.locator('.letter-paper p').first()).toContainText(a.find.choices[choice].item);
    await btn(p, a.make.plans[choice].label).click();
    const size = a.make.plans[choice].size, n = a.id === 'museum' ? (choice ? size : 0) : (choice ? 4 : 1);
    const adjust = btn(p, choice ? 'One more' : 'One fewer');
    for (let i = 0; i < Math.abs(2 - n); i++) await adjust.click();
    await expect(adjust).toBeDisabled();
    await expect(p.locator('p[aria-live="polite"]')).toContainText(String(a.id === 'museum' ? size - n : a.id === 'lantern' ? size * n / 2 : size * n));
    await btn(p, 'Count with me').click(); await expect(p.getByText(a.make.example, { exact: true })).toBeVisible();
    if (a.id === 'tune') {
      await btn(p, 'Play my tune').click(); await expect(p.locator('.workshop-cell.beat')).toHaveCount(1);
      await btn(p, 'Stop the tune').click(); await expect(p.locator('.workshop-cell.beat')).toHaveCount(0);
    } else if (a.id === 'lantern') {
      const lamp = btn(p, 'Light my lantern');
      if (await lamp.count()) await lamp.click();
      await expect(p.locator('.prop-lantern.open .filled')).toHaveCount(size * n / 2);
    } else {
      const lid = btn(p, 'Open my case');
      if (await lid.count()) await lid.click();
      await expect(p.locator('.prop-museum .filled')).toHaveCount(size - n);
      if (choice) {
        await btn(p, a.make.plans[0].label).click(); await expect(btn(p, 'One more')).toBeDisabled();
        await expect(p.getByText('The visitors get 6 prints. The case keeps 0 prints.', { exact: true })).toBeVisible();
        await btn(p, a.make.plans[1].label).click(); await btn(p, 'One more').click(); await btn(p, 'One more').click();
      }
    }
    const fits = await p.locator('.workshop-object').evaluate(object => {
      const frame = object.getBoundingClientRect();
      return [...object.querySelectorAll('.workshop-cell')].every(cell => {
        const r = cell.getBoundingClientRect();
        return r.left >= frame.left - 1 && r.right <= frame.right + 1 && r.top >= frame.top - 1 && r.bottom <= frame.bottom + 1;
      });
    });
    expect(fits).toBe(true);
    if (choice === 0) await axe(p, a.title + ' workshop');
    await keep(p, a, choice);
    await expect(p.getByText(a.share.choices[choice].result, { exact: true })).toBeVisible();
    for (const i of [1, 2]) await expect(p.locator('.book-page').nth(i)).toContainText(a.find.choices[choice].item);
    await btn(p, 'All adventures').click();
  }
  const shelf = card(p, a);
  await shelf.getByText('My storybooks · 2').click();
  await shelf.getByRole('button', { name: new RegExp(a.find.choices[0].label) }).click();
  await expect(p.getByText(a.share.choices[0].result, { exact: true })).toBeVisible();
  await btn(p, 'Put this in my harbour show').click();
  await p.getByLabel('Which version of ' + a.title + '?').selectOption({ index: 0 });
  await btn(p, 'Open the curtain').click(); await expect(p.getByText(a.share.visitors[1])).toBeVisible();
});

test('park two adventures, a lit lantern and a reading clue, then carry on after a break and reload', async ({ page: p }) => {
  const [tune, lantern] = ADVENTURES;
  await rack(p); await firstStop(p, lantern, 1); await btn(p, lantern.make.plans[1].label).click();
  await btn(p, 'One more').click(); await btn(p, 'Light my lantern').click(); await btn(p, 'Count with me').click();
  await btn(p, 'I need a break').click(); await btn(p, 'Carry on your island adventure').click();
  await expect(btn(p, 'Turn the lamp off')).toBeVisible();
  await btn(p, 'All adventures').click(); await card(p, tune).getByRole('button', { name: 'Start this adventure' }).click();
  await btn(p, 'Look for a clue').click(); await btn(p, tune.find.notice[0]).click();
  await nav(p, 'Today').click(); await nav(p, 'Story').click(); await expect(p.getByRole('status')).toHaveText(tune.find.feedback[0]);
  await p.reload(); await islandStory(p).click(); await expect(p.getByRole('status')).toHaveText(tune.find.feedback[0]);
  await btn(p, 'All adventures').click(); await card(p, lantern).getByRole('button', { name: 'Carry on at stop 2' }).click();
  await expect(p.locator('.prop-lantern.open .filled')).toHaveCount(6); await expect(p.getByText(lantern.make.example)).toBeVisible();
  await keep(p, lantern, 0); await btn(p, 'All adventures').click(); await firstStop(p, lantern, 0);
  await btn(p, 'All adventures').click(); const versions = card(p, lantern); await versions.getByText('My storybooks · 1').click();
  await versions.getByRole('button', { name: /Trace the gull wing/ }).click(); await btn(p, 'Back to my unfinished version').click();
  await expect(p.locator('.letter-paper p').first()).toContainText(lantern.find.choices[0].item);
});

test('stage all three creations, rearrange the acts, visit Today in mid-show and replay the curtain call', async ({ page: p }) => {
  await rack(p);
  for (const a of ADVENTURES) {
    await firstStop(p, a, 1); await keep(p, a, 1);
    await btn(p, 'Put this in my harbour show').click(); await btn(p, 'All adventures').click();
  }
  await btn(p, 'Open my harbour show').click();
  const acts = p.locator('ol.programme > li');
  await expect(acts).toHaveCount(3);
  await acts.nth(2).getByRole('button', { name: 'Move earlier' }).click();
  await acts.first().getByRole('button', { name: 'Leave out of the show' }).click();
  await btn(p, 'Add the sound box').click();
  await expect(acts.locator('h3')).toHaveText(['1. The pocket museum', '2. The paper lantern', '3. The sound box']);
  await axe(p, 'show programme'); await btn(p, 'Open the curtain').click();
  await expect(p.getByText(ADVENTURES[2].share.visitors[1])).toBeVisible(); await btn(p, 'Open my case').click();
  await btn(p, 'Next act').click(); await expect(p.getByText('The case closes with a soft click.')).toBeVisible();
  await btn(p, 'Light my lantern').click(); await nav(p, 'Today').click(); await nav(p, 'Story').click();
  await expect(btn(p, 'Turn the lamp off')).toBeVisible(); await expect(p.getByText('Act 2 of 3')).toBeVisible();
  await axe(p, 'lantern on stage'); await btn(p, 'Next act').click(); await btn(p, 'Take a bow').click();
  await expect(p.getByRole('heading', { name: 'The curtain call' })).toBeVisible();
  await btn(p, 'Play my show again').click(); await expect(p.getByRole('heading', { name: 'The pocket museum' })).toBeVisible();
  await btn(p, 'Backstage').click(); await expect(acts).toHaveCount(3);
  while (await acts.count()) await acts.first().getByRole('button', { name: 'Leave out of the show' }).click();
  await expect(btn(p, 'Open the curtain')).toBeDisabled();
});

test('a full lesson day leaves adventures open and a saved book earns no lesson score', async ({ page: p }) => {
  await rack(p);
  await setSettings(p, { perDay: 1 });
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => resolve(r.result); });
    const tx = db.transaction('events', 'readwrite');
    for (const action of ['start', 'finish']) tx.objectStore('events').put({ id: action, ts: Date.now(), type: 'session', session: 'prior', action });
    await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
  });
  await p.reload(); await islandStory(p).click(); await btn(p, 'Story shelf').click();
  await expect(btn(p, 'Start chapter 1')).toBeDisabled();
  await btn(p, 'Open island adventures').click(); await firstStop(p, ADVENTURES[0], 1); await keep(p, ADVENTURES[0], 0);
  const events = await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const q = indexedDB.open('wayfinder'); q.onsuccess = () => resolve(q.result); });
    const all = await new Promise<any[]>(resolve => { const q = db.transaction('events').objectStore('events').getAll(); q.onsuccess = () => resolve(q.result); }); db.close(); return all;
  });
  expect(events.filter(e => e.type === 'answer' || e.type === 'world' || (e.type === 'session' && e.session !== 'prior'))).toHaveLength(0);
});

test('a postcard crosses into an adventure and the same letter waits when he comes back', async ({ page: p }) => {
  const museum = ADVENTURES[2];
  await rack(p); await btn(p, 'Story shelf').click(); await btn(p, 'Open island letters').click();
  await btn(p, /Bluegum tree nursery/).click(); await btn(p, 'The four-row tray').click(); await btn(p, 'See what happens').click();
  await btn(p, 'Send this news by post boat').click(); await p.getByLabel('Where shall the news go?').selectOption('fossil');
  await btn(p, 'Send to Fossil Bay').click(); await btn(p, 'Open a letter from Fossil Bay').click();
  await btn(p, 'Label the spirals').click(); await btn(p, 'See what happens').click();
  await btn(p, 'Go on an adventure · ' + museum.title).click(); await expect(p.getByRole('heading', { name: museum.find.title })).toBeVisible();
  await p.getByText('The postcard at Fossil Bay', { exact: true }).click();
  await expect(p.getByText('The gate tray has two dark rows where you watered it.')).toBeVisible();
  await btn(p, museum.find.choices[1].label).click(); await btn(p, 'Go to Bluegum tree nursery').click();
  await btn(p, 'Back to my letter').click(); await expect(btn(p, 'Try the other choice')).toBeVisible();
  await btn(p, 'Go on an adventure · ' + museum.title).click(); await expect(p.getByRole('heading', { name: museum.make.title })).toBeVisible();
});

test('the sound box plays the chosen number of notes, stops on leaving, and respects sound turned off', async ({ page: p }) => {
  await p.addInitScript(() => {
    const heard: number[] = [];
    Object.assign(window, { heardNotes: heard });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when?: number) { heard.push(this.frequency.value); return start.call(this, when); };
  });
  const notes = () => p.evaluate(() => (window as Window & { heardNotes: number[] }).heardNotes.filter(n => n === 660));
  const tune = ADVENTURES[0];
  await rack(p); await firstStop(p, tune, 1); await btn(p, 'Play my tune').click();
  await expect.poll(notes).toHaveLength(4); await expect(btn(p, 'Play my tune')).toBeVisible();
  await btn(p, 'Play my tune').click(); await nav(p, 'Today').click();
  const atExit = await notes();
  await p.waitForTimeout(800); expect(await notes()).toEqual(atExit);
  await setSettings(p, { sound: false }); await p.reload(); await islandStory(p).click();
  await btn(p, 'Play my tune').click(); await expect(p.locator('.workshop-cell.beat')).toHaveCount(1);
  await expect(btn(p, 'Play my tune')).toBeVisible(); expect(await notes()).toHaveLength(0);
});

test('the illustrated shelf follows picture preferences and each creation still works with pictures off', async ({ page: p }) => {
  await rack(p);
  await setSettings(p, { pictures: true }); await p.reload(); await islandStory(p).click();
  const covers = p.locator('.adventure-cover img'); await expect(covers).toHaveCount(3);
  expect(await covers.evaluateAll(async images => Promise.all(images.map(async el => {
    const img = el as HTMLImageElement; await img.decode(); return img.naturalWidth;
  })))).toEqual([864, 864, 864]);
  await setSettings(p, { pictures: false }); await p.reload(); await islandStory(p).click(); await expect(covers).toHaveCount(0);
  await firstStop(p, ADVENTURES[1], 0); await btn(p, 'Light my lantern').click();
  await expect(p.locator('.prop-lantern.open .filled')).toHaveCount(2);
});

for (const a of ADVENTURES) test(a.title + ' sends its own prop on both island trails and keeps earlier pages', async ({ page: p }) => {
  test.setTimeout(120_000);
  await rack(p); await firstStop(p, a, 1);
  await btn(p, a.make.plans[1].label).click();
  const more = btn(p, 'One more');
  if (a.id === 'museum') while (await more.isEnabled()) await more.click();
  else await more.click();
  await keep(p, a, 1); await btn(p, 'Put this in my harbour show').click(); await btn(p, 'Open the curtain').click();
  const pairs = invitations.filter(v => v.act === a.id);
  await btn(p, 'Choose ' + portName(pairs[0].port)).click();
  await btn(p, 'Take a bow').click();
  for (const [i, v] of pairs.entries()) {
    if (i) await p.getByText('Read the other invitation', { exact: true }).click();
    await btn(p, 'Sail to ' + portName(v.port)).click();
    await expect(p.getByRole('heading', { name: v.title, exact: true })).toBeVisible();
    const source = p.locator('.letter-paper p').first();
    await expect(source).toContainText(a.find.choices[1].item);
    await expect(source).toContainText(a.id === 'tune' ? '9 taps' : a.id === 'lantern' ? '6 lit panes' : 'All the loose copies went to visitors');
    await expect(btn(p, 'Go with my choice')).toBeDisabled();
    await btn(p, 'Look for a clue').click(); await expect(p.getByText(v.clue, { exact: true })).toBeVisible();
    for (const path of [0, 1] as const) {
      const trail = v.trails[path];
      await btn(p, trail.go).click(); await expect(p.getByRole('status')).toHaveText(trail.scene);
      await btn(p, 'Go with my choice').click();
      const adjust = btn(p, path ? 'One more' : 'One fewer');
      while (await adjust.isEnabled()) await adjust.click();
      await expect(adjust).toBeDisabled();
      if (!path) { await btn(p, 'Count with me').click(); await expect(p.locator('.count-note')).toContainText('='); }
      const numberLine = await p.locator('p[aria-live="polite"]').innerText();
      await nav(p, 'Today').click(); await nav(p, 'Story').click();
      await expect(p.locator('p[aria-live="polite"]')).toHaveText(numberLine);
      if (v.id === 'drawer') await expect(p.locator('.voyage-marks .inked')).toHaveCount(1);
      if (v.id === 'seedpress') await expect(p.locator('.voyage-marks .inked')).toHaveCount(path ? 6 : 0);
      await btn(p, 'See what happens').click();
      await expect(p.locator('blockquote')).toHaveText(trail.line); await expect(p.getByText(numberLine, { exact: true })).toBeVisible();
      const end = !path ? v.id === 'drawer' ? 1 : 0 : 2;
      await expect(p.getByText(v.endings[end], { exact: true })).toBeVisible();
      await btn(p, 'Follow this letter').click();
      const dock = docks[v.port], route = dock.routes[path];
      await expect(p.locator('article').first()).toContainText(v.replies[path]);
      await expect(btn(p, 'Pack for this trip')).toBeDisabled();
      await btn(p, 'Find a clue in the notes').click(); await expect(p.getByText(dock.clue, { exact: true })).toBeVisible();
      await btn(p, route.job + ' · ' + portName(route.to)).click(); await btn(p, 'Pack for this trip').click();
      await expect(p.locator('article').first()).toContainText(numberLine);
      await btn(p, 'Share as evenly as I can').click();
      const trays = p.locator('.stamp-trays .voyage-count-row');
      const hand = await trays.nth(0).locator('.inked').count(), post = await trays.nth(1).locator('.inked').count();
      expect(hand - post).toBeLessThanOrEqual(1); expect(hand).toBeGreaterThanOrEqual(post);
      if (hand === post) {
        await btn(p, 'Take the same number to ' + portName(dock.routes[1 - path].to)).click();
        await btn(p, 'Take the same number to ' + portName(route.to)).click();
      }
      await btn(p, path ? 'Take them all' : 'Post them all').click();
      const stamps = await p.locator('.stamp-trays .inked').count();
      await expect(p.locator('.stamp-trays .voyage-count-row').nth(path ? 0 : 1).locator('.inked')).toHaveCount(stamps);
      await btn(p, 'Sail to ' + portName(route.to)).click();
      await expect(p.getByText(route.scene, { exact: true })).toBeVisible();
      await expect(p.getByText(docks[route.to].atLanding[path ? Math.min(2, stamps) : 0], { exact: true })).toBeVisible();
      await expect(p.getByRole('heading', { name: 'A letter from ' + portName(route.to) })).toBeVisible();
      await btn(p, 'Back to my island visit').click();
      if (!path) await btn(p, 'Try another trail').click();
    }
    await p.getByText('My pages from this visit · 2', { exact: true }).click();
    await btn(p, new RegExp('^' + v.trails[0].go)).click(); await expect(p.locator('blockquote')).toHaveText(v.trails[0].line);
    await btn(p, 'Back to my harbour show').click(); await expect(p.getByRole('heading', { name: 'The curtain call' })).toBeVisible();
    await p.getByText('A note back from ' + v.host, { exact: true }).click();
    await expect(p.getByText(v.replies[1], { exact: true })).toBeVisible();
  }
  await btn(p, 'Change my show').click(); await btn(p, 'Leave out of the show').click(); await btn(p, 'All adventures').click();
  for (const v of pairs) {
    await p.locator('.voyage-shelf summary').filter({ hasText: v.title }).click();
    await p.locator('.voyage-shelf details').filter({ hasText: v.title }).getByRole('button', { name: 'Read my island page' }).click();
    await expect(p.locator('blockquote')).toHaveText(v.trails[0].line); await btn(p, 'All adventures').click();
  }
});

test('an invitation waits at an old curtain call and a mid-voyage count reopens offline', async ({ page: p, context }) => {
  const a = ADVENTURES[0], v = invitations.find(v => v.id === 'railband')!;
  await rack(p); await firstStop(p, a, 0); await keep(p, a, 0); await btn(p, 'Put this in my harbour show').click();
  await btn(p, 'Open the curtain').click(); await btn(p, 'Take a bow').click();
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const q = indexedDB.open('wayfinder'); q.onsuccess = () => resolve(q.result); });
    const tx = db.transaction('kv', 'readwrite'), store = tx.objectStore('kv');
    const req = store.get('bookmark:island-adventures');
    req.onsuccess = () => { const row = req.result; delete row.value.fields.stageInvitations; delete row.value.fields.islandLogbook; store.put(row); };
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); db.close();
  });
  await p.reload(); await islandStory(p).click();
  await expect(btn(p, 'Sail to Reef Island')).toBeVisible(); await btn(p, 'Sail to Rail Coast').click();
  await axe(p, 'two lines on the island timetable'); await btn(p, v.trails[1].go).click(); await btn(p, 'Go with my choice').click();
  await btn(p, 'One more').click(); await btn(p, 'Count with me').click(); await axe(p, 'island counting controls');
  await btn(p, 'I need a break').click(); await btn(p, 'Carry on your island adventure').click();
  if (await p.evaluate(() => !!navigator.serviceWorker.controller)) await context.setOffline(true);
  await p.reload(); await islandStory(p).click();
  await expect(p.getByText('2 × 4 = 8', { exact: true })).toBeVisible(); await btn(p, 'See what happens').click();
  await expect(p.getByText(v.endings[1], { exact: true })).toBeVisible(); await axe(p, 'finished island page');
  await btn(p, 'Back to my harbour show').click(); await axe(p, 'invitations at the curtain');
  await context.setOffline(false);
});

test('the island band plays the saved ticket pattern for the chosen rounds, also at large text sizes', async ({ page: p }) => {
  await p.addInitScript(() => {
    const taps: number[] = [];
    Object.assign(window, { bandTaps: taps });
    const start = OscillatorNode.prototype.start;
    OscillatorNode.prototype.start = function (when?: number) { if (this.frequency.value === 660) taps.push(performance.now()); return start.call(this, when); };
  });
  const a = ADVENTURES[0];
  await rack(p); await firstStop(p, a, 1);
  await btn(p, 'One fewer').click(); await keep(p, a, 0);
  await btn(p, 'Put this in my harbour show').click();
  await setSettings(p, { size: 4, theme: 'contrast', pictures: false });
  await p.setViewportSize({ width: 320, height: 640 }); await p.reload(); await islandStory(p).click();
  const fits = () => expect.poll(() => p.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
  await btn(p, 'Open the curtain').click(); await fits();
  await expect(p.locator('.voyage-invite svg[role="img"]')).toHaveCount(0);
  await btn(p, 'Choose Rail Coast').click(); await btn(p, 'Take a bow').click(); await fits();
  await btn(p, 'Sail to Rail Coast').focus(); await p.keyboard.press('Enter'); await fits();
  await btn(p, 'Meet the six o’clock band').click(); await btn(p, 'Go with my choice').click();
  await btn(p, 'One more').click(); await btn(p, 'One more').click(); await btn(p, 'Try my sound box').click();
  await expect(p.locator('.workshop-group')).toHaveCount(1);
  await expect(p.locator('.workshop-cell')).toHaveCount(2); await fits();
  await btn(p, 'Play 3 rounds').click();
  await expect(btn(p, 'Play 3 rounds')).toBeVisible({ timeout: 12_000 });
  expect(await p.evaluate(() => (window as Window & { bandTaps: number[] }).bandTaps.length)).toBe(6);
  await p.setViewportSize({ width: 768, height: 900 }); await btn(p, 'See what happens').click(); await fits();
  await btn(p, 'Back to my harbour show').click(); await p.getByText('A note back from Mr. Haddad').click(); await fits();
  await btn(p, 'Follow this letter').click(); await p.setViewportSize({ width: 320, height: 640 }); await fits();
  await btn(p, docks.rail.routes[0].job + ' · Windy Cape').focus(); await p.keyboard.press('Enter');
  await btn(p, 'Pack for this trip').click(); await btn(p, 'Take them all').click(); await fits();
  await expect(p.locator('.stamp-trays .inked')).toHaveCount(7);
  await btn(p, 'Take just my sound box to Fossil Bay').click(); await btn(p, 'Sail to Fossil Bay').click(); await fits();
  await expect(p.locator('article').first()).toContainText('All the stamps went by post.');
  await expect(p.locator('.letter-voyage svg[role="img"]')).toHaveCount(0);
});

test('a return letter keeps his cargo through detours, an offline crossing and a visit to an island that got his post', async ({ page: p, context }) => {
  test.setTimeout(120_000);
  const v = invitations.find(v => v.id === 'echo')!, a = ADVENTURES[0];
  const routeTo = async (from: string, to: string) => {
    const r = docks[from].routes.find(r => r.to === to)!;
    await btn(p, r.job + ' · ' + portName(to)).click(); await btn(p, 'Pack for this trip').click();
  };
  await rack(p, true); await firstStop(p, a, 1); await keep(p, a, 0);
  await btn(p, 'Put this in my harbour show').click(); await btn(p, 'Open the curtain').click(); await btn(p, 'Take a bow').click();
  await btn(p, 'Sail to Reef Island').click(); await btn(p, v.trails[1].go).click(); await btn(p, 'Go with my choice').click();
  await btn(p, 'See what happens').click(); await btn(p, 'Story shelf').click();
  await btn(p, 'Open island letters').click(); await btn(p, 'Reef Island').click();
  await p.getByText('Reef Island remembers · 1', { exact: true }).click();
  await expect(p.locator('details.port-memory[open]')).toContainText('the clicks of two pebbles to the boat shed');
  await btn(p, 'Story shelf').click(); await btn(p, 'Open island adventures').click();
  await btn(p, 'Back to my harbour show').click(); await btn(p, 'Play my show again').click();
  // A device with a kept island page but no letter-voyage save can start at its old stage door.
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const q = indexedDB.open('wayfinder'); q.onsuccess = () => resolve(q.result); });
    const tx = db.transaction('kv', 'readwrite'), store = tx.objectStore('kv'), q = store.get('bookmark:story-shelf');
    q.onsuccess = () => { const row = q.result; delete row.value.fields.islandLetterVoyages; store.put(row); };
    await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); }); db.close();
  });
  await p.reload(); await islandStory(p).click(); await p.getByText('A note back from Mari', { exact: true }).click();
  await btn(p, 'Follow this letter').click(); await p.getByText('Inside my travelling bag', { exact: true }).click();
  await expect(p.locator('details[open]').filter({ hasText: 'Inside my travelling bag' })).toContainText('Call gets 2. Answer gets 2.');
  await axe(p, 'the two ferry requests'); await routeTo('reef', 'rail'); await btn(p, 'Post them all').click(); await btn(p, 'Take one more stamp').click();
  await btn(p, 'Count my stamps').click(); await expect(p.locator('.count-note')).toHaveText('1 + 2 = 3'); await axe(p, 'the two stamp trays');
  await btn(p, 'Ride with the bigger stack to Bluegum tree nursery').click();
  await expect(btn(p, 'Sail to Bluegum tree nursery')).toBeVisible(); await expect(p.locator('.count-note')).toHaveText('2 + 1 = 3');
  await btn(p, 'Ride with the smaller stack to Rail Coast').click();
  for (const activity of ['Reading', 'Math', 'Today']) {
    await nav(p, activity).click(); await nav(p, 'Story').click();
    await expect(p.locator('.count-note')).toHaveText('1 + 2 = 3');
  }
  await btn(p, 'I need a break').click(); await btn(p, 'Carry on your island adventure').click();
  await disconnectForVoyage(p);
  await p.reload(); await islandStory(p).click();
  await expect(p.locator('.count-note')).toHaveText('1 + 2 = 3'); await btn(p, 'Sail to Rail Coast').click();
  await expect(p.getByRole('heading', { name: 'A letter from Rail Coast' })).toBeVisible(); await axe(p, 'the landing and its next letter');
  await btn(p, 'Follow the next letter').click(); await routeTo('rail', 'cape'); await btn(p, 'Post them all').click();
  await btn(p, 'Ride with the bigger stack to Fossil Bay').click(); await btn(p, 'Sail to Fossil Bay').click();
  await btn(p, 'Follow the next letter').click(); await routeTo('fossil', 'nursery'); await btn(p, 'Post them all').click();
  await btn(p, 'Sail to Bluegum tree nursery').click();
  await expect(p.locator('blockquote')).toContainText('Our post from Reef Island held 2 picture stamps');
  await expect(p.locator('article').first()).toContainText('the sound box with the clicks of two pebbles from Fossil Bay');
  await btn(p, 'All adventures').click(); const shelf = p.getByRole('region', { name: 'My letter voyages' });
  await shelf.locator('summary').filter({ hasText: 'the boat shed' }).click(); await shelf.getByRole('button', { name: 'Read my landing letter' }).click();
  await expect(p.locator('blockquote')).toContainText('2 picture stamps');
  await btn(p, 'Story shelf').click(); await btn(p, 'Open island letters').click();
  await expect(p.getByText('Reef Island remembers · 1', { exact: true })).toBeVisible();
  await btn(p, 'All island letters').click(); await btn(p, 'Bluegum tree nursery').click();
  await p.getByText('Bluegum tree nursery remembers · 2', { exact: true }).click();
  const memory = p.locator('details.port-memory[open]');
  await expect(memory.locator('li')).toHaveCount(2); await expect(memory).toContainText('All the stamps went by post.');
  await expect(memory).toContainText('Our post from Reef Island held 2 picture stamps'); await expect(memory).toContainText('Call gets 2. Answer gets 2.');
  await context.setOffline(false);
});

test('the two island witnesses lead to one bell boat and the stamps build different places on return', async ({ page: p, context }, info) => {
  test.setTimeout(120_000);
  const a = ADVENTURES[0], v = invitations.find(v => v.id === 'echo')!;
  const sail = async (from: string, to: string, split: 'all' | 'one') => {
    const route = docks[from].routes.find(r => r.to === to)!;
    await btn(p, route.job + ' · ' + portName(to)).click(); await btn(p, 'Pack for this trip').click();
    await btn(p, split === 'all' ? 'Take them all' : 'Post them all').click();
    if (split === 'one') await btn(p, 'Take one more stamp').click();
    await btn(p, 'Sail to ' + portName(to)).click();
  };
  const picture = async (name: string) => { await p.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' }); };
  await rack(p, true); await setSettings(p, { pictures: true }); await p.reload(); await islandStory(p).click();
  await firstStop(p, a, 1); await keep(p, a, 0); await btn(p, 'Put this in my harbour show').click();
  await btn(p, 'Open the curtain').click(); await btn(p, 'Take a bow').click();
  await btn(p, 'Sail to Reef Island').click(); await btn(p, v.trails[1].go).click(); await btn(p, 'Go with my choice').click();
  await btn(p, 'See what happens').click(); await btn(p, 'Follow this letter').click();
  await sail('reef', 'rail', 'one');
  const rail = p.getByRole('region', { name: 'Stamp finds at Rail Coast' });
  await rail.getByText('Lift the ticket flap', { exact: true }).click();
  await expect(rail).toContainText('brass button'); await expect(rail.getByText('Open the night crew\'s tin')).toHaveCount(0);
  await btn(p, 'Read the two mystery letters').click();
  await expect(p.locator('article').nth(0)).toContainText('Mr. Haddad at Rail Coast');
  await expect(p.locator('article').nth(0)).toContainText('the clicks of two pebbles');
  await expect(p.locator('article').nth(1)).toContainText('Ranger Tess at Bluegum tree nursery');
  await expect(p.locator('article').nth(1)).toContainText('Your post brought 2 stamps.');
  await picture('two-letters'); await btn(p, 'Trace the sign').click(); await btn(p, 'Lay out the dots').click();
  await expect(p.locator('.bell-dots i')).toHaveCount(4); await expect(p.locator('.count-note')).toContainText('2 + 2 = 4');
  await axe(p, 'two mystery letters and an accessible tally'); await btn(p, 'Open the sailing chart').click();
  await expect(p.getByRole('group', { name: 'Four docks on this tide' }).getByRole('button')).toHaveCount(4);
  await expect(p.locator('.bell-chart svg[role="img"]')).toHaveCount(4); await picture('sailing-chart');
  await btn(p, 'Keep the clues beside the chart').click(); await expect(p.getByRole('complementary', { name: 'Clues beside the chart' })).toContainText('2 + 2 = 4');
  await axe(p, 'four dock cards with different signs and counts');
  await btn(p, 'Sail to Fossil Bay').click(); await expect(p.locator('article')).toContainText('The sail sign fits.');
  await nav(p, 'Reading').click(); await nav(p, 'Math').click(); await nav(p, 'Today').click(); await nav(p, 'Story').click();
  await expect(p.getByRole('heading', { name: 'At Fossil Bay' })).toBeVisible();
  await btn(p, 'I need a break').click(); await btn(p, 'Carry on your island adventure').click();
  await disconnectForVoyage(p);
  await p.reload(); await islandStory(p).click(); await expect(p.getByRole('heading', { name: 'At Fossil Bay' })).toBeVisible();
  await btn(p, 'Back to the sailing chart').click(); await expect(btn(p, 'Sail to Fossil Bay')).toHaveAccessibleDescription(/Visited/);
  await expect(p.getByRole('complementary', { name: 'Clues beside the chart' })).toBeVisible();
  await btn(p, 'Sail to Reef Island').click(); await expect(p.locator('article')).toContainText('The dock number fits.');
  await btn(p, 'Back to the sailing chart').click(); await btn(p, 'Sail to Windy Cape').click();
  await expect(p.locator('article')).toContainText('different sign and number');
  await btn(p, 'Back to the sailing chart').click(); await btn(p, 'Sail to Star Point').focus(); await p.keyboard.press('Enter');
  await expect(p.getByRole('heading', { name: 'You found the bell boat' })).toBeVisible(); await btn(p, 'Pull the bell rope').click();
  await expect(p.getByRole('status')).toContainText('round window'); await picture('found-the-boat'); await axe(p, 'found the bell boat');
  await btn(p, 'Back to my letter voyage').click(); await btn(p, 'Follow the next letter').click(); await sail('rail', 'cape', 'all');
  await btn(p, 'Follow the next letter').click(); await sail('cape', 'reef', 'one');
  await btn(p, 'Follow the next letter').click(); await sail('reef', 'rail', 'one');
  await expect(rail).toContainText('You left 2 stamps here. 2 stamps came by post.');
  await rail.getByText('Open the night crew\'s tin', { exact: true }).click(); await expect(rail).toContainText('steam train seems to move');
  await rail.getByText('Set the tin by the hatch', { exact: true }).click(); await expect(rail).toContainText('pick up its red flag');
  await rail.locator('summary').last().scrollIntoViewIfNeeded(); await picture('what-the-stamps-built');
  await btn(p, 'All adventures').click(); const bellShelf = p.getByRole('region', { name: 'Bell boat letters' });
  await bellShelf.getByText('Letters from earlier tides', { exact: true }).click();
  await bellShelf.getByRole('button', { name: /^Revisit tide 1/ }).click();
  await expect(p.getByRole('status')).toContainText('round window');
  await btn(p, 'Reread the two clues').click(); await expect(p.locator('.count-note')).toContainText('2 + 2 = 4');
  await context.setOffline(false);
});

test('older tides with an empty envelope or two rubbed-out dots stay playable at large type', async ({ page: p }) => {
  await rack(p);
  await setSettings(p, { pictures: false, theme: 'contrast', size: 4 });
  // This is the shipped, pre-mystery postbook shape with two confirmed sailings of the same three-stamp edition.
  await restorePostbook(p, { trips: { [savedEchoKey]: { ...savedEcho, from: 'rail', hand: 0 } },
    landings: [{ letter: savedEchoKey, from: 'reef', to: 'rail', other: 'nursery', hand: 3, post: 0 },
      { letter: savedEchoKey, from: 'rail', to: 'cape', other: 'fossil', hand: 0, post: 3 }] });
  await p.setViewportSize({ width: 320, height: 640 }); await p.reload(); await islandStory(p).click();
  const shelf = p.getByRole('region', { name: 'Bell boat letters' });
  await shelf.getByText('Letters from earlier tides').click(); await shelf.getByRole('button', { name: /^Open tide 1/ }).click();
  await expect(p.locator('article').nth(1)).toContainText('No stamps came by post this time.');
  await btn(p, 'Lay out the dots').click(); await expect(p.locator('.count-note')).toContainText('0 + 2 = 2');
  await btn(p, 'All adventures').click(); await shelf.getByRole('button', { name: /^Open tide 2/ }).click();
  await btn(p, 'Lay out the dots').click(); await expect(p.locator('.bell-dots .rubbed')).toHaveCount(2);
  await expect(p.locator('.count-note')).toContainText('3 − 2 = 1');
  await btn(p, 'Open the sailing chart').click(); await btn(p, 'Keep the clues beside the chart').click();
  await expect(p.locator('.bell-chart svg')).toHaveCount(0);
  const cards = p.getByRole('group', { name: 'Four docks on this tide' }).getByRole('button');
  expect(await cards.evaluateAll(nodes => nodes.every(el => {
    const r = el.getBoundingClientRect(); return r.left >= 0 && r.right <= 321 && r.height >= 44;
  }))).toBe(true);
  await btn(p, 'Sail to Bluegum tree nursery').focus(); await p.keyboard.press('Enter');
  await expect(p.getByRole('heading', { name: 'You found the bell boat' })).toBeVisible();
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('ringing the bell brings two cargo requests and the split changes both islands on return', async ({ page: p, context }, info) => {
  test.setTimeout(120_000);
  const a = ADVENTURES[0], echo = invitations.find(v => v.id === 'echo')!;
  const photo = async (name: string) => p.screenshot({ path: info.outputPath(name + '.png'), animations: 'disabled' });
  const rail = 'Rail Coast', trees = 'Bluegum tree nursery';
  await rack(p, true); await setSettings(p, { pictures: true }); await p.reload(); await islandStory(p).click();
  await firstStop(p, a, 1); await keep(p, a, 0); await btn(p, 'Put this in my harbour show').click();
  await btn(p, 'Open the curtain').click(); await btn(p, 'Take a bow').click();
  await btn(p, 'Sail to Reef Island').click(); await btn(p, echo.trails[1].go).click(); await btn(p, 'Go with my choice').click();
  await btn(p, 'See what happens').click(); await btn(p, 'Follow this letter').click();
  await btn(p, docks.reef.routes.find(r => r.to === 'rail')!.job + ' · ' + rail).click();
  await btn(p, 'Pack for this trip').click(); await btn(p, 'Post them all').click(); await btn(p, 'Take one more stamp').click();
  await btn(p, 'Sail to ' + rail).click(); await btn(p, 'Read the two mystery letters').click();
  await btn(p, 'Open the sailing chart').click(); await btn(p, 'Sail to Star Point').click();
  await expect(btn(p, 'Open the two cargo requests')).toHaveCount(0);
  await btn(p, 'Pull the bell rope').click(); await btn(p, 'Ring it again').click(); await btn(p, 'Open the two cargo requests').click();
  await expect(p.getByRole('article').first()).toContainText('two boards at the top and two at the foot');
  await expect(p.getByRole('article').last()).toContainText('stand two boards on end and lay one board across them');
  await photo('cargo-letters'); await axe(p, 'two island cargo requests');
  await btn(p, 'Load the two boats').click(); await expect(btn(p, 'Send the cargo')).toBeDisabled();
  for (let n = 0; n < 4; n++) await btn(p, 'Load one board for ' + rail).click();
  await btn(p, 'Put one board back from ' + rail).click();
  await btn(p, 'Count the boards with me').click();
  await expect(p.getByRole('complementary', { name: 'Cargo counting mat' })).toContainText('3 + 0 + 4 = 7');
  await btn(p, 'Reread the two requests').click(); await btn(p, 'Load the two boats').click();
  for (const label of ['Reading', 'Math', 'Today', 'Story']) await nav(p, label).click();
  await btn(p, 'I need a break').click(); await btn(p, 'Carry on your island adventure').click();
  await disconnectForVoyage(p); await p.reload(); await islandStory(p).click();
  await expect(p.getByRole('status')).toContainText('4 boards still aboard');
  await p.getByRole('region', { name: 'Load for ' + trees }).getByRole('button', { name: 'Load the rest here' }).click();
  await expect(p.getByRole('complementary', { name: 'Cargo counting mat' })).toContainText('3 + 4 = 7');
  await p.getByRole('complementary', { name: 'Cargo counting mat' }).scrollIntoViewIfNeeded();
  await photo('cargo-split'); await axe(p, 'two boat loads and the cargo counting mat');
  await btn(p, 'Send the cargo').click(); await expect(p.getByRole('article').first()).toContainText('3 boards sent');
  await expect.poll(() => p.locator('main.cargo-desk').evaluate(el => el.scrollTop)).toBe(0);
  await expect(p.getByRole('article').last()).toContainText('4 boards sent'); await photo('cargo-route');
  await btn(p, 'Sail back to ' + trees).click(); const shelf = p.getByRole('region', { name: 'Cargo workshop at ' + trees });
  await expect(shelf).toContainText('1 seed shelf built'); await expect(shelf).toContainText('1 board set aside');
  await shelf.getByRole('img', { name: /3 of 3 boards in place/ }).scrollIntoViewIfNeeded(); await photo('seed-workshop');
  await shelf.getByText('Peek under the pot').click(); await expect(shelf).toContainText('fine white root');
  await expect(shelf.getByText('You lift the pot.', { exact: false })).toBeVisible(); await photo('under-the-pot'); await axe(p, 'a working island workshop');
  await btn(p, 'Sail back to ' + rail).click(); const ramp = p.getByRole('region', { name: 'Cargo workshop at ' + rail });
  await expect(ramp).toContainText('3 boards set aside. 1 board to finish'); await expect(ramp.getByText('Roll the mail cart')).toHaveCount(0);
  await ramp.getByRole('img', { name: /3 of 4 boards in place/ }).scrollIntoViewIfNeeded(); await photo('rail-workshop');
  await btn(p, 'See both deliveries').click();
  await expect(p.getByText(/You visited this workshop/)).toHaveCount(2);
  await btn(p, 'Back to the bell boat').click(); await btn(p, 'Ring it again').click(); await btn(p, 'Visit my cargo workshops').click();
  await expect(p.getByRole('heading', { name: 'Sail back to the workshops' })).toBeVisible();
  await btn(p, 'Back to the bell boat').click(); await btn(p, 'Back to my letter voyage').click();
  await expect(ramp).toContainText('Your boats brought 3 boards in all'); await context.setOffline(false);
});

test('the cargo count and both controls fit together on a narrow phone at the largest text size', async ({ page: p, hasTouch }) => {
  await rack(p, true);
  await setSettings(p, { size: 4, font: 'lexend', spacing: 'wide' });
  await restorePostbook(p, {
    trips: { [savedEchoKey]: savedEcho },
    landings: [{ letter: savedEchoKey, from: 'reef', to: 'rail', other: 'nursery', hand: 1, post: 2 }],
    bellSearches: { 0: { step: 'cargo', port: 'star', visits: ['star'], hint: false, count: false, pocket: false, rang: true,
      cargo: { page: 'pack', held: [0, 0], loads: [1, 0], sent: false, count: false, visits: [], port: null } } },
  });
  await p.setViewportSize({ width: 320, height: 568 });
  await p.reload();
  await islandStory(p).click();
  await btn(p, /^Revisit tide 1/).click();
  const group = p.getByRole('group', { name: 'Boards for Rail Coast' });
  await group.evaluate(el => el.scrollIntoView({ block: 'center' }));
  const add = btn(p, 'Load one board for Rail Coast');
  if (hasTouch) await add.tap();
  else await add.click();
  await expect(group.getByText('2 boards')).toBeVisible();
  // Visibility alone passes behind a clipped scroll area or an overlapping plus button.
  expect(await group.locator('button, b').evaluateAll(nodes => nodes.every(el => {
    const r = el.getBoundingClientRect();
    return el.scrollWidth <= el.clientWidth + 1 && [r.top + 3, r.bottom - 3].every(y =>
      el.contains(document.elementFromPoint(r.left + r.width / 2, y)));
  }))).toBe(true);
});

test('an old rung bell opens cargo mail and the next tide uses the boards already at each workshop', async ({ page: p }) => {
  test.setTimeout(90_000);
  await rack(p); await setSettings(p, { pictures: false, theme: 'contrast', size: 4 });
  await withStamps(p);
  const landing = { letter: savedEchoKey, from: 'reef', to: 'rail', other: 'nursery', hand: 1, post: 2 };
  await restorePostbook(p, { trips: { [savedEchoKey]: savedEcho }, landings: [landing, landing],
    bellSearches: { 0: { step: 'shore', port: 'star', visits: ['star'], hint: false, count: true, pocket: true, rang: true } } });
  await p.setViewportSize({ width: 320, height: 640 }); await p.reload(); await islandStory(p).click();
  const tides = p.getByRole('region', { name: 'Bell boat letters' });
  await tides.getByText('Letters from earlier tides').click(); await tides.getByRole('button', { name: /^Revisit tide 1/ }).click();
  await btn(p, 'Open the two cargo requests').click(); await btn(p, 'Load the two boats').click();
  const rail = p.getByRole('region', { name: 'Load for Rail Coast' });
  await rail.getByRole('button', { name: 'Load the rest here' }).focus(); await p.keyboard.press('Enter');
  await expect(rail).toContainText('7 boards'); await btn(p, 'Send the cargo').click();
  await btn(p, 'Sail back to Bluegum tree nursery').click();
  const trees = p.getByRole('region', { name: 'Cargo workshop at Bluegum tree nursery' });
  await expect(trees).toContainText('0 seed shelves built'); await expect(trees.getByRole('img')).toHaveCount(0);
  await expect(trees.getByText('Peek under the pot')).toHaveCount(0);
  await expect(btn(p, 'Bring my waving worm')).toHaveCount(0);
  await btn(p, 'Sail back to Rail Coast').click(); const workshop = p.getByRole('region', { name: 'Cargo workshop at Rail Coast' });
  await expect(workshop).toContainText('1 mail ramp built'); await expect(workshop).toContainText('3 boards set aside');
  await btn(p, 'All adventures').click(); await tides.getByRole('button', { name: /^Open tide 2/ }).click();
  await btn(p, 'Open the sailing chart').click(); await btn(p, 'Sail to Star Point').click(); await btn(p, 'Pull the bell rope').click();
  await btn(p, 'Open the two cargo requests').click(); await expect(p.getByRole('article').first()).toContainText('we had 3 boards set aside');
  await btn(p, 'Load the two boats').click(); await expect(p.getByRole('status')).toContainText('4 boards still aboard');
  await btn(p, 'Load one board for Rail Coast').click();
  await p.getByRole('region', { name: 'Load for Bluegum tree nursery' }).getByRole('button', { name: 'Load the rest here' }).click();
  await btn(p, 'Send the cargo').click(); await btn(p, 'Sail back to Rail Coast').click();
  await expect(workshop).toContainText('2 mail ramps built'); await workshop.getByText('Roll the mail cart').click();
  await expect(workshop).toContainText('station cat'); await btn(p, 'Sail back to Bluegum tree nursery').click();
  await expect(trees).toContainText('1 seed shelf built'); await expect(trees.getByRole('img')).toHaveCount(0);
  await btn(p, 'Bring my waving worm').click();
  await expect(trees.locator('.guest-visit')).toHaveText('A worm waves from the bigger pot.');
  await expect(trees.locator('canvas')).toHaveCount(0);
  await expect(trees).toContainText('1 seed shelf built');
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

for (const visits of [false,true]) test('all six island workshops show the boards that made their object and let him try it' +
    (visits?' with the matching stamp':''), async ({ page: p }, info) => {
  await rack(p); await setSettings(p, { pictures: true });
  if(visits) await withStamps(p);
  const guests:Record<string,[string,string]>={
    reef:['spotted ray','shrimp'], rail:['river boat','cat'], star:['moon crown','dome'],
    cape:['leaping fish','gull kite'], nursery:['waving worm','pot'], fossil:['spiral shell','stone'],
  };
  const book: Postbook = { trips: { [savedEchoKey]: savedEcho }, landings: [], bellSearches: {} };
  for (const from of ['rail', 'cape', 'fossil']) {
    const [to, other] = docks[from].routes.map(r => r.to);
    const i = book.landings.length;
    book.landings.push({ letter: savedEchoKey, from, to, other, hand: 1, post: 2 });
    book.bellSearches![i] = { step: 'cargo', port: null, visits: [], hint: false, count: false, pocket: false, rang: true,
      cargo: { page: 'map', held: [0, 0], loads: [projects[to].size, projects[other].size],
        sent: true, count: false, port: null, visits: [] } };
  }
  await restorePostbook(p, book); await p.reload(); await islandStory(p).click();
  const tides = p.getByRole('region', { name: 'Bell boat letters' });
  for (const [i, d] of book.landings.entries()) {
    if (i < 2) await tides.getByText('Letters from earlier tides').click();
    await tides.getByRole('button', { name: new RegExp('^Revisit tide ' + (i + 1)) }).click();
    for (const port of [d.to, d.other]) {
      const place = projects[port], name = portName(port);
      await btn(p, 'Sail back to ' + name).click();
      const workshop = p.getByRole('region', { name: 'Cargo workshop at ' + name });
      const sketch = workshop.getByRole('img', { name: place.item + ' plan. ' + place.size + ' of ' + place.size + ' boards in place.' });
      await expect(sketch.locator('g')).toHaveCount(place.size);
      if(!visits) await sketch.screenshot({ path: info.outputPath(port + '-build.png') });
      await expect(workshop.locator('.stamp-guests')).toHaveCount(0);
      const [stamp,line]=guests[port];
      const invitation=btn(p,'Bring my '+stamp);
      if(visits) await expect(invitation).toBeVisible();
      else await expect(invitation).toHaveCount(0);
      if(visits && port===d.to) await invitation.click();
      else await workshop.getByText(place.try, { exact: true }).click();
      await expect(workshop.getByText(place.result)).toBeVisible();
      if(visits) {
        if(port===d.other) await btn(p,'Try my '+stamp).click();
        await expect(invitation).toHaveCount(0);
        await expect(workshop.locator('.guest-visit canvas')).toBeInViewport({ratio:.95});
        await expect(workshop.locator('.guest-visit')).toContainText(line);
        await expect(sketch.locator('g')).toHaveCount(place.size);
      } else await expect(workshop.locator('.stamp-guests')).toHaveCount(0);
    }
    await btn(p, 'All adventures').click();
  }
});
