import { test, expect, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';
import { readFileSync } from 'node:fs';
import type { Port } from '../modules/story/src/letters';
const PORTS: Port[] = JSON.parse(readFileSync('modules/story/src/letters.json', 'utf8'));

test.beforeEach(quiet);
const button = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
const activities = (p: Page) => p.getByRole('navigation', { name: 'Activities' });

async function openIslands(p: Page) {
  await onboard(p);
  await button(p, 'Grown-ups').click();
  await button(p, 'Settings').click();
  await p.getByText('Math: fractions, and the skills under them', { exact: true }).click();
  await p.getByText('Story: a chapter book with choices', { exact: true }).click();
  await button(p, 'Back to the island').click();
}

async function logAndMail(p: Page) {
  return p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('wayfinder'); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
    });
    const tx = db.transaction(['events', 'notes', 'kv', 'outbox']);
    const read = <T,>(q: IDBRequest<T>) => new Promise<T>((resolve, reject) => { q.onsuccess = () => resolve(q.result); q.onerror = () => reject(q.error); });
    const [events, notes, story, queued] = await Promise.all([read(tx.objectStore('events').getAll()), read(tx.objectStore('notes').getAll()),
      read(tx.objectStore('kv').get('settings:story')), read(tx.objectStore('outbox').getAllKeys())]);
    db.close();
    return { sessions: events.filter(e => e.type === 'session'), answers: events.filter(e => e.type === 'answer'),
      pieces: events.filter(e => e.type === 'world'), notes, story: story?.value, queued };
  });
}

test('switch between all four activities, close the game and carry on the same work', async ({ page: p }) => {
  await openIslands(p);
  await button(p, /Tell about today/).click();
  await button(p, 'A show or video').click();
  await p.getByLabel(/Its name/).fill('Flight of the paper gull');
  await activities(p).getByRole('button', { name: 'Math' }).click();
  await button(p, "Let's go").click();
  const prompt = await p.locator('.math-prompt').innerText();
  await p.getByRole('group', { name: 'Keypad' }).getByRole('button', { name: '3', exact: true }).click();
  const box = await p.locator('.kp-box[aria-pressed=true]').getAttribute('aria-label');
  await activities(p).getByRole('button', { name: 'Story' }).click();
  await button(p, 'Start chapter 1').click();
  await button(p, /^Next/).click();
  await activities(p).getByRole('button', { name: 'Reading' }).click();
  await button(p, /Let's go/).click(); await button(p, /Story Woods/).click();
  await expect(p.getByText(/Warm up · 1 of/)).toBeVisible();
  const reading = await p.locator('.prompt > span').last().innerText();
  await button(p, 'Help').click();
  await activities(p).getByRole('button', { name: 'Today' }).click();
  await expect(p.getByLabel(/Its name/)).toHaveValue('Flight of the paper gull');
  await p.goBack(); await button(p, /Carry on where I was/).click();
  await expect(p.locator('.prompt > span').last()).toHaveText(reading);
  await expect(p.locator('.feedback.hint')).toBeVisible();
  await p.goForward(); await expect(p.getByLabel(/Its name/)).toHaveValue('Flight of the paper gull');
  await p.reload(); await button(p, /Math/).first().click();
  await expect(p.locator('.math-prompt')).toHaveText(prompt);
  await expect(p.locator('.kp-box[aria-pressed=true]')).toHaveAttribute('aria-label', box!);
  await button(p, 'I need a break').click(); await button(p, 'My journey').click();
  await button(p, /Back to the lounge/).click(); await button(p, 'Carry on math').click();
  await expect(p.locator('.math-prompt')).toHaveText(prompt);
  await activities(p).getByRole('button', { name: 'Story' }).click();
  await button(p, 'Carry on chapter 1').click(); await expect(p.getByText('Chapter 1 · page 2 of 3')).toBeVisible();
  await button(p, /^Next/).click(); await button(p, /^Next/).click();
  const q = await p.locator('main h2').innerText();
  await button(p, 'Look back at the chapter').click();
  await expect(p.getByRole('heading', { name: 'Page 3' })).toBeVisible();
  await button(p, 'Return to question').click(); await expect(p.locator('main h2')).toHaveText(q);
  const saved = await logAndMail(p);
  expect(saved.notes).toHaveLength(0);
  expect(saved.queued.some(k => String(k).includes('bookmark:'))).toBe(false);
  expect(saved.sessions.filter(e => e.action === 'start')).toHaveLength(2);
});

test('a detour preserves thinking time and a chosen reward without a second finish', async ({ page: p }) => {
  await openIslands(p);
  await setSettings(p, { guessCheck: true, kitSeen: 12, perDay: 1 });
  await p.reload(); await button(p, 'Story').click(); await button(p, 'Start chapter 1').click();
  for (let i = 0; i < 3; i++) await button(p, /^Next/).click();
  await p.getByRole('group', { name: 'Answers' }).waitFor();
  await p.clock.install(); await p.clock.fastForward(12_000);
  await activities(p).getByRole('button', { name: 'Today' }).click();
  await button(p, 'A show or video').waitFor();
  await p.clock.fastForward(3_600_000);
  await activities(p).getByRole('button', { name: 'Story' }).click();
  await button(p, 'Carry on chapter 1').click();
  await button(p, 'The air was still when the screen said WIND: STRONG.').click(); await button(p, /^Next/).click();
  await button(p, 'The dome closed for strong wind, but there was no wind outside.').click(); await button(p, /^Next/).click();
  await button(p, 'Finish chapter 1').click(); await p.locator('.piece').first().click();
  const placement = await p.locator('.bubble').last().innerText();
  await activities(p).getByRole('button', { name: 'Math' }).click();
  await expect(p.getByRole('heading', { name: 'More practice tomorrow' })).toBeVisible();
  await activities(p).getByRole('button', { name: 'Story' }).click();
  await expect(p.locator('.bubble').last()).toHaveText(placement);
  await button(p, 'Choose a spot for me').click(); await button(p, 'Back to my island').click();
  const result = await logAndMail(p);
  const first = result.answers.find(e => e.item === 'story-c1-detail');
  expect(first.rapid).toBeFalsy(); expect(first.ms).toBeGreaterThanOrEqual(12_000); expect(first.ms).toBeLessThan(60_000);
  expect(result.sessions.filter(e => e.action === 'finish')).toHaveLength(1); expect(result.pieces).toHaveLength(1);
});

test('a fraction lesson naturally offers both an independent story and its plain number form', async ({ page: p }) => {
  await openIslands(p);
  await setSettings(p, { kitSeen: 12 });
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => resolve(r.result); });
    const tx = db.transaction(['events', 'kv'], 'readwrite');
    const probes = ['FR2', 'FR1', 'FR1', 'MF1', 'MF1', 'MF2', 'MF2', 'DV1', 'DV1', 'FR4'];
    probes.forEach((s, i) => tx.objectStore('events').put({ id: 'probe' + i, ts: Date.now() - 86_400_000 + i, session: 'scout', item: 'probe' + i,
      type: 'answer', skill: 'math:' + s, phase: 'placement', correct: i !== 0 && i !== 9, hint: 0, tries: 1, ms: 5000, module: 'math' }));
    tx.objectStore('events').put({ id: 'independent', ts: Date.now() - 60_000, session: 'prior', item: 'prior', type: 'answer',
      skill: 'math:FR2', phase: 'yourturn', correct: true, hint: 0, tries: 1, ms: 5000, module: 'math', format: 'keypad' });
    tx.objectStore('kv').put({ key: 'settings:math', value: { enabled: true, stories: true } });
    await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
  });
  await p.reload(); await button(p, 'Math').click(); await button(p, /At robot club/).click(); await button(p, /Got it/).click();
  const keys = p.getByRole('group', { name: 'Keypad' });
  for (let i = 0; i < 5; i++) {
    const plain = i === 4;
    if (!plain) await button(p, 'Show the numbers').click();
    const prompt = await p.locator('.math-prompt').innerText();
    const [n, d, target] = prompt.match(/\d+/g)!.map(Number);
    if (!plain) await button(p, 'Show the story').click();
    await expect(p.locator('.kp-given')).toContainText(String(target));
    await expect(button(p, /^Bottom number/)).toHaveCount(0);
    await button(p, /^Top number/).click();
    for (const digit of String(n * target / d)) await keys.getByRole('button', { name: digit, exact: true }).click();
    await button(p, 'Check').click(); await button(p, 'Next').click();
  }
  const turns = (await logAndMail(p)).answers.filter(e => e.phase === 'yourturn' && e.session !== 'prior');
  expect(turns.map(e => e.view).sort()).toEqual(['plain', 'story']);
  expect(turns.every(e => e.format === 'keypad' && e.correct && !e.hint)).toBe(true);
});

for (const port of PORTS) test(`both routes through both letters from ${port.name}`, async ({ page: p }) => {
  await openIslands(p);
  await button(p, 'Story').click(); await button(p, 'Open island letters').click();
  if (port === PORTS[0]) await axe(p, 'island letter rack');
  await button(p, new RegExp(port.name)).click();
  for (let i = 0; i < 2; i++) {
    const letter = port.letters[i];
    await expect(p.getByRole('heading', { name: letter.title })).toBeVisible();
    if (i) await expect(p.getByText(port.letters[0].branches[1].memory)).toBeVisible();
    for (let k = 0; k < 2; k++) {
      const b = letter.branches[k];
      await button(p, b.label).click();
      await expect(p.getByText(b.note, { exact: true })).toBeVisible();
      const group = p.getByRole('group', { name: 'Try an answer' });
      await group.getByRole('button', { name: b.meaning }).click();
      await button(p, 'Work with numbers').click();
      await expect(p.getByRole('heading', { name: b.problem })).toBeVisible();
      await button(p, 'Watch an example').click(); await button(p, 'A clue, please').click();
      const [a, n] = b.numbers;
      const answer = { half: a / 2, times: a * n, add: a + n, subtract: a - n }[letter.operation];
      const clue = await p.locator('.feedback').innerText();
      if (port === PORTS[0] && !i && !k) {
        await axe(p, 'help with a letter');
        await activities(p).getByRole('button', { name: 'Today' }).click();
        await activities(p).getByRole('button', { name: 'Story' }).click();
        await expect(p.locator('.feedback')).toContainText(clue);
      }
      await group.getByRole('button', { name: String(answer), exact: true }).click();
      await button(p, 'See what happens').click(); await expect(p.getByText(b.ending, { exact: true })).toBeVisible();
      if (!k) await button(p, 'Try the other choice').click();
    }
    if (!i) await button(p, /Open the other letter/).click();
  }
  await button(p, 'Visit another island').click(); await expect(button(p, new RegExp(port.name))).toBeVisible();
  const saved = await logAndMail(p);
  expect(saved.story.postmarks).toEqual(Object.fromEntries(port.letters.map(l => [l.id, 1])));
  expect(saved.sessions).toHaveLength(0);
});

test('send news between islands, change the groups, then forward the same card again', async ({ page: p }) => {
  await openIslands(p); await button(p, 'Story').click(); await button(p, 'Open island letters').click();
  await button(p, /Bluegum tree nursery/).click(); await button(p, 'The eight-row tray').click();
  await button(p, 'See what happens').click(); await button(p, 'Send this news by post boat').click();
  await p.getByLabel('Where shall the news go?').selectOption('star');
  await button(p, 'One fewer').click();
  await expect(p.getByRole('img', { name: 'One envelope holds 2 copies.' })).toBeVisible();
  await button(p, 'One more').click();
  await button(p, 'One more').click(); await button(p, '3 in each').click(); await button(p, 'Count with me').click();
  await expect(p.getByText('3, 6, 9.', { exact: false })).toBeVisible();
  await axe(p, 'packing the post boat');
  await p.reload(); await p.getByRole('region', { name: 'What would you like to do?' }).getByRole('button', { name: /^Story/ }).click();
  await expect(p.getByLabel('Where shall the news go?')).toHaveValue('star');
  await button(p, 'Send to Star Point').click(); await expect(p.getByRole('heading', { name: 'Mail for Star Point' })).toBeVisible();
  await button(p, 'Send the news on').click(); await p.getByLabel('Where shall the news go?').selectOption('reef');
  await button(p, 'Send to Reef Island').click(); await button(p, 'Open a letter from Reef Island').click();
  await p.getByText('The postcard on the board').click();
  await expect(p.getByText(PORTS[0].letters[0].branches[1].memory)).toBeVisible();
  const saved = await logAndMail(p);
  expect(saved.story.inboxes.reef).toMatchObject({ from: 'star', to: 'reef', origin: 'nursery', packs: 3, copies: 3 });
  expect(saved.sessions).toHaveLength(0);
});

test('the daily limit leaves alternate chapter choices and island letters available', async ({ page: p }) => {
  await openIslands(p); await setSettings(p, { perDay: 1 });
  await p.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => resolve(r.result); });
    const tx = db.transaction(['events', 'kv'], 'readwrite');
    for (const action of ['start', 'finish']) tx.objectStore('events').put({ id: action, ts: Date.now(), type: 'session', session: 'complete', action });
    tx.objectStore('kv').put({ key: 'settings:story', value: { enabled: true, chapter: 3, picks: { tool: 'camera' } } });
    await new Promise(resolve => { tx.oncomplete = resolve; }); db.close();
  });
  await p.reload(); await button(p, 'Story').click();
  await expect(button(p, /Start chapter 4/)).toBeDisabled();
  await button(p, '3. Fog').click(); await button(p, /^Next/).click();
  await button(p, /A recorder/).click(); await button(p, /^Next/).click();
  await expect(p.locator('.prose').first()).toContainText(/recorder/i);
  await button(p, 'Close the chapter').click(); await button(p, 'Open island letters').click();
  const saved = await logAndMail(p);
  expect(saved.story.picks).toEqual({ tool: 'camera' }); expect(saved.sessions).toHaveLength(2);
});

test('Today lets him recount a game in his own right and save the words he picked', async ({ page: p }) => {
  await openIslands(p); await button(p, /Tell about today/).click();
  await button(p, 'A game I played').click(); await button(p, 'Back to topics').click();
  await button(p, 'A game I played').click(); await button(p, 'by myself').click(); await button(p, 'read a clue').click();
  await activities(p).getByRole('button', { name: 'Math' }).click(); await activities(p).getByRole('button', { name: 'Today' }).click();
  await button(p, 'my choice opened a new path').click(); await button(p, 'proud').click(); await button(p, 'nothing was hard').click();
  await expect(p.getByRole('list', { name: 'the game, in four parts' })).toContainText('my choice opened a new path');
  expect((await logAndMail(p)).notes).toHaveLength(0);
  await button(p, 'Save and show my grown-up').click(); await expect(p.getByText('Which choice did you make in the game?')).toBeVisible();
  const saved = await logAndMail(p); expect(saved.notes).toHaveLength(1);
  expect(saved.notes[0].text).toContain('read a clue'); expect(saved.notes[0].text).toContain('my choice opened a new path');
});

test('the sign itself can be read and chosen by keyboard in the new sail-loft passage', async ({ page: p }) => {
  await onboard(p); await button(p, 'Grown-ups').click(); await button(p, 'Content library').click();
  const passage = p.locator('details.lib-item').filter({ has: p.locator('summary').filter({ hasText: 'Three Doors at the Sail Loft' }) });
  await passage.locator('summary').click(); await passage.getByRole('button', { name: 'Try it' }).nth(1).click();
  const example = p.getByRole('dialog', { name: 'Try an item' });
  for (const name of ['TICKET DESK', 'SAIL REPAIRS', 'WAY OUT']) await expect(example.getByRole('button', { name, exact: true })).toBeVisible();
  await axe(p, 'read and choose a sail-loft sign');
  const exit = example.getByRole('button', { name: 'WAY OUT', exact: true }); await exit.focus(); await p.keyboard.press('Enter');
  await expect(example.locator('.v-sign.right').getByRole('img', { name: 'Sign: WAY OUT' })).toBeVisible();
});

test('Save stays reachable beside the activity buttons while a page scrolls', async ({ page: p }) => {
  await openIslands(p); await button(p, /Start reading/).click();
  for (const activity of ['Reading', 'Math', 'Story', 'Today']) {
    await activities(p).getByRole('button', { name: activity, exact: true }).click();
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const save = button(p, 'Save');
    await expect(save).toHaveCount(1);
    expect(await save.evaluate(el => {
      const box = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2));
    })).toBe(true);
    await save.click(); await expect(p.getByRole('dialog', { name: 'Save' })).toBeVisible();
    await p.keyboard.press('Escape');
  }
});

test('keyboard focus stays on screen when entering a lesson or a long island menu', async ({ page: p }) => {
  await openIslands(p);
  const visibleFocus = async () => {
    await expect.poll(() => p.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return false;
      const r = el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
    })).toBe(true);
  };
  for (const name of ['Comfort settings', /Flight kit/]) {
    await button(p, name).press('Enter');
    await expect(p.getByRole('dialog')).toBeVisible();
    await expect(button(p, 'Done')).toBeFocused();
    await visibleFocus();
    await p.keyboard.press('Escape');
    await expect(p.getByRole('dialog')).not.toBeVisible();
  }
  await button(p, /Start reading/).press('Enter');
  await expect(button(p, /Let's go/)).toBeVisible();
  await visibleFocus();
  await activities(p).getByRole('button', { name: 'Story' }).press('Enter');
  await expect(button(p, 'Start chapter 1')).toBeVisible();
  await visibleFocus();
});

test('large text leaves the Reading plan usable on a narrow phone and in landscape', async ({ page: p }, info) => {
  await openIslands(p);
  await setSettings(p, { size: 4, font: 'lexend', spacing: 'wide' });
  await p.reload();
  await button(p, /Start reading/).click();
  const start = button(p, /Let's go/);
  const phone = info.project.use.hasTouch;
  for (const [width, height] of [[320, 568], [844, 390]]) {
    await p.setViewportSize({ width, height });
    if (phone) await start.tap({ trial: true, timeout: 5000 });
    else await start.click({ trial: true, timeout: 5000 });
    await expect(start).toBeInViewport();
    await expect(button(p, 'Save')).toBeInViewport();
  }
  if (phone) await start.tap(); else await start.click();
  await expect(button(p, /Story Woods/)).toBeVisible();
});
