import { test, expect, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';
import { createLearner, deleteLearner, learners, sync } from '../api/src/store.js';
import { memoryRepo } from '../api/src/memory.js';
import { picture } from '../api/src/picture.js';
import { readdirSync, readFileSync } from 'node:fs';

// Every bank item, so a test can tap the right choice on purpose (LTF-38: points and the success look depend on it).
const ITEMS: { prompt: string; format: string; unit?: string; options?: string[]; objects?: { label: string }[]; answer?: unknown }[] = readdirSync('content/bank').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`content/bank/${f}`, 'utf8')).items);
const exactStart = (s: string) => new RegExp('^' + s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(,|$)');

test.beforeEach(quiet);

/** The correct target and distractors on a warm-up with choices, a scene, or rows in a functional text. */
async function choicesHere(page: Page) {
  const prompt = (await page.locator('.prompt > span').last().textContent()) ?? '';
  const it = ITEMS.find(i => i.prompt === prompt && (i.format === 'tap' || (i.format === 'scene' && typeof i.answer === 'number') || (i.format === 'highlight' && i.unit === 'row')));
  if (!it) throw new Error('Unknown warm-up question: ' + prompt);
  if (it.format === 'highlight') {
    const rows = await page.locator('.vrow[role="button"]').all();
    const accepted = Array.isArray(it.answer) ? it.answer : [it.answer];
    return { right: rows[accepted[0] as number], wrong: rows.filter((_, n) => !accepted.includes(n)) };
  }
  const group = page.getByRole('group', { name: /^(Answers|Scene)$/ });
  const labels = it.format === 'tap' ? it.options! : it.objects!.map((o) => o.label);
  const button = (l: string) => (it.format === 'tap' ? group.getByRole('button', { name: l, exact: true }) : group.getByRole('button', { name: exactStart(l) }));
  return { right: button(labels[it.answer as number]), wrong: labels.filter((_, k) => k !== it.answer).map(button) };
}

/** Taps the right answer on the first try, found by the question's prompt in the bank. */
async function answerRight(page: Page) {
  await (await choicesHere(page)).right.click();
}

async function seedFinished(page: Page, n: number, pieces: { piece: string; x: number; y: number }[] = []) {
  await page.evaluate(async ({ n, pieces }) => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    const t0 = Date.now() - 20 * 86_400_000;
    for (let k = 0; k < n; k++) {
      tx.objectStore('events').put({ id: `seed-s${k}`, ts: t0 + k * 86_400_000, type: 'session', session: `seed-${k}`, action: 'start', strand: 'functional', skill: 'F1' });
      tx.objectStore('events').put({ id: `seed-f${k}`, ts: t0 + k * 86_400_000 + 60_000, type: 'session', session: `seed-${k}`, action: 'finish' });
      if (pieces[k]) tx.objectStore('events').put({ id: `seed-w${k}`, ts: t0 + k * 86_400_000 + 61_000, type: 'world', ...pieces[k] });
    }
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  }, { n, pieces });
  await page.reload();
}

test('every fifth leg is a test flight with one support fewer, said on the plan first, and he can keep it (LTF-56, a trial)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { pictures: true });
  await seedFinished(page, 20); // the fifth block of five sessions
  await page.getByRole('button', { name: /Start reading/ }).click();
  const note = page.getByRole('note');
  await expect(note).toContainText('Test flight: no pictures with the answers for a few flights. Points stay the same.');
  await axe(page, 'test flight on the plan');
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.locator('main .ccard').first().click();
  await page.getByRole('button', { name: 'Got it, skip' }).click({ timeout: 3000 }).catch(() => {});
  await answer(page);
  // His answers are saved as given without pictures, so the grown-ups' comparison fills both ways.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<{ type: string; pictures?: boolean }[]>((res) => { const g = db.transaction('events').objectStore('events').getAll(); g.onsuccess = () => res(g.result); });
    db.close();
    return all.filter((e) => e.type === 'answer').map((e) => e.pictures);
  })).toContain(false);

  // The flight he left waits for him (LTF-64); the note is on the plan of a new one.
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: 'Start a new flight' }).click();
  await note.getByRole('button', { name: 'Keep my pictures' }).click();
  await expect(note).toHaveCount(0);
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await expect(page.getByText("Here is today's plan.")).toBeVisible();
  await expect(note).toHaveCount(0); // kept for the rest of this test flight
});

test('skipping the scouting trip switches no supports on, because nothing was measured (LTF-63)', async ({ page }) => {
  await onboard(page); // skips scouting
  const supports = await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const row = await new Promise<{ value: { pictures?: boolean; readAloud?: boolean } }>((res) => { const g = db.transaction('kv').objectStore('kv').get('settings'); g.onsuccess = () => res(g.result); });
    db.close();
    return { pictures: !!row.value.pictures, readAloud: !!row.value.readAloud };
  });
  expect(supports).toEqual({ pictures: false, readAloud: false });
});

test('first run, a session item, and stopping without penalty', async ({ page }) => {
  await onboard(page);
  await axe(page, 'home');

  // The journey map: where he is, the next stop, and postcards from places reached.
  await page.getByRole('button', { name: /My journey/ }).click();
  await expect(page.getByText('On the way to Gull Island')).toBeVisible();
  await axe(page, 'journey');
  await page.getByRole('button', { name: /Home Island/ }).last().click();
  await expect(page.getByRole('dialog').getByText('This is Home Island.', { exact: false })).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: /Back to island/ }).click();

  await page.getByRole('button', { name: /Start reading/ }).click();
  await expect(page.getByText("Here is today's plan.")).toBeVisible();
  await axe(page, 'plan');
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  await expect(page.getByText(/Warm up · 1 of/)).toBeVisible();
  await axe(page, 'item');

  // On a phone the bar shows icons only, but every button still has a name, and nothing scrolls sideways.
  const sideways = () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 812 });
    await expect.poll(sideways, { message: `sideways scroll at ${width}px` }).toBeLessThanOrEqual(1);
  }
  await axe(page, 'item on a phone');
  await page.setViewportSize({ width: 1280, height: 800 });

  // Help climbs the hint ladder; nothing marks the learner wrong.
  for (let i = 0; i < 3; i++) await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.getByText(/^Here is the answer/)).toBeVisible();
  // Once answered, Next stays fully on screen, even on the narrowest phone. (Story maps and the like need Check first.)
  const check = page.getByRole('button', { name: /^Check/ });
  if (await check.isVisible()) await check.click();
  await answer(page, { press: false });
  await expect(page.getByRole('button', { name: /^Next( →)?$/ })).toBeVisible();
  for (const width of [320, 375]) {
    await page.setViewportSize({ width, height: 640 });
    await expect.poll(sideways, { message: `sideways scroll with Next showing at ${width}px` }).toBeLessThanOrEqual(1);
    const box = await page.getByRole('button', { name: /^Next( →)?$/ }).boundingBox();
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // "I need a break" is honoured at once: no "Keep going" question, straight to the lounge (LTF-38).
  await page.getByRole('button', { name: 'I need a break' }).click();
  await expect(page.getByText('Good idea to take a break. Everything you did is saved.', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Back to my island' }).click();
  await expect(page.getByRole('button', { name: /Start reading/ })).toBeVisible();
});

test('each Today lights a lantern, seven to a set, and the grown-up card carries the MORE guide until it is closed (LTF-54, LTF-55)', async ({ page }) => {
  await onboard(page);
  const tell = async () => {
    await page.getByRole('button', { name: /Tell about today/ }).click();
    await page.getByRole('button', { name: 'My day' }).click();
    await page.locator('.tcard').first().click();
    await page.getByRole('button', { name: 'Next' }).click();
    const save = page.getByRole('button', { name: /Save and show/ });
    for (let i = 0; i < 8 && !(await save.isVisible()); i++) await page.locator('.tiles .tile').first().click();
    await save.click();
  };
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await expect(page.getByText('Each time you tell about today, a lantern lights.')).toBeVisible();
  await expect(page.getByRole('img', { name: '0 of 7 lanterns lit' })).toBeVisible();
  await page.getByRole('button', { name: /Back to island/ }).click();
  await tell();
  await expect(page.getByText('You lit lantern 1 of 7.')).toBeVisible();
  const guide = page.locator('details.more-guide');
  await expect(guide.getByText('Offer: ask one question, then wait five seconds.', { exact: false })).toBeVisible(); // open the first time
  await axe(page, 'Today card with lanterns and MORE');
  await guide.locator('summary').click(); // a grown-up closes it
  await expect(guide.getByText('Offer:', { exact: false })).toBeHidden();
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await page.evaluate(async () => { // five more Todays saved before: the next one fills the set
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    for (let k = 0; k < 5; k++) tx.objectStore('events').put({ id: `told-${k}`, ts: Date.now() - 86_400_000 * (k + 1), type: 'recount', stage: 1, parts: 1, topic: 'day' });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await tell();
  await expect(page.getByText('All seven lanterns are lit! A new set starts next time.')).toBeVisible();
  await expect(page.getByRole('img', { name: '7 of 7 lanterns lit' })).toBeVisible();
  await expect(page.locator('details.more-guide').getByText('Offer:', { exact: false })).toBeHidden(); // still closed
});

test('today recount and the grown-ups area', async ({ page }) => {
  await onboard(page);
  // Telling about his day: tiles only, then a card of specific questions for the grown-up.
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'My day' }).click();
  await page.locator('.tcard').first().click();
  await page.getByRole('button', { name: 'Next' }).click();
  await axe(page, 'today');
  const save = page.getByRole('button', { name: /Save and show/ });
  for (let i = 0; i < 8 && !(await save.isVisible()); i++) await page.locator('.tiles .tile').first().click();
  await save.click();
  await expect(page.getByText('For the grown-up: ask about these')).toBeVisible();
  await page.getByRole('button', { name: /Back to my island/ }).click();

  // Telling about a show: what it was mostly about, the problem, important things, the ending (school's routine).
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'A show or video' }).click();
  await page.getByRole('button', { name: 'a movie' }).click();
  await page.getByRole('button', { name: 'an adventure' }).click();
  await page.locator('.tiles .tile').first().click();
  await page.getByRole('button', { name: 'someone made a plan' }).click();
  await page.getByRole('button', { name: 'someone helped' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await axe(page, 'show recount');
  await page.getByRole('button', { name: 'they fixed it' }).click();
  await expect(page.getByText('It was mostly about an adventure.')).toBeVisible();
  await expect(page.getByText('Important things that happened: someone made a plan and someone helped.')).toBeVisible();
  await save.click();
  await expect(page.getByText('Tell me three important things that happened.')).toBeVisible();
  await page.getByRole('button', { name: /Back to my island/ }).click();

  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByRole('heading', { name: 'Grown-ups' })).toBeVisible();
  await axe(page, 'overview');
  await page.getByRole('button', { name: 'Skills' }).click();
  await axe(page, 'skills');
});

/** A signed-in family member, and the real API logic over an in-memory store in place of Cosmos DB. */
/** LTF-51: stands in for Claude: a small picture, or a decline for a request that is not right for a child. */
const PICTURE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#bde3f7"/><circle cx="200" cy="150" r="70" fill="#58b38a"/></svg>';
const fakeDraw = async (ask: string) => (ask.includes('scary') ? { refused: true } : { text: PICTURE });
async function familyDevice(page: Page, repo: ReturnType<typeof memoryRepo>) {
  await page.addInitScript(() => { window.speechSynthesis.speak = () => {}; });
  await page.route('**/.auth/me', (r) => r.fulfill({ json: { clientPrincipal: { userDetails: 'grown-up@example.com', userRoles: ['anonymous', 'authenticated', 'family'] } } }));
  await page.route('**/api/**', async (r) => {
    const path = new URL(r.request().url()).pathname, method = r.request().method(), body = r.request().postDataJSON();
    try {
      const out = path === '/api/sync' ? await sync(repo, body)
        : path === '/api/picture' ? await picture(repo, body, fakeDraw) // LTF-51: the real checks, with the drawing faked
        : path === '/api/learners' ? (method === 'GET' ? await learners(repo) : await createLearner(repo, body))
        : await deleteLearner(repo, path.split('/').pop());
      await r.fulfill({ json: out });
    } catch (e) { await r.fulfill({ status: (e as { status?: number }).status ?? 500, json: { error: String(e) } }); }
  });
}

test('a device that already has a learner saves it by itself when the cloud copy is empty', async ({ page }) => {
  await onboard(page); // set up before the cloud copy existed: no sign-in on the dev server
  const repo = memoryRepo();
  await familyDevice(page, repo); // then a family member signs in
  await page.reload();
  await expect.poll(async () => (await learners(repo)).map((l) => l.name), { timeout: 15_000 }).toEqual(['Tester']);
  const [saved] = await learners(repo);
  await expect.poll(async () => (await sync(repo, { learner: saved.id, since: 0 })).events.some((e: { type: string }) => e.type === 'placement'), { timeout: 15_000 }).toBe(true);
  await expect(page.getByRole('button', { name: /Start reading/ })).toBeVisible(); // he never sees any of this
});

test('a family save stays with the open lesson when another tab switches learners', async ({ page }) => {
  await onboard(page);
  const repo = memoryRepo();
  await familyDevice(page, repo);
  await page.route('**/api/learners', async route => {
    if (route.request().method() === 'POST') {
      // The shared default changes while this tab still has wayfinder open.
      await page.evaluate(() => {
        localStorage.setItem('ltf.dbs', JSON.stringify({ other: 'ltf-other' }));
        localStorage.setItem('ltf.db', 'ltf-other');
      });
    }
    await route.fallback();
  });
  await page.reload();
  await expect.poll(async () => (await learners(repo)).length).toBe(1);
  const [saved] = await learners(repo);
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ltf.dbs') ?? '{}')))
    .toEqual({ other: 'ltf-other', [saved.id]: 'wayfinder' });
  await expect.poll(async () => (await sync(repo, { learner: saved.id, since: 0 })).settings?.onboarded).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('ltf.db'))).toBe('ltf-other');
});

test('he spends flight points on a picture he asks for, and the grown-ups see what he asked (LTF-51)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await page.getByRole('button', { name: /Draw a picture/ }).click();
  await expect(page.getByRole('dialog')).toContainText("Pictures need your family's copy");
  await page.getByRole('button', { name: 'Done' }).click();
  const repo = memoryRepo();
  await familyDevice(page, repo);
  await page.reload();
  await expect.poll(async () => (await learners(repo)).length, { timeout: 15_000 }).toBe(1);
  await page.evaluate(async () => { // 13 answers right on the first tap: 52 points
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    for (let k = 0; k < 13; k++) tx.objectStore('events').put({ id: `pts-${k}`, ts: Date.now() - 60_000 + k, type: 'answer', session: 'pts', item: `i${k}`, skill: 'F1', phase: 'yourturn', correct: true, hint: 0, tries: 1, ms: 9000, format: 'tap', points: 4 });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await page.getByRole('button', { name: /Draw a picture · 52 points/ }).click();
  const dlg = page.getByRole('dialog');
  await dlg.getByLabel('What should I draw?').fill('something scary');
  await dlg.getByRole('button', { name: /Draw it/ }).click();
  await expect(dlg.getByRole('status')).toContainText("Let's draw something else.");
  await expect(dlg).toContainText('You have 52 to spend'); // a declined picture costs nothing
  await dlg.getByLabel('What should I draw?').fill('a dragon reading a book');
  await dlg.getByRole('button', { name: /Draw it/ }).click();
  await expect(dlg.getByRole('img', { name: 'Your picture: a dragon reading a book' })).toBeVisible();
  await expect(dlg).toContainText('You have 2 to spend');
  await expect(dlg.getByRole('region', { name: 'My pictures' }).getByRole('img', { name: 'a dragon reading a book' })).toBeVisible();
  await axe(page, 'a picture');
  await dlg.getByRole('button', { name: 'Draw another' }).click();
  await expect(dlg).toContainText('Earn 48 more points to draw a picture.');
  await page.getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Activity' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Pictures he asked for' }) });
  await expect(card).toContainText('a dragon reading a book');
  await expect(card).toContainText('Only what he types is sent to Anthropic');
});

test('"Save my progress" says where his progress is saved: on this device, and in the family copy when linked', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Save my progress' }).click();
  await expect(page.getByRole('status').filter({ hasText: /^Saved at .+ on this device\.$/ })).toBeVisible();
  await axe(page, 'saved on this device');
  const repo = memoryRepo();
  await familyDevice(page, repo);
  await page.reload();
  await expect.poll(async () => (await learners(repo)).length, { timeout: 15_000 }).toBe(1);
  await page.getByRole('button', { name: 'Save my progress' }).click();
  await expect(page.getByRole('status').filter({ hasText: /on this device and in your family's copy\.$/ })).toBeVisible();
  // His request: a save menu in the top bar while he reads, tells about today or does math.
  for (const start of [/Start reading/, /Tell about today/]) {
    await page.getByRole('button', { name: start }).click();
    await page.getByRole('button', { name: 'Save', exact: true }).click();
    const menu = page.getByRole('dialog', { name: 'Save' });
    await expect(menu).toContainText('Every answer is saved the moment you give it.');
    await menu.getByRole('button', { name: 'Save my progress' }).click();
    await expect(menu.getByRole('status')).toHaveText(/^Saved at .+ on this device and in your family's copy\.$/);
    await axe(page, 'save menu');
    await page.keyboard.press('Escape');
    await expect(menu).toHaveCount(0);
    await page.reload();
  }
});

test('the family cloud copy: a second device carries on as the same learner', async ({ browser }) => {
  const repo = memoryRepo();
  const first = await (await browser.newContext()).newPage();
  await familyDevice(first, repo);
  await onboard(first); // nobody saved yet, so setup starts straight away and saves the new learner
  const [saved] = await learners(repo);
  expect(saved.name).toBe('Tester');
  await expect.poll(async () => (await sync(repo, { learner: saved.id, since: 0 })).settings?.onboarded, { timeout: 15_000 }).toBe(true);
  await expect.poll(async () => (await sync(repo, { learner: saved.id, since: 0 })).events.some((e: { type: string }) => e.type === 'placement'), { timeout: 15_000 }).toBe(true);

  const second = await (await browser.newContext()).newPage();
  await familyDevice(second, repo);
  await second.goto('/');
  await expect(second.getByRole('heading', { name: 'Who is learning on this device?' })).toBeVisible();
  await axe(second, 'who is learning');
  await second.getByRole('button', { name: 'Tester' }).click();
  await expect(second.getByRole('button', { name: /Start reading/ })).toBeVisible(); // straight home: no setup, no scouting again

  await second.getByRole('button', { name: 'Grown-ups' }).click();
  await second.getByRole('button', { name: 'Data and report' }).click();
  await expect(second.getByText("Tester's progress is saved on this device and in your family's cloud copy.", { exact: false })).toBeVisible();
  await expect(second.getByRole('link', { name: 'The research behind Learning to Fly' })).toHaveAttribute('href', 'https://dweissenborn.github.io/learning_to_fly/');
  await axe(second, 'cloud card');
});

/** Answers the question on screen by trying each answer, or each line of the text, until one is right. */
async function answer(page: Page, o: { press?: boolean } = {}) {
  const next = page.getByRole('button', { name: /^Next( →)?$/ });
  for (const opts of [page.getByRole('group', { name: /^(Answers|Scene)$/ }).getByRole('button'), page.locator('main [role=button]:is(.sentence, .vrow, .word)')])
    for (let k = 0; k < (await opts.count()) && !(await next.isVisible()); k++) if (await opts.nth(k).isEnabled()) await opts.nth(k).click();
  // Sort, order and story-map questions: Help until the answer is filled in, then Check.
  const help = page.getByRole('button', { name: 'Help' });
  for (let k = 0; k < 3 && !(await next.isVisible()) && (await help.count()) && (await help.isEnabled()); k++) await help.click();
  const check = page.getByRole('button', { name: 'Check', exact: true });
  if (!(await next.isVisible()) && (await check.isVisible())) await check.click();
  if (o.press !== false) await next.click();
}

test('flight gear: points in a session, a celebration, the kit, and the activity the grown-ups see', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-10-14T16:00:00') }); // the same warm-ups every run
  await onboard(page);
  // Two points already, from one scouting answer given before LTF-38 (they earned two each).
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    const base = { type: 'answer', session: 'placement', skill: 'N1', phase: 'placement', hint: 0, tries: 1, ms: 1000, format: 'tap' };
    tx.objectStore('events').put({ ...base, id: 'seed-1', ts: Date.now() - 9000, item: 'pl-r1', correct: true });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /Flight kit · 0 of 12/ })).toBeVisible();

  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  await expect(page.getByRole('progressbar', { name: 'Flight kit: 2 more points to the flight cap' })).toBeVisible();
  await answerRight(page); // right on the first tap: four points, so the cap arrives
  await expect(page.locator('.feedback.good')).toBeVisible(); // and it looks like a success
  await page.getByRole('button', { name: /^Next( →)?$/ }).click();
  await expect(page.getByRole('dialog', { name: 'New flight gear: Flight cap' })).toBeVisible();
  await axe(page, 'gear celebration');
  await page.getByRole('button', { name: /Keep going/ }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await page.getByRole('button', { name: 'I need a break' }).click();
  await page.getByRole('button', { name: 'Back to my island' }).click();
  await page.getByRole('button', { name: /Flight kit · 1 of 12/ }).click();
  await expect(page.getByText('Right the first time: four points.', { exact: false })).toBeVisible();
  await axe(page, 'flight kit');
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();

  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Activity' }).click();
  await expect(page.getByRole('heading', { name: 'What his sessions tell us' })).toBeVisible();
  await expect(page.getByText(/Stopped at the (warm-up|demo)/)).toBeVisible();
  // Fresh content: the question he answered is no longer new, and nothing he answered was a repeat.
  const fresh = page.locator('section', { has: page.getByRole('heading', { name: 'Fresh content' }) }).getByRole('row', { name: /^F1 Signs and symbols/ });
  await expect(fresh).toContainText(/\d+ of \d+/);
  await expect(page.getByRole('heading', { name: 'Fresh content' })).toBeVisible();
  await expect(fresh.getByRole('cell').nth(5)).toHaveText('0 of 1');
  await axe(page, 'activity');
});

test('a gentle nudge when he goes quiet, and no bonus for pushing past his usual stopping point (LTF-38)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.clock.install({ time: new Date('2026-10-14T16:00:00') }); // a fixed time, so the same warm-ups come up every run
  await onboard(page);
  // Two earlier sessions that both ended in the warm-up.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    const put = (e: object) => tx.objectStore('events').put(e);
    for (const [k, t] of [[1, Date.now() - 7_200_000], [2, Date.now() - 3_600_000]] as const) {
      put({ id: `s${k}a`, ts: t, type: 'session', session: `old${k}`, action: 'start', strand: 'functional', skill: 'F1' });
      put({ id: `s${k}b`, ts: t + 1, type: 'activity', session: `old${k}`, kind: 'step', step: 'warmup' });
      put({ id: `s${k}c`, ts: t + 60_000, type: 'session', session: `old${k}`, action: 'stop' });
    }
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  await expect(page.getByText(/Warm up · 1 of/)).toBeVisible();

  await page.clock.fastForward(46_000);
  await expect(page.getByText('Still with me?', { exact: false })).toBeVisible();
  await axe(page, 'idle nudge');

  for (let i = 0; i < 4 && (await page.getByText(/Warm up · \d of/).isVisible()); i++) await answer(page);
  await expect(page.getByText(/Warm up · \d of/)).toHaveCount(0);
  await expect(page.getByText(/You kept going past/)).toHaveCount(0);
});

test('the clue shows at once on the first guided question of a new skill, then waits as usual (LTF-01)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.clock.install({ time: new Date('2026-10-14T16:00:00') });
  await onboard(page);
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  for (let i = 0; i < 4 && (await page.getByText(/Warm up · \d of/).isVisible()); i++) await answer(page);
  await page.getByRole('button', { name: /Keep going/ }).click({ timeout: 2000 }).catch(() => {}); // the first flight gear, if it arrived
  await page.getByRole('button', { name: 'Got it, skip' }).click();
  await expect(page.getByText(/Together · 1 of/)).toBeVisible();
  await expect(page.locator('.feedback.hint')).toBeVisible(); // no wait on a new skill's first guided item
  await answer(page);
  await expect(page.getByText(/Together · 2 of/)).toBeVisible();
  await expect(page.locator('.feedback.hint')).toHaveCount(0);
  await page.clock.fastForward(8_100);
  await expect(page.locator('.feedback.hint')).toBeVisible(); // the usual wait from the second item on
});

test('telling about something hard asks what happened after, and the grown-up gets it (LTF-05)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'My day' }).click();
  await page.locator('.tcard').first().click();
  await page.getByRole('button', { name: 'Next' }).click();
  for (let i = 0; i < 2; i++) await page.locator('.tiles .tile').first().click(); // who, what
  await expect(page.locator('.bubble', { hasText: 'What happened after that?' })).toBeVisible(); // asked at the first stage too (LTF-58)
  for (let i = 0; i < 2; i++) await page.locator('.tiles .tile').first().click(); // what happened after, how he felt
  await page.getByRole('button', { name: 'I got stuck' }).click();
  await expect(page.locator('.bubble', { hasText: 'What happened after that?' })).toBeVisible();
  await axe(page, 'what happened after');
  await page.getByRole('button', { name: 'I asked for help' }).click();
  await expect(page.getByText('After that, I asked for help.')).toBeVisible();
  await page.getByRole('button', { name: /Save and show/ }).click();
  await expect(page.getByText('You said: I got stuck. After that, I asked for help. How did that go?')).toBeVisible();
  // LTF-08: the grown-ups see how his telling is growing.
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Today recounts' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'How his telling is growing' }) });
  await expect(card.getByRole('row').nth(1)).toContainText('Yes');
  await expect(card).toContainText('1 per recount, over 1'); // "good", from the fixed list of feeling words (LTF-58)
  await axe(page, 'telling card');
});

test('"What do you think?" asks once per new thing, on any device (LTF-18)', async ({ browser }) => {
  const repo = memoryRepo();
  const first = await (await browser.newContext()).newPage();
  await familyDevice(first, repo);
  await onboard(first);
  // He tells about a show, so he has met that new thing.
  await first.getByRole('button', { name: /Tell about today/ }).click();
  await first.getByRole('button', { name: 'A show or video' }).click();
  await first.getByRole('button', { name: 'a movie' }).click();
  await first.getByRole('button', { name: 'an adventure' }).click();
  await first.locator('.tiles .tile').first().click();
  await first.getByRole('button', { name: 'someone helped' }).click();
  await first.getByRole('button', { name: 'Next' }).click();
  await first.getByRole('button', { name: 'they fixed it' }).click();
  await first.getByRole('button', { name: /Save and show/ }).click();
  await first.getByRole('button', { name: /Back to my island/ }).click();

  const card = first.getByRole('region', { name: 'What do you think?' });
  await expect(card).toContainText('Telling about a show');
  await axe(first, 'what do you think');
  await card.getByRole('button', { name: /I like it/ }).click();
  await card.getByRole('button', { name: /Just right/ }).click();
  await expect(card).toContainText('Thank you');
  // Saved (here and in the family copy) before the reload, so a slow machine cannot reload ahead of the save.
  const [saved] = await learners(repo);
  await expect.poll(async () => (await sync(repo, { learner: saved.id, since: 0 })).events.some((e: { kind?: string }) => e.kind === 'opinion'), { timeout: 15_000 }).toBe(true);
  await first.reload();
  await expect(first.getByRole('button', { name: /Start reading/ })).toBeVisible();
  await expect(first.getByRole('region', { name: 'What do you think?' })).toHaveCount(0); // asked once

  // Another device for the same learner is not asked again.
  const second = await (await browser.newContext()).newPage();
  await familyDevice(second, repo);
  await second.goto('/');
  await second.getByRole('button', { name: 'Tester' }).click();
  // The grown-ups see his vote next to the feature, which also shows this device has his events.
  await second.getByRole('button', { name: 'Grown-ups' }).click();
  const votes = second.locator('section', { has: second.getByRole('heading', { name: 'What he thinks of new things' }) });
  await expect(votes).toContainText('Telling about a show');
  await expect(votes).toContainText('I like it · Just right'); // his only vote
  await axe(second, 'votes');
  await second.getByRole('button', { name: 'Back to the island' }).click();
  await expect(second.getByRole('button', { name: /Start reading/ })).toBeVisible();
  await expect(second.getByRole('region', { name: 'What do you think?' })).toHaveCount(0);
});

test('a photo cue for Today: off until a grown-up turns it on, a thing or place not people, kept on this device for 7 days only (LTF-57)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'My day' }).click();
  await expect(page.getByLabel(/A photo of a thing or place from today/)).toHaveCount(0); // off by default
  await page.getByRole('button', { name: /Back to island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Today recounts' }).click();
  await page.getByText(/^Photo cue: a grown-up can take a photo/).click();
  await expect(page.getByRole('switch', { name: /Photo cue/ })).toBeChecked();
  await page.getByRole('button', { name: 'Back to the island' }).click();
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await expect(page.getByRole('group', { name: 'Parts of your day' })).toBeVisible();
  await page.locator('.tcard').first().click();
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
  await page.getByLabel(/A photo of a thing or place from today/).setInputFiles({ name: 'today.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByRole('img', { name: 'Your photo from today' })).toBeVisible();
  await expect(page.getByText('A thing or a place from today, not people.', { exact: false })).toBeVisible();
  await axe(page, 'photo cue');
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('img', { name: 'Your photo from today' })).toBeVisible(); // the cue stays while he tells
  const save = page.getByRole('button', { name: /Save and show/ });
  for (let i = 0; i < 8 && !(await save.isVisible()); i++) await page.locator('.tiles .tile').first().click();
  await save.click();
  const stored = () => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const get = <T,>(store: string) => new Promise<T[]>((res) => { const g = db.transaction(store).objectStore(store).getAll(); g.onsuccess = () => res(g.result); });
    const [photos, events, outbox] = await Promise.all([get<{ ts: number }>('photos'), get<{ type: string; photo?: boolean }>('events'), get<{ key: string }>('outbox')]);
    db.close();
    return { photos: photos.length, recountPhoto: events.find((e) => e.type === 'recount')?.photo, outbox: outbox.map((o) => o.key.split(':')[0]) };
  });
  await expect.poll(stored).toMatchObject({ photos: 1, recountPhoto: true }); // only the fact that a photo was there is logged
  expect((await stored()).outbox).not.toContain('photo'); // never queued for the cloud copy
  // A photo older than 7 days is deleted the next time the app opens.
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('photos', 'readwrite');
    const st = tx.objectStore('photos');
    const all = await new Promise<{ id: string; ts: number }[]>((res) => { const g = st.getAll(); g.onsuccess = () => res(g.result); });
    for (const p of all) st.put({ ...p, ts: Date.now() - 8 * 86_400_000 });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await expect(page.getByRole('button', { name: /Start reading/ })).toBeVisible();
  await expect.poll(async () => (await stored()).photos).toBe(0);
});

test('his day as a four-panel strip: a skipped panel shows quietly, and tapping a panel changes it (LTF-06)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'My day' }).click();
  await page.locator('.tcard').first().click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Skip this one' }).click(); // who
  await page.locator('.tiles .tile').first().click(); // what
  await page.getByRole('button', { name: 'Skip this one' }).click(); // what happened after
  await page.getByRole('button', { name: 'calm' }).click();
  await page.getByRole('button', { name: 'I got stuck' }).click();
  await page.getByRole('button', { name: 'I asked for help' }).click();

  const strip = page.getByRole('list', { name: /in four parts/ });
  await expect(strip.getByRole('listitem')).toHaveCount(4);
  await expect(strip.getByRole('listitem').nth(0)).toContainText('skipped');
  await expect(strip.getByRole('listitem').nth(2)).toContainText('After that, I asked for help.');
  await axe(page, 'four-panel strip');

  await strip.getByRole('button', { name: /How I felt/ }).click();
  await expect(page.locator('.bubble', { hasText: 'How did you feel?' })).toBeVisible();
  await page.getByRole('button', { name: 'proud' }).click();
  await expect(strip.getByRole('listitem').nth(3)).toContainText('I felt proud.'); // straight back to the strip
  await page.getByRole('button', { name: /Save and show/ }).click();
  await expect(page.getByText('I felt proud.')).toBeVisible();
  await expect(page.getByText('I felt calm.')).toHaveCount(0);
});

test('from stage 3 the tiles wait behind "Show me ideas", and the grown-ups see answers given without them (LTF-07)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Today recounts' }).click();
  await page.getByRole('button', { name: /^Three parts/ }).click();
  await page.getByRole('button', { name: 'Back to the island' }).click();

  await page.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: 'My day' }).click();
  await page.locator('.tcard').first().click();
  await page.getByRole('button', { name: 'Next' }).click();
  // Who: a sentence starter, his own words, and no tiles until he asks.
  await expect(page.locator('.tiles .tile')).toHaveCount(0);
  await axe(page, 'sentence starter');
  await page.getByLabel('I was with').fill('my cousin');
  await page.getByRole('button', { name: 'Next' }).click();
  // What: he asks for ideas this time.
  await page.getByRole('button', { name: 'Show me ideas' }).click();
  await page.locator('.tiles .tile').first().click();
  await page.getByRole('button', { name: 'Skip this one' }).click(); // what happened after
  await page.getByLabel('I felt').fill('happy');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Skip this one' }).click(); // why
  await page.getByRole('button', { name: 'Show me ideas' }).click();
  await page.getByRole('button', { name: 'nothing was hard' }).click();

  const strip = page.getByRole('list', { name: /in four parts/ });
  await expect(strip.getByRole('listitem').nth(0)).toContainText('I was with my cousin.');
  await expect(strip.getByRole('listitem').nth(3)).toContainText('I felt happy.');
  await page.getByRole('button', { name: /Save and show/ }).click();
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Today recounts' }).click();
  await expect(page.getByText('2 of 4 questions this week')).toBeVisible();
  await axe(page, 'ideas card');
});

test('a printable paper story map for the grown-up (LTF-15)', async ({ page }) => {
  await page.goto('/story-map.html');
  await expect(page.getByRole('heading', { name: 'Story map' })).toBeVisible();
  await expect(page.getByText('What was it mostly about?')).toBeVisible();
  await axe(page, 'paper story map');
});

/** Plays a session to the island-piece pick: each question gets the full hint, then the answer (or Check), then Next. Demos
 * are skipped. Gear celebrations need the caller's locator handler. */
async function playToFinish(page: Page, until = page.getByRole('heading', { name: 'Pick one new thing for your island' })) {
  for (let i = 0; i < 30 && !(await until.isVisible()); i++) {
    const skip = page.getByRole('button', { name: 'Got it, skip' });
    if (await skip.isVisible()) { await skip.click(); continue; }
    const help = page.getByRole('button', { name: 'Help' });
    for (let h = 0; h < 3; h++) if (await help.isVisible() && await help.isEnabled()) await help.click();
    const check = page.getByRole('button', { name: /^Check/ });
    if (await check.isVisible() && await check.isEnabled()) await check.click();
    const next = page.getByRole('button', { name: /^Next( →)?$/ });
    for (const opts of [page.getByRole('group', { name: /^(Answers|Scene)$/ }).getByRole('button'), page.locator('main [role=button]:is(.sentence, .vrow, .word)')])
      for (let k = 0; k < (await opts.count()) && !(await next.isVisible()); k++) if (await opts.nth(k).isEnabled()) await opts.nth(k).click();
    if (await next.isVisible()) await next.click();
  }
}

test('the first view shows existing pieces and a pilot can revisit each in order', async ({ page, hasTouch }) => {
  await onboard(page);
  await setSettings(page, { kitSeen: 1 });
  await seedFinished(page, 3, [
    { piece: 'fountain', x: 4, y: 5 }, { piece: 'train', x: 5, y: 6 }, { piece: 'garden', x: 6, y: 6 },
  ]);
  const visit = (name: string) => page.getByRole('button', { name, exact: true });
  const act = (name: string) => hasTouch ? visit(name).tap() : visit(name).click();
  const map = page.getByRole('group', { name: 'Home Island places' });
  await expect(visit('Explore')).toHaveAttribute('aria-pressed', 'true');
  await expect(map.getByRole('button')).toHaveCount(3);
  await act('My builds');
  await act('Fly my route');
  await expect(visit('Next stop')).toBeFocused();
  for (const [i, piece] of ['fountain', 'train', 'garden'].entries()) {
    const active = map.getByRole('button', { pressed: true });
    await expect(active).toHaveAttribute('data-kind', piece);
    await expect(active).toBeInViewport();
    await expect(page.locator('.place-note')).toContainText('Stop ' + (i + 1) + ' of 3');
    if (i === 1) await axe(page, 'build route');
    await act(i < 2 ? 'Next stop' : 'First stop');
  }
  await act('Close place');
  await expect(map.locator('[data-kind="fountain"]')).toBeFocused();
  await act('Explore');
  await expect(map.getByRole('button')).toHaveCount(3);
  await expect(page.locator('.place-note')).toHaveCount(0);
});

test('Other spots celebrates the new piece and keeps it once after reload', async ({ page }) => {
  test.setTimeout(120_000);
  await onboard(page);
  await seedFinished(page, 2, [{ piece: 'fountain', x: 4, y: 5 }, { piece: 'train', x: 5, y: 6 }]);
  const built = page.locator('.build[data-earned="true"]');
  await expect(built).toHaveCount(2);
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), d => d.getByRole('button', { name: /Keep going/ }).click());
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  await playToFinish(page);
  const offer = page.locator('.piece').first();
  const name = await offer.innerText();
  await offer.click();
  const spot = page.getByRole('button', { name: /^Put it here:/ }).first();
  const first = await spot.getAttribute('aria-label');
  await page.getByRole('button', { name: /Other spots/ }).click();
  await expect(spot).not.toHaveAttribute('aria-label', first!);
  await expect(spot).toBeFocused();
  await expect(spot).toBeInViewport();
  const position = await spot.evaluate(e => [e.style.left, e.style.top]);
  await spot.press('Enter');

  const fresh = page.locator('.build[data-fresh="true"]');
  await expect(fresh).toHaveAttribute('aria-pressed', 'true');
  expect(await fresh.evaluate(e => [e.style.left, e.style.top])).toEqual(position);
  await expect(page.locator('.place-note b')).toHaveText(name);
  const id = await fresh.getAttribute('data-id');
  const replay = page.getByRole('button', { name: 'Again', exact: true });
  await expect(replay).toBeFocused();
  await expect(replay).toBeInViewport();
  await replay.click();
  await expect(page.locator('.place-note b')).toHaveText(name);
    await page.getByRole('button', { name: /^Bonus game/ }).click();
    await expect(page.locator('.pixel-case canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Back to my reward' }).click();
    await expect(fresh).toHaveAttribute('data-id', id!);
    await expect(page.locator('.piece')).toHaveCount(0);
    await expect(built).toHaveCount(3);
    await page.getByRole('button', { name: 'Back to my island' }).click();
    await page.goBack();
    await page.goBack();
    await expect(page.locator('.pixel-case canvas')).toBeVisible();
    await page.getByRole('button', { name: 'Back to Home Island' }).click();
    await expect(built).toHaveCount(3);
  await page.reload();
  await expect(built).toHaveCount(3);
  await expect(page.locator(`.build[data-id="${id}"]`)).toHaveAccessibleName(new RegExp(`^Visit your ${name} ·`));
});

test('a whole story session to the finish, with the paper story map for the grown-up (LTF-15)', async ({ page }) => {
  test.setTimeout(120_000);
  await onboard(page);
  await setSettings(page, { pictures: true });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  // Gear celebrations, which can open after any answer, are closed before the next action.
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {}); // it may close by itself
  });
  await playToFinish(page);
  await expect(page.locator('.bubble', { hasText: 'Here is what you did today.' })).toContainText('Helpers you used today: pictures.'); // LTF-56: what he used, never a mark against it
  await page.locator('.piece').first().click();
  await page.getByRole('button', { name: 'Choose a spot for me' }).click();
  await expect(page.getByText('All done for today.')).toBeVisible();
  await expect(page.getByRole('link', { name: /Print a paper story map/ })).toHaveAttribute('href', '/story-map.html');
  await expect(page.locator('details.more-guide').getByText('Respond:', { exact: false })).toBeVisible(); // LTF-55: on the session's card too
  await axe(page, 'finish');
  // LTF-60: "Fly again tomorrow?", his own answer, kept beside reading in the grown-ups' weekly table.
  const again = page.getByRole('region', { name: 'Again tomorrow?' });
  await again.getByRole('button', { name: 'Yes' }).click();
  await expect(again).toContainText('Thanks for telling me.');
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Activity' }).click();
  const week = page.locator('section', { has: page.getByRole('heading', { name: 'Reading and engagement, week by week' }) });
  await expect(week.getByRole('row').nth(1)).toContainText('1 of 1 yes');
});

test('Tell it back, a pilot: after a story session, one story from memory, with its picture on every other session, and he can skip (LTF-61)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { retell: true });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  const tell = page.locator('.bubble', { hasText: 'Tell it back:' });
  await playToFinish(page, tell);
  await expect(tell).toBeVisible();
  await expect(page.locator('.prose')).toHaveCount(0); // from memory: the text is not on screen
  await expect(page.getByRole('img', { name: /^A picture of the story:/ })).toBeVisible(); // no session finished before: the scene shows
  await axe(page, 'tell it back');
  await page.getByRole('button', { name: 'Skip this' }).click();
  await expect(page.getByRole('heading', { name: 'Pick one new thing for your island' })).toBeVisible();
  // A skip saves nothing; the grown-ups' switch is in Settings.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<{ type: string; kind?: string }[]>((res) => { const g = db.transaction('events').objectStore('events').getAll(); g.onsuccess = () => res(g.result); });
    db.close();
    return all.filter((e) => e.type === 'activity' && e.kind === 'retell').length;
  })).toBe(0);
});

test('the second hint on a feelings question is a three-box card, and "So" stays his to work out (LTF-02)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Content library' }).click();
  await page.getByLabel('Skill').selectOption('N5');
  await page.locator('summary', { hasText: 'The Last Stamp' }).click();
  const entry = page.locator('.lib-item', { hasText: 'n5-i174' }).last();
  await entry.getByRole('button', { name: 'Try it' }).click();
  const dialog = page.getByRole('dialog', { name: 'Try an item' });
  const card = dialog.getByRole('region', { name: 'Thinking it through' });
  await dialog.getByRole('button', { name: /Show a hint/ }).click();
  await expect(card).toHaveCount(0); // the first hint only lights up the text
  await dialog.getByRole('button', { name: /Show a hint/ }).click();
  await expect(card).toContainText('He put it back in his bag slowly.');
  await expect(card).toContainText('People move slowly and go quiet when a hope does not happen.');
  await expect(card).toContainText('What does that tell you?');
  await expect(card).not.toContainText('So Sam felt disappointed.');
  await axe(page, 'reasoning card');
  await dialog.getByRole('button', { name: /Show a hint/ }).click();
  await expect(card).toContainText('So Sam felt disappointed.'); // with the answer
});

test('scouting has a "Who did it?" stop, and Starting point can run it on its own (LTF-13)', async ({ page }) => {
  // Scouting answers earn flight points too, so a gear celebration can open on the island.
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.goto('/');
  await page.getByLabel("The learner's nickname").fill('Tester');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: /Rook/ }).click();
  await page.getByRole('button', { name: /it is/ }).click();
  await page.getByRole('button', { name: 'Space', exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByRole('switch', { name: 'Show pictures with answers' })).not.toBeChecked(); // a new learner starts without (LTF-63)
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: /Start scouting/ }).click();
  // Words, the reading story and the listening story: any answer will do here.
  const grammar = page.getByRole('heading', { name: 'Who did it?' });
  const checkedWords = new Set<string>();
  for (let i = 0; i < 40 && !(await grammar.isVisible()); i++) {
    if (await page.locator('.scout-word').isVisible()) {
      checkedWords.add(await page.locator('.scout-word').innerText());
      const fits = await page.locator('.scout-word span, .scout-pictures button, .scout-pictures button span').evaluateAll((nodes, width) =>
        nodes.every(el => { const box = el.getBoundingClientRect(); return box.left >= 0 && box.right <= width + 1; }), page.viewportSize()!.width);
      expect(fits).toBe(true);
    }
    const opt = page.locator('main .tcard, main .opt').first();
    if (await opt.isVisible()) await opt.click();
    const next = page.getByRole('button', { name: /^Next( →)?$/ });
    if (await next.isVisible()) await next.click();
  }
  expect(checkedWords.size).toBe(JSON.parse(readFileSync('content/placement.json', 'utf8')).words.length);
  await expect(grammar).toBeVisible();
  await axe(page, 'who did it');
  const firstRun = await page.locator('main .card.center').innerText();
  for (let i = 0; i < 6; i++) await page.locator('main .tcard').first().click(); // six one-sentence items
  await expect(page.getByRole('heading', { name: 'Halfway there.' })).toBeVisible();
  await page.getByRole('button', { name: 'Finish later' }).click();
  await page.getByRole('button', { name: /Go to my island/ }).click();

  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByText('Sentence grammar')).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByRole('button', { name: 'Run the "Who did it?" stop' }).click();
  await expect(grammar).toBeVisible();
  expect(await page.locator('main .card.center').innerText()).not.toBe(firstRun); // a second run uses sentences he has not seen
  for (let i = 0; i < 6; i++) await page.locator('main .tcard').nth(1).click();
  await page.getByRole('button', { name: /Go to my island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByText('Sentence grammar')).toBeVisible();
});

test('"Does it fit?": a guess from his guide, then the sentence that shows it, each scored on its own (LTF-59)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByRole('heading', { name: '"Does it fit?": judging a guess, then showing why' })).toBeVisible();
  await page.getByRole('button', { name: 'Content library' }).click();
  await page.getByLabel('Skill').selectOption('N5');
  await page.locator('summary', { hasText: 'The Fish Soup' }).click();
  await page.locator('.lib-item', { hasText: 'n5-i213' }).last().getByRole('button', { name: 'Try it' }).click();
  const dialog = page.getByRole('dialog', { name: 'Try an item' });
  await expect(dialog).toContainText('Your guide thinks: "Ana liked the fish soup." Does that fit the story?');
  await dialog.getByRole('button', { name: 'It fits', exact: true }).click();
  await expect(dialog).toContainText('Ana ate the whole bowl');
  await axe(page, 'does it fit');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.locator('.lib-item', { hasText: 'n5-i214' }).last().getByRole('button', { name: 'Try it' }).click();
  await expect(dialog).toContainText('Tap a sentence that shows whether it fits.');
  await dialog.locator('.sentence', { hasText: 'Then she ate the whole bowl' }).click();
  await expect(dialog).toContainText('"Then she ate the whole bowl" shows she liked it.');
});

test('word help: tap an underlined word for a plain meaning, and a tapped word comes back as a word for today (LTF-04)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Content library' }).click();
  await page.getByLabel('Skill').selectOption('N1');
  await page.locator('summary', { hasText: 'Tide Pool Morning' }).click();
  await expect(page.locator('details[open]', { hasText: 'Tide Pool Morning' })).toContainText('tide: the rise and fall of the sea each day'); // meanings listed for review
  await page.locator('.lib-item', { hasText: 'n1-i37' }).last().getByRole('button', { name: 'Try it' }).click();
  const dialog = page.getByRole('dialog', { name: 'Try an item' });
  await dialog.locator('.word.gloss', { hasText: /^tide/i }).first().click();
  await expect(dialog.locator('.gloss-card')).toContainText('the rise and fall of the sea each day');
  await axe(page, 'word help');
  await dialog.getByRole('button', { name: 'Close' }).click();
  await page.getByRole('button', { name: 'Back to the island' }).click();

  // The word he tapped comes back at the start of a later warm-up.
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  await expect(page.locator('.bubble', { hasText: 'A word for today: tide' })).toBeVisible();
  await axe(page, 'word for today');
  await page.getByRole('group', { name: 'Meanings' }).getByRole('button', { name: 'the rise and fall of the sea each day' }).click();
  await expect(page.getByText(/tide means the rise and fall/i)).toBeVisible();
  await page.getByRole('button', { name: /^Next( →)?$/ }).click();
  await expect(page.getByText(/Warm up · 1 of/)).toBeVisible();
});

test('the metaphor map: it is like, what they share, so it means (LTF-11)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Content library' }).click();
  await page.getByLabel('Skill').selectOption('N6');
  await page.locator('summary', { hasText: 'Down the Big Hill' }).click();
  await page.locator('.lib-item', { hasText: 'n6-i184' }).last().getByRole('button', { name: 'Try it' }).click();
  const dialog = page.getByRole('dialog', { name: 'Try an item' });
  for (const box of ['The skateboard was like…', 'What do they share?', 'So the skateboard…']) await expect(dialog.getByText(box)).toBeVisible();
  await axe(page, 'metaphor map');
});

test('who\'s who: in N4 guided practice, tapping a dotted pronoun shows who it means (LTF-03)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('group', { name: 'Narrative starting step' }).getByRole('button', { name: '4', exact: true }).click();
  await page.getByRole('button', { name: 'Apply starting steps' }).click();
  await page.getByRole('button', { name: 'Back to the island' }).click();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  // Through the warm-up and the demo to guided practice.
  const together = page.getByText(/Together · 1 of/);
  for (let i = 0; i < 24 && !(await together.isVisible()); i++) {
    const skip = page.getByRole('button', { name: 'Got it, skip' });
    if (await skip.isVisible()) { await skip.click(); continue; }
    const help = page.getByRole('button', { name: 'Help' });
    for (let k = 0; k < 3; k++) if (await help.isVisible() && await help.isEnabled()) await help.click();
    const check = page.getByRole('button', { name: /^Check/ });
    if (await check.isVisible() && await check.isEnabled()) await check.click();
    // Never wait on Next here: a story map fills in only after the last hint, so the next pass checks again.
    const next = page.getByRole('button', { name: /^Next( →)?$/ });
    for (const opts of [page.getByRole('group', { name: /^(Answers|Scene)$/ }).getByRole('button'), page.locator('main [role=button]:is(.sentence, .vrow, .word)')])
      for (let k = 0; k < (await opts.count()) && !(await next.isVisible()); k++) if (await opts.nth(k).isEnabled()) await opts.nth(k).click();
    if (await next.isVisible()) await next.click();
  }
  await expect(together).toBeVisible();
  const dot = page.locator('main .word.ref').first();
  await expect(dot).toBeVisible();
  const pronoun = (await dot.innerText()).trim();
  await dot.click();
  await expect(page.locator('.gloss-card')).toContainText(`${pronoun} =`);
  await axe(page, 'who is who');
});

test('a check-up flight every ten sessions: six new texts from where he is, no hints, results for the grown-ups (LTF-14)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  // Ten finished sessions, so a check-up is due (and the journey waits at Gull Island, where the sea routes leave).
  await seedFinished(page, 10);
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await axe(page, 'choose with a check-up');
  await page.getByRole('button', { name: /Check-up flight/ }).click();
  for (let k = 1; k <= 6; k++) {
    await expect(page.getByText(`Check-up flight · ${k} of 6`)).toBeVisible();
    await expect(page.getByText('no hints this time')).toBeVisible();
    await answer(page);
  }
  await expect(page.getByRole('heading', { name: 'Pick one new thing for your island' })).toBeVisible();
  await page.locator('.piece').first().click();
  await page.getByRole('button', { name: 'Choose a spot for me' }).click();
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Check-up flights' }) });
  await expect(card).toContainText(/of 6 right first time/);
  await expect(card).toContainText('Gull Island');
});

test('at Gull Island he chooses a sea route: three islands that match his interests, and the story follows his pick (LTF-20)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page); // his interest is Space
  await seedFinished(page, 5); // five sessions: at Gull Island
  await expect(page.getByText(/Sea routes leave Gull Island/)).toBeVisible();
  await page.getByRole('button', { name: /My journey/ }).click();
  const fork = page.getByRole('region', { name: 'Choose your sea route' });
  await expect(fork).toBeVisible();
  const options = fork.locator('.ccard');
  await expect(options).toHaveCount(3);
  await expect(options.first()).toContainText('Star Point');
  await expect(fork).not.toContainText('Windy Cape');
  await axe(page, 'sea route choice');
  await options.first().click();
  await expect(fork).toBeHidden();
  await expect(page.getByText(/white dome on a point of land to the north/).first()).toBeVisible();
  await page.getByRole('button', { name: /Back to island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByText('Gull Island, 5 more to Star Point')).toBeVisible();
});

test('names instead of he and she in the easiest texts, never inside what a character says (LTF-03)', async ({ page }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByText('Names instead of he and she in the easiest texts').click();
  await expect(page.getByRole('switch', { name: 'Names instead of he and she in the easiest texts' })).toBeChecked();
  await page.getByRole('button', { name: 'Content library' }).click();
  await page.getByLabel('Skill').selectOption('N1');
  await page.locator('summary', { hasText: 'Maya Plays Her Flute' }).click();
  await page.locator('.lib-item', { hasText: 'n1-i57' }).last().getByRole('button', { name: 'Try it' }).click();
  const passage = page.getByRole('dialog', { name: 'Try an item' }).locator('article.passage');
  await expect(passage).toContainText("Maya took Maya's flute out of the flute's case.");
  await expect(passage).not.toContainText('She took her flute');
  await axe(page, 'names instead of pronouns');
});

test('a new island at each stop: its own look, a quest that opens places one session at a time, and Home Island to go back to (LTF-36)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await seedFinished(page, 5); // five sessions: ashore on Gull Island
  await expect(page.getByRole('img', { name: /^Gull Island\./ })).toBeVisible();
  const quest = page.getByRole('region', { name: 'Gull Island quest' });
  await expect(quest).toContainText('Count the gull nests with Ranger Jo, who looks after the birds.');
  await expect(quest).not.toContainText('Done');
  await expect(quest).toContainText('opens when lantern 2 is lit on the Harbor Town path');
  await axe(page, 'Gull Island');
  // The app remembers when he came ashore; one more finished session there does the first step and opens its place.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const row = await new Promise<{ value?: { islandsSeen?: Record<string, number> } } | undefined>((res) => { const g = db.transaction('kv').objectStore('kv').get('settings'); g.onsuccess = () => res(g.result); });
    db.close();
    return row?.value?.islandsSeen?.gull;
  })).toBe(5);
  await seedFinished(page, 6);
  await expect(quest).toContainText('Done: The gull nests is open.');
  await expect(page.getByRole('img', { name: /Still closed: Seal Rocks, The rock pools, The ranger hut\./ })).toBeVisible();
  await page.getByRole('button', { name: 'Home Island' }).click();
  await expect(page.getByRole('img', { name: /^Your island\./ })).toBeVisible();
  await expect(page.getByRole('region', { name: /quest/ })).toHaveCount(0);
});

test('each island its own place: its names, a quest of its own shown on its map, and a keepsake to take home (LTF-45 to LTF-48)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await seedFinished(page, 5); // ashore on Gull Island
  await expect(page.getByRole('img', { name: /^Gull Island\. Ferry Dock, Gull Meadow and Lookout Rocks\./ })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Your paths' })).toContainText('Story Woods · Gull Meadow here');
  const quest = page.getByRole('region', { name: 'Gull Island quest' });
  await expect(quest).toContainText('Pick the sailboat after a session, and build it here.');
  await expect(quest).toContainText('Finish the quest to take home a gull feather.');
  await axe(page, 'Gull Island, its own place');
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const row = await new Promise<{ value?: { islandsSeen?: Record<string, number> } } | undefined>((res) => { const g = db.transaction('kv').objectStore('kv').get('settings'); g.onsuccess = () => res(g.result); });
    db.close();
    return row?.value?.islandsSeen?.gull;
  })).toBe(5);
  await seedFinished(page, 8); // three sessions there: the three steps that take a session
  await expect(quest).toContainText('Done: The rock pools is open.');
  await expect(quest).not.toContainText('Quest done');
  // One more session: the sailboat is offered first, and building it finishes the quest.
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  await playToFinish(page);
  await expect(page.locator('.piece').first()).toContainText('Sailboat');
  await page.locator('.piece').first().click();
  await page.getByRole('button', { name: 'Choose a spot for me' }).click();
  await expect(page.getByText('Build a sailboat for the ferry dock. Done.')).toBeVisible();
  await expect(page.getByText('You finished the Gull Island quest. A gull feather goes on your shelf on Home Island.')).toBeVisible();
  await axe(page, 'finish, quest done');
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await expect(quest).toContainText('Quest done. A gull feather is on your shelf on Home Island.');
  await page.getByRole('button', { name: 'Home Island' }).click();
  await expect(page.getByRole('region', { name: 'Your keepsakes' })).toContainText('A gull feather, from Gull Island.');
  await axe(page, 'keepsakes');
});

test('the session that ends his stay finishes the quest of the island he leaves, so a five-step quest fits one stay (LTF-46, LTF-47)', async ({ page }) => {
  test.setTimeout(120_000);
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'reef', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 }, islandsSeen: { gull: 5, reef: 10 } });
  await seedFinished(page, 14); // four sessions on Reef Island; the fifth sails on to Cloud Hill
  await expect(page.getByRole('region', { name: 'Reef Island quest' })).not.toContainText('Quest done');
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.locator('main .ccard').first().click();
  await playToFinish(page);
  await expect(page.getByText(/You finished the Reef Island quest\./)).toBeVisible();
  await axe(page, 'finish, leaving with the quest done');
});

test('a wrong tap opens the clue for one more try, a second shows the answer, and only a first-tap answer looks like a success (LTF-38)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.clock.setFixedTime(new Date('2026-10-14T16:00:00')); // the same questions every run
  await onboard(page);
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  await expect(page.getByText(/Warm up · 1 of/)).toBeVisible();
  const { wrong } = await choicesHere(page);
  await wrong[0].click();
  await expect(page.locator('.feedback.hint')).toBeVisible(); // the clue
  await expect(page.getByRole('button', { name: /^Next( →)?$/ })).toHaveCount(0);
  await expect(wrong[1]).toBeEnabled(); // a real second try, not one choice left
  await wrong[1].click();
  await expect(page.getByText('Now you have seen how.')).toBeVisible();
  await expect(page.locator('.feedback.good')).toHaveCount(0);
  await axe(page, 'answer shown');
  await page.getByRole('button', { name: /^Next( →)?$/ }).click();
  await expect(page.getByText(/Warm up · 2 of/)).toBeVisible();
});

test('two fast wrong answers in a row end the session kindly, in the lounge, and the grown-ups see it (LTF-38)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.clock.setFixedTime(new Date('2026-10-14T16:00:00')); // the same questions every run, and every answer instant
  await onboard(page);
  await setSettings(page, { guessCheck: true });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  for (let k = 0; k < 2; k++) {
    const { wrong } = await choicesHere(page);
    for (const w of wrong.slice(0, 2)) await w.click();
    if (k === 0) await page.getByRole('button', { name: /^Next( →)?$/ }).click();
  }
  await page.getByRole('button', { name: /^Next( →)?$/ }).click();
  await expect(page.getByText('Good place to stop. Your progress is saved.', { exact: false })).toBeVisible();
  await expect(page.getByRole('group', { name: /Fly a kite/ })).toBeVisible();
  await axe(page, 'lounge');
  await page.getByRole('group', { name: /Fly a kite/ }).press('ArrowLeft'); // the kite also flies by keyboard
  await page.getByRole('button', { name: 'Back to my island' }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Activity' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Guessing, breaks and asking for help' }) });
  await expect(card).toContainText(/Answers set aside as guesses\s*2/);
  await expect(card).toContainText(/Sessions stopped kindly for guessing\s*1/);
  await axe(page, 'guessing card');
});

test('"I\'m not sure" tells him to ask the grown-up a grown-up named, the answer counts as helped, and the grown-ups see where (LTF-49)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await page.clock.setFixedTime(new Date('2026-10-14T16:00:00'));
  await onboard(page);
  await setSettings(page, { helper: 'Dad' });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Harbor Town/ }).click();
  await page.getByRole('button', { name: "I'm not sure" }).click();
  const prompt = page.getByRole('status').filter({ hasText: "That's OK. Ask Dad to help you with this one." });
  await expect(prompt).toBeVisible();
  if (page.viewportSize()?.width === 390) {
    const bounds = await page.locator('main').evaluate(el => ({
      top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom,
      toolbar: document.querySelector('.activity-tools')!.getBoundingClientRect().bottom,
      footer: document.querySelector('.bottombar')!.getBoundingClientRect().top,
    }));
    expect(bounds.top).toBeGreaterThanOrEqual(bounds.toolbar - 1);
    expect(bounds.bottom).toBeLessThanOrEqual(bounds.footer + 1);
  }
  await axe(page, 'not sure');
  await prompt.getByRole('button', { name: 'OK' }).click();
  await expect(prompt).toHaveCount(0);
  await answerRight(page);
  await page.getByRole('button', { name: /^Next( →)?$/ }).click(); // the answer is saved with Next
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const all = await new Promise<{ type: string; asked?: boolean; correct?: boolean }[]>((res) => { const q = db.transaction('events').objectStore('events').getAll(); q.onsuccess = () => res(q.result); });
    db.close();
    return all.filter((e) => e.type === 'answer').map((e) => ({ asked: e.asked, correct: e.correct }));
  })).toEqual([{ asked: true, correct: false }]); // right on the first tap, but with help
  await page.getByRole('button', { name: 'I need a break' }).click();
  await page.getByRole('button', { name: 'Back to my island' }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Activity' }).click();
  const card = page.locator('section', { has: page.getByRole('heading', { name: 'Guessing, breaks and asking for help' }) });
  await expect(card).toContainText(/Times he said he was not sure\s*1: \S/);
  // LTF-60 and LTF-56: reading and engagement week by week, and the supports compared.
  await expect(page.locator('section', { has: page.getByRole('heading', { name: 'Reading and engagement, week by week' }) }).getByRole('row')).toHaveCount(2);
  await expect(page.getByRole('heading', { name: 'Do pictures and read-aloud help him?' })).toBeVisible();
  await axe(page, 'weekly and supports');
});

test('a reached island has a day trip on its postcard; Gull Island has none (LTF-26)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'fossil', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
  await seedFinished(page, 10); // ashore at Fossil Bay
  await page.getByRole('button', { name: /My journey/ }).click();
  await page.getByRole('button', { name: 'Open the postcard from Gull Island' }).click();
  await expect(page.getByRole('dialog').getByRole('button', { name: /Day trip/ })).toHaveCount(0);
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  await page.getByRole('button', { name: 'Open the postcard from Fossil Bay' }).click();
  await page.getByRole('dialog').getByRole('button', { name: /Day trip/ }).click();
  await expect(page.getByRole('region', { name: 'Day trip on Fossil Bay' })).toContainText('A quarry is a place where rock was cut out of the ground.');
  await axe(page, 'day trip');
  await page.getByRole('button', { name: /Back to the postcard/ }).click();
  await expect(page.getByRole('region', { name: 'Postcard from Fossil Bay' })).toBeVisible();
});

test('at Take-off Captain Ada offers two flight paths, and the reef way has its own story (LTF-25)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'star', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
  await seedFinished(page, 20); // at Take-off
  await expect(page.getByText(/Captain Ada has two flight paths to Australia/)).toBeVisible();
  await page.getByRole('button', { name: /My journey/ }).click();
  const fork = page.getByRole('region', { name: 'Choose your flight path' });
  await expect(fork.locator('.ccard')).toHaveCount(2);
  await expect(fork).toContainText('The island way');
  await expect(fork).toContainText('The reef way');
  await axe(page, 'flight paths');
  await fork.locator('.ccard', { hasText: 'The reef way' }).click();
  await expect(page.getByText('You take the reef way.', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: /Back to island/ }).click();
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await expect(page.getByText('Routes he chose').locator('xpath=following-sibling::b[1]')).toHaveText('Star Point, The reef way'); // the Overview names both
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByText(/Route from Take-off: The reef way/)).toBeVisible();
});

test('at Bluegum the way ahead shows from the day he lands: the koalas left, then the keeper arc (LTF-30)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'star', at: 1 }, takeoff: { to: 'island', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
  await seedFinished(page, 30); // landed after 25: six koalas met
  const ahead = '2 more koalas to meet, then Ranger Tess needs your help at The Tree Nursery.';
  await expect(page.getByText(`You made it to Australia. ${ahead}`)).toBeVisible(); // the island's greeting
  await page.getByRole('button', { name: /My journey/ }).click();
  await expect(page.getByRole('region', { name: 'Your journey' })).toContainText(ahead);
  await expect(page.getByText(`You made it to Australia. ${ahead}`)).toBeVisible(); // the map's bubble
  await expect(page.locator('.arc-steps li.next')).toContainText('The Tree Nursery');
  await expect(page.locator('.arc-steps li.done')).toHaveCount(0);
  await axe(page, 'Bluegum before the arc');
  await page.getByRole('button', { name: /Back to island/ }).click();
  await seedFinished(page, 32); // all eight met
  await expect(page.getByText('You made it to Australia. Next time you finish a session, Ranger Tess needs your help at The Tree Nursery.')).toBeVisible();
});

test('after the eighth koala, the keeper arc at Bluegum: its first beat, its stops, and their postcards (LTF-30)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'star', at: 1 }, takeoff: { to: 'island', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
  await seedFinished(page, 33); // landed after 25, then eight koalas
  await expect(page.getByText(/Ranger Tess asks for your help this week/).first()).toBeVisible();
  await page.getByRole('button', { name: /My journey/ }).click();
  await expect(page.getByRole('region', { name: 'On the way to The Tree Nursery' })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Bluegum Koala Sanctuary' })).toContainText('Opening Day');
  await axe(page, 'keeper arc');
  await page.getByRole('button', { name: /Back to island/ }).click();
  await seedFinished(page, 38); // one leg on: the Tree Nursery
  await page.getByRole('button', { name: /My journey/ }).click();
  await expect(page.getByRole('region', { name: 'On the way to Junior Keeper Day' })).toBeVisible();
  await page.getByRole('button', { name: /The Tree Nursery/ }).click();
  await expect(page.getByRole('region', { name: 'Postcard from The Tree Nursery' })).toContainText('On planting day');
  await expect(page.getByRole('img', { name: 'A picture of The Tree Nursery' })).toBeVisible();
  await axe(page, 'arc postcard');
});

test('after Opening Day he can fly home, visit an island he skipped, and his island view follows him (LTF-27)', async ({ page }) => {
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  await setSettings(page, { routes: { gull: { to: 'star', at: 1 }, takeoff: { to: 'island', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
  await seedFinished(page, 58); // the keeper arc is done
  await page.getByRole('button', { name: /My journey/ }).click();
  await expect(page.getByText('Captain Ada says the Kookaburra can fly you home.', { exact: false }).first()).toBeVisible();
  await axe(page, 'way home offer');
  await page.getByRole('button', { name: /Fly home/ }).click();
  await expect(page.getByRole('region', { name: 'On the way to Cloud Hill' })).toBeVisible();
  await page.getByRole('button', { name: /Back to island/ }).click();
  await seedFinished(page, 63); // one leg: at Cloud Hill
  await expect(page.getByRole('img', { name: /^Cloud Hill\./ })).toBeVisible();
  await page.getByRole('button', { name: /My journey/ }).click();
  const fork = page.getByRole('region', { name: 'Choose an island on the way home' });
  await expect(fork).not.toContainText('Star Point'); // he has been there
  await expect(fork.locator('.ccard')).toHaveCount(3);
  await axe(page, 'way home fork');
  await fork.locator('.ccard', { hasText: 'Fossil Bay' }).click();
  await expect(page.getByRole('region', { name: 'On the way to Fossil Bay' })).toBeVisible();
  // At Fossil Bay, a first visit on the way home: its postcard has the island's picture and its day trip.
  await page.getByRole('button', { name: /Back to island/ }).click();
  await seedFinished(page, 68);
  await page.getByRole('button', { name: /My journey/ }).click();
  await page.getByRole('button', { name: 'Fossil Bay', exact: true }).click();
  const card = page.getByRole('dialog').getByRole('region', { name: 'Postcard from Fossil Bay' });
  await expect(card.getByRole('img', { name: 'A picture of Fossil Bay' }).locator('rect').first()).toBeAttached();
  await card.getByRole('button', { name: /Day trip/ }).click();
  await expect(page.getByRole('region', { name: 'Day trip on Fossil Bay' })).toContainText('A quarry is a place where rock was cut out of the ground.');
  await axe(page, 'way home postcard');
});

// Every story setback, read from the journey itself: its notice, coping line and question, both plans, and the smooth text.
type Beat = { text: string; obstacle?: string; notice?: { rows?: string[]; signs?: { text: string }[] }; cope?: string; choice?: { ask: string; options: { label: string; reply: string; after: string }[] }; smooth?: string };
type StopJ = { id: string; name: string; beats: Beat[]; paths?: { id: string; beats?: Beat[] }[] };
const JOURNEY_J: { stops: StopJ[]; arc: { stops: StopJ[] }; home: { stops: (StopJ & { place: string })[] } } = JSON.parse(readFileSync('content/journey.json', 'utf8'));
const OUT = new Map(JOURNEY_J.stops.map((s) => [s.id, s]));
const via = (to: string) => ({ routes: { gull: { to, at: 1 }, takeoff: { to: 'island', at: 1 } }, journeyAnchor: { at: 5, stop: 1, step: 0, after: 0 } });
const SETBACKS: { part: string; key: string; name: string; beats: Beat[]; patch: Record<string, unknown>; at: number }[] = [
  { part: 'way out', key: 'gull', name: OUT.get('gull')!.name, beats: OUT.get('gull')!.beats, patch: { routes: {}, journeyAnchor: { at: 0, stop: 0, step: 0, after: 0 } }, at: 2 },
  ...['cape', 'fossil', 'reef', 'star', 'rail'].map((id) => ({ part: 'way out', key: id, name: OUT.get(id)!.name, beats: OUT.get(id)!.beats, patch: via(id), at: 7 })),
  { part: 'way out', key: 'takeoff', name: OUT.get('takeoff')!.name, beats: OUT.get('takeoff')!.beats, patch: via('star'), at: 17 },
  { part: 'way out', key: 'australia', name: OUT.get('australia')!.name, beats: OUT.get('australia')!.beats, patch: via('star'), at: 22 },
  { part: 'way out', key: 'australia', name: OUT.get('australia')!.name, beats: OUT.get('australia')!.paths!.find((p) => p.id === 'reef')!.beats!,
    patch: { ...via('star'), routes: { gull: { to: 'star', at: 1 }, takeoff: { to: 'reef', at: 1 } } }, at: 22 },
  ...JOURNEY_J.arc.stops.map((s, i) => ({ part: 'keeper arc', key: s.id, name: s.name, beats: s.beats, patch: via('star'), at: 35 + 5 * i })),
  { part: 'way home', key: 'back-cloud', name: JOURNEY_J.home.stops[0].name, beats: JOURNEY_J.home.stops[0].beats, patch: { ...via('star'), homeTrip: { at: 58 } }, at: 60 },
  ...JOURNEY_J.home.stops.slice(1, 5).map((s) => ({ part: 'way home', key: s.id, name: s.name, beats: s.beats,
    patch: { ...via(s.place === 'star' ? 'fossil' : 'star'), homeTrip: { at: 58, island: s.place, anchor: { at: 5, stop: 1, step: 0, after: 0 } } }, at: 65 })),
  ...JOURNEY_J.home.stops.slice(5).map((s, i) => ({ part: 'way home', key: s.id, name: s.name, beats: s.beats,
    patch: { ...via('star'), homeTrip: { at: 58, island: 'fossil', anchor: { at: 5, stop: 1, step: 0, after: 0 } } }, at: 70 + 5 * i })),
];

/** Puts the learner at `n` finished sessions with these settings: earlier seeded sessions are cleared first. */
async function journeyAt(page: Page, patch: Record<string, unknown>, n: number) {
  await page.evaluate(async ([patch, n]) => {
    const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    let db = await open();
    await new Promise((done) => {
      const tx = db.transaction('events', 'readwrite');
      const c = tx.objectStore('events').openCursor();
      c.onsuccess = () => { const cur = c.result; if (cur) { if (String(cur.key).startsWith('seed-')) cur.delete(); cur.continue(); } };
      tx.oncomplete = done;
    });
    await new Promise((done) => {
      const tx = db.transaction(['events', 'kv'], 'readwrite');
      const t0 = Date.now() - ((n as number) + 2) * 86_400_000;
      for (let k = 0; k < (n as number); k++) {
        tx.objectStore('events').put({ id: `seed-s${k}`, ts: t0 + k * 86_400_000, type: 'session', session: `seed-${k}`, action: 'start', strand: 'functional', skill: 'F1' });
        tx.objectStore('events').put({ id: `seed-f${k}`, ts: t0 + k * 86_400_000 + 60_000, type: 'session', session: `seed-${k}`, action: 'finish' });
      }
      const kv = tx.objectStore('kv'); const g = kv.get('settings');
      g.onsuccess = () => { g.result.value = { ...g.result.value, ...(patch as object) }; kv.put(g.result); };
      tx.oncomplete = done;
    });
    db.close();
    db = await open(); db.close();
  }, [patch, n] as const);
  await page.reload();
}

test('every story setback: the notice, a calm coping line, two plans that both work, and the smooth text when setbacks are off', async ({ page }) => {
  test.setTimeout(300_000);
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  await onboard(page);
  expect(SETBACKS.length).toBe(21);
  const checked = new Set<string>();
  for (const c of SETBACKS) await test.step(`${c.part}: ${c.name}${c.key === 'australia' && c.patch.routes && (c.patch.routes as { takeoff: { to: string } }).takeoff.to === 'reef' ? ' (the reef way)' : ''}`, async () => {
    const b = c.beats[2], ch = b.choice!;
    const shown = b.notice!.rows?.[0] ?? b.notice!.signs![0].text; // a notice board, a message, or road signs
    const base = { ...c.patch, journeyChoices: {}, setbacks: true };
    await journeyAt(page, base, c.at);
    await page.getByRole('button', { name: /My journey/ }).click();
    const card = page.getByRole('region', { name: `On the way to ${c.name}` });
    await expect(card).toContainText(b.text);
    await expect(card).toContainText(shown);
    await expect(card).toContainText(b.cope!);
    await card.getByRole('button', { name: ch.options[0].label, exact: true }).click();
    await expect(card).toContainText(ch.options[0].reply);
    if (!checked.has(c.part)) { checked.add(c.part); await axe(page, `setback on the ${c.part}`); }
    // The next beat tells how each plan worked.
    await journeyAt(page, { ...base, journeyChoices: { [c.key]: 0 } }, c.at + 1);
    await page.getByRole('button', { name: /My journey/ }).click();
    await expect(page.getByRole('region', { name: `On the way to ${c.name}` })).toContainText(ch.options[0].after);
    await journeyAt(page, { ...base, journeyChoices: { [c.key]: 1 } }, c.at + 1);
    await page.getByRole('button', { name: /My journey/ }).click();
    await expect(page.getByRole('region', { name: `On the way to ${c.name}` })).toContainText(ch.options[1].after);
    // With setbacks off, the smooth text and no notice.
    await journeyAt(page, { ...base, setbacks: false }, c.at);
    await page.getByRole('button', { name: /My journey/ }).click();
    const smooth = page.getByRole('region', { name: `On the way to ${c.name}` });
    await expect(smooth).toContainText(b.smooth!);
    await expect(smooth).not.toContainText(shown);
  });
});

test('"What would you like to do?": his last choice is marked so one tap starts it, and one daily budget covers every subject (LTF-39)', async ({ page }) => {
  // The example ends a minute ago. Shortly after midnight that would be yesterday.
  await page.clock.setFixedTime(new Date('2026-10-14T23:59:59'));
  await onboard(page);
  const pick = page.getByRole('region', { name: 'What would you like to do?' });
  await expect(pick.getByRole('button', { name: /Start reading/ })).toBeFocused(); // the default, before he has chosen anything
  await expect(pick).not.toContainText('Last time');
  await axe(page, 'picker');
  await pick.getByRole('button', { name: /Tell about today/ }).click();
  await page.getByRole('button', { name: /Back/ }).first().click();
  await expect(pick.getByRole('button', { name: /Tell about today/ })).toContainText('Last time');
  await expect(pick.getByRole('button', { name: /Start reading/ })).not.toContainText('Last time');
  // A grown-up sets one session a day; after today's, reading waits for tomorrow and Today stays open.
  await setSettings(page, { perDay: 1 });
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = db.transaction('events', 'readwrite');
    tx.objectStore('events').put({ id: 'today-s', ts: Date.now() - 120_000, type: 'session', session: 'today', action: 'start', strand: 'functional', skill: 'F1' });
    tx.objectStore('events').put({ id: 'today-f', ts: Date.now() - 60_000, type: 'session', session: 'today', action: 'finish' });
    await new Promise((r) => { tx.oncomplete = r; });
    db.close();
  });
  await page.reload();
  await expect(pick.getByRole('button', { name: /Start reading/ })).toBeDisabled();
  await expect(pick).toContainText("That's today's session done.");
  await expect(pick.getByRole('button', { name: /Tell about today/ })).toBeEnabled();
  await axe(page, 'picker, budget used');

  // Only the day changes. Yesterday's finish must no longer lock Reading.
  await page.clock.setFixedTime(new Date('2026-10-15T00:00:05'));
  await page.reload();
  await expect(pick.getByRole('button', { name: /Start reading/ })).toBeEnabled();
  await expect(pick).not.toContainText("That's today's session done.");
});

test('a flight cut short by a reload waits for him: he carries on at the same question, or starts a new one (LTF-64)', async ({ page }) => {
  test.setTimeout(120_000);
  await onboard(page);
  // Gear celebrations, which can open after any answer and on the island after a reload, are closed before the next action.
  await page.addLocatorHandler(page.getByRole('dialog', { name: /New flight gear/ }), async (d) => {
    await d.getByRole('button', { name: /Keep going/ }).click({ timeout: 5000 }).catch(() => {});
  });
  const open = () => new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  /** The checkpoint on this device: which session, and where in it. */
  const flight = () => page.evaluate(async (open) => {
    const db = await (0, eval)(`(${open})`)() as IDBDatabase;
    const row = await new Promise<{ value: { sid: string; step: string; idx: number; done: unknown[] } } | undefined>((res) => { const g = db.transaction('kv').objectStore('kv').get('flight'); g.onsuccess = () => res(g.result); });
    db.close();
    return row ? { sid: row.value.sid, at: `${row.value.step} ${row.value.idx}`, done: row.value.done.length } : undefined;
  }, open.toString());
  const sessionLog = () => page.evaluate(async (open) => {
    const db = await (0, eval)(`(${open})`)() as IDBDatabase;
    const all = await new Promise<{ ts: number; type: string; session: string; action?: string; item?: string; kind?: string; from?: string }[]>((res) => { const g = db.transaction('events').objectStore('events').getAll(); g.onsuccess = () => res(g.result); });
    db.close();
    return all.sort((a, b) => a.ts - b.ts).flatMap((e) => (e.type === 'session' ? [`${e.action} ${e.session}`] : e.type === 'answer' ? [`answer ${e.item}`] : e.kind === 'away' || (e.kind === 'back' && e.from === 'away') ? [e.kind!] : []));
  }, open.toString());
  const session = (l: string) => /^(start|finish|stop) /.test(l);
  const begin = async () => {
    await page.getByRole('button', { name: /Start reading/ }).click();
    await page.getByRole('button', { name: /Let's go/ }).click(); // the plan, so no flight was offered
    await page.getByRole('button', { name: /Story Woods/ }).click();
  };

  await begin();
  await expect(page.getByText(/Warm up · 1 of/)).toBeVisible();
  await answer(page);
  await expect(page.getByText(/Warm up · 2 of/)).toBeVisible();
  await expect.poll(async () => (await flight())?.at).toBe('warmup 1');
  const first = (await flight())!;
  expect(first.done).toBe(1);

  // The browser closes the app. Back on the island, "Start reading" offers the flight; he carries on at the same question.
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await expect(page.getByText('Your flight waited for you. You were on Warm up, question 2 of', { exact: false })).toBeVisible();
  await axe(page, 'a waiting flight');
  await page.getByRole('button', { name: /Carry on where I was/ }).click();
  await expect(page.getByText(/Warm up · 2 of/)).toBeVisible();
  // It closes again, at the same question. He carries on once more.
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Carry on where I was/ }).click();
  await expect(page.getByText(/Warm up · 2 of/)).toBeVisible();
  await playToFinish(page);
  // One flight in the log, finished once, no question asked twice, and each gap shown to the grown-ups once as time away.
  await expect.poll(async () => (await sessionLog()).filter(session)).toEqual([`start ${first.sid}`, `finish ${first.sid}`]);
  const log = await sessionLog();
  const answers = log.filter((l) => l.startsWith('answer'));
  expect(answers.length).toBeGreaterThan(3);
  expect(new Set(answers).size).toBe(answers.length);
  expect(log.filter((l) => l === 'away')).toHaveLength(2);
  expect(log.filter((l) => l === 'back')).toHaveLength(2);

  // A finished flight is not offered again. The next one is left by a reload too, and this time he starts a new one.
  await page.locator('.piece').first().click();
  await page.getByRole('button', { name: 'Choose a spot for me' }).click();
  await page.getByRole('button', { name: /Back to my island/ }).click();
  await begin();
  await expect.poll(async () => { const f = await flight(); return !!f && f.sid !== first.sid; }).toBe(true);
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: 'Start a new flight' }).click();
  await expect(page.getByText("Here is today's plan.")).toBeVisible();
  await page.getByRole('button', { name: /Let's go/ }).click();
  await page.getByRole('button', { name: /Story Woods/ }).click();
  // A deliberate break saves the same flight, just like changing activity.
  await page.getByRole('button', { name: 'I need a break' }).click();
  await page.getByRole('button', { name: 'Back to my island' }).click();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await expect(page.getByRole('button', { name: 'Carry on where I was →' })).toBeVisible();
  expect((await sessionLog()).filter(session).map((l) => l.split(' ')[0])).toEqual(['start', 'finish', 'start', 'start', 'stop']);
});

test('Find my progress previews a same-name learner without a write and can return to a device-only game', async ({ page }) => {
  await onboard(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  await button('Fly the mail').click();
  await button('Add one').click();
  const repo = memoryRepo();
  const settings = await page.evaluate(async () => {
    const req = indexedDB.open('wayfinder');
    await new Promise<void>(r => { req.onsuccess = () => r(); });
    const db = req.result;
    const row = db.transaction('kv').objectStore('kv').get('settings');
    const value = await new Promise<Record<string, unknown>>(r => { row.onsuccess = () => r(row.result.value); });
    db.close();
    return value;
  });
  for (const id of ['older', 'today']) {
    await createLearner(repo, { id, name: 'Tester' });
    await sync(repo, { learner: id, settings, events: id === 'older' ? [
      { type: 'answer', skill: 'math:FR2', phase: 'placement', id: 'old-answer', session: 'earlier', module: 'math', ts: 1700010000000, correct: true },
    ] : [] });
  }
  await familyDevice(page, repo);
  const posts: Record<string, unknown>[] = [];
  page.on('request', r => { if (r.url().endsWith('/api/sync')) posts.push(r.postDataJSON()); });
  await page.goto('/?recover=1');
  await button(/Tester · Game 2/).click();
  await expect(page.getByText(/0 answers · 0 notes/)).toBeVisible();
  await button(/Tester · Game 1/).click();
  await expect(page.getByText(/1 answer · 0 notes/)).toBeVisible();
  expect(posts).toEqual([{ learner: 'today', since: 0 }, { learner: 'older', since: 0 }]);
  await axe(page, 'check a saved learner');
  await button('Open saved game').click();
  await expect(button(/Start reading/)).toBeVisible();
  await button('Save').click();
  await page.getByRole('link', { name: 'Find my progress' }).click();
  await button('Find games on this device').click();
  await expect(button(/Current · Tester · 1 answer/)).toBeVisible();
  await button(/Open · Tester · 0 answers/).click();
  await button('Fly the mail').click();
  await expect(page.getByText('1 lamp', { exact: true })).toBeVisible();
});

test('a signed-out family can reach Microsoft from check-in and recovery', async ({ page }) => {
  await page.route('**/.auth/me', route => route.fulfill({ json: { clientPrincipal: null } }));
  for (const url of ['/', '/?recover=1']) {
    await page.goto(url);
    await expect(page.getByRole('link', { name: 'Sign in with Microsoft' })).toHaveAttribute('href', /\.auth\/login\/aad\?post_login_redirect_uri=/);
  }
});
