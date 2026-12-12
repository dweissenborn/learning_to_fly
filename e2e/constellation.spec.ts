import { test, expect, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const btn = (p: Page, name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' });
async function unlock(page: Page) {
  await btn(page, 'Fly the mail').click();
  await expect(btn(page, 'Follow the stars')).toHaveCount(0);
  await btn(page, 'Save').click();
  await btn(page, 'Done').click();
  for (const [name, n] of [['Lighthouse',3], ['Treehouse',3], ['Dock',4], ['Star dome',2]] as const) {
    for (let i = 0; i < n; i++) await btn(page, 'Add one').click();
    await btn(page, name).click();
    if (name !== 'Star dome') await btn(page, 'Next letter').click();
  }
  await btn(page, 'Follow the stars').click();
}
async function land(page: Page, n: number) {
  const slider = page.getByRole('slider', { name: 'Landing light' });
  await slider.focus();
  await slider.press('Home');
  for (let i = 0; i < n; i++) await slider.press('ArrowRight');
  await btn(page, 'Fly to light ' + n).click();
  await expect(page.getByText('★ Landed')).toBeVisible();
}

test('the comet leads to Pip, an island and three independently saved animal flights', async ({ page }) => {
  test.setTimeout(90000);
  await onboard(page);
  await unlock(page);
  await axe(page, 'star clue');
  await btn(page, 'A boat').click();
  await expect(page.getByRole('status')).toContainText('tail');
  await btn(page, 'A whale').click();
  await btn(page, 'Fly to light 2').click();
  await expect(page.getByText(/Try going right/)).toBeInViewport();
  await btn(page, 'Count with me').click();
  await expect(page.getByText(/Right to 3, 4, 5/)).toBeVisible();
  await btn(page, 'Forward one light').click();
  await btn(page, 'Today').click();
  await btn(page, 'My island').click();
  await page.reload();
  await btn(page, 'Continue night flight').click();
  await expect(page.getByRole('slider')).toHaveValue('3');
  await btn(page, 'Save').click();
  const panel = page.getByRole('dialog', { name: 'Save' });
  await expect(panel).toContainText('This device only');
  await btn(page, 'Save my progress').click();
  await expect(panel.getByRole('status')).toContainText('on this device');
  await btn(page, 'Done').click();
  await expect(page.getByRole('slider')).toHaveValue('3');
  await expect(btn(page, 'Hide counting')).toBeVisible();
  await axe(page, 'star chart');
  await land(page, 5);
  await btn(page, 'Find Mum').click();
  await btn(page, 'An arch').click();
  await land(page, 6);
  await btn(page, 'Explore the island').click();
  await axe(page, 'Whalesong Island');
  await btn(page, /Moth/).click();
  await btn(page, 'A flower').click();
  await btn(page, 'Back one light').click();
  await btn(page, 'Back to Whalesong Island').click();
  await btn(page, /Puffin/).click();
  await btn(page, 'A bell').click();
  await land(page, 7);
  await btn(page, 'Visit another friend').click();
  await btn(page, /Moth/).click();
  await expect(page.getByRole('slider')).toHaveValue('9');
  await land(page, 7);
  await btn(page, 'Visit another friend').click();
  await btn(page, /Otter/).click();
  await btn(page, 'A boat').click();
  await land(page, 5);
  await btn(page, 'See what changed').click();
  await page.reload();
  await btn(page, 'Visit Whalesong Island').click();
  await expect(page.locator('[data-gift]')).toHaveCount(3);
  await btn(page, 'Sing with Pip').click();
  await expect(page.locator('.singers button')).toHaveCount(5);
  for (const voice of ['Pip', 'Mum', 'Pip', 'Otter']) await btn(page, voice).click();
  await btn(page, 'Undo last beat').click();
  await btn(page, 'Moth').click();
  await btn(page, 'Play my song').click();
  await expect(page.locator('.beat-caption')).toContainText('Beat 2');
  await btn(page, 'Stop song').click();
  await btn(page, /Back to Whalesong Island/).click();
  await btn(page, 'Sing with Pip').click();
  await expect(page.getByText('4 of 8 beats')).toBeVisible();
  await axe(page, 'Whalesong animal band');
  await btn(page, /Back to Whalesong Island/).click();
  await btn(page, /Fly the mail/).click();
  await expect(btn(page, 'Fly at night')).toBeVisible();
  await expect(page.getByText('★ 4 of 4 places')).toBeVisible();
});

test('existing flight bookmark opens without replay, large type and motion off work throughout', async ({ page }) => {
  await onboard(page);
  await setSettings(page, { motion: 'off', pictures: false, theme: 'contrast', size: 4 });
  await page.evaluate(async () => {
    const req = indexedDB.open('wayfinder');
    await new Promise<void>(resolve => { req.onsuccess = () => resolve(); });
    const db = req.result;
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ key: 'bookmark:airmail', value: { page: '', ts: Date.now(),
      fields: { hint: 'Try another stop.', mail: { next: 4, packed: 3, here: 'story', delivered: false,
        stamps: ['reading','today','story','math'] } } } });
    await new Promise<void>(resolve => { tx.oncomplete = () => resolve(); });
    db.close();
  });
  await page.reload();
  await btn(page, 'Follow the stars').click();
  await expect(page.locator('.sky-choice svg')).toHaveCount(0);
  await btn(page, 'A whale').click();
  await btn(page, 'Count with me').click();
  await expect(page.locator('main')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await land(page, 5);
  await expect(btn(page, 'Replay flight')).toHaveCount(0);
  expect(await page.locator('main').evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await btn(page, /Fly the mail/).click();
  await expect(page.getByText('3 flags')).toBeVisible();
  await expect(page.getByRole('status')).toContainText('Try another stop.');
});

test('another tab sees earned stamps and closing on delivery keeps the last change', async ({ page, context }) => {
  await onboard(page);
  await btn(page, 'Fly the mail').click();
  const other = await context.newPage();
  await other.goto('/');
  await btn(other, 'Fly the mail').click();
  for (let i = 0; i < 3; i++) await btn(page, 'Add one').click();
  await btn(page, 'Lighthouse').click();
  await page.close();
  await expect(btn(other, 'Next letter')).toBeVisible();
  await other.reload();
  await btn(other, 'Fly the mail').click();
  await expect(btn(other, 'Next letter')).toBeVisible();
});

test('a game file restores a real Reading question and stars, preserving later work on reimport', async ({ page, browser }) => {
  test.setTimeout(90000);
  const data = async (p: Page) => {
    await btn(p, 'Grown-ups').click();
    await btn(p, 'Data and report').click();
  };
  await onboard(page);
  await unlock(page);
  await btn(page, 'A whale').click();
  await btn(page, 'Forward one light').click();
  await btn(page, 'Reading').click();
  await btn(page, /Let's go/).click();
  await btn(page, /Harbor Town/).click();
  const prompt = await page.locator('.prompt > span').last().innerText();
  await page.locator('main .opt, main .sobj, main .vrow[role="button"]').first().click();
  const feedback = await page.locator('.lesson .feedback').innerText();
  await btn(page, 'My island').click();
  await data(page);
  const [download] = await Promise.all([page.waitForEvent('download'), btn(page, 'Download game backup').click()]);
  const path = await download.path();

  const copy = await browser.newContext();
  try {
    const other = await copy.newPage();
    await quiet({ page: other });
    await onboard(other);
    // A completed lesson can leave both its flight and its last answer behind.
    await other.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const r = indexedDB.open('wayfinder'); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error);
      });
      const tx = db.transaction(['kv', 'events'], 'readwrite');
      const session = { type: 'session', session: 'old' };
      tx.objectStore('events').put({ ...session, id: 'old-start', action: 'start', ts: Date.now() - 60000, strand: 'functional', skill: 'F1' });
      tx.objectStore('events').put({ ...session, id: 'old-finish', action: 'finish', ts: Date.now() - 1000 });
      tx.objectStore('kv').put({ key: 'flight', value: { sid: 'old' } });
      tx.objectStore('kv').put({ key: 'bookmark:reading-answer', value: { page: 'oldwarmup0', ts: Date.now(), fields: { 'Tap.pick': 0 } } });
      await new Promise<void>((resolve, reject) => { tx.oncomplete = () => resolve(); tx.onabort = () => reject(tx.error); });
      db.close();
    });
    const restore = async () => {
      await data(other);
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(path);
      await btn(other, 'Import for Tester').click();
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
    };
    await restore();
    await btn(other, 'Continue night flight').click();
    await expect(other.getByRole('slider')).toHaveValue('3');
    await btn(other, 'Forward one light').click();
    await btn(other, 'Reading').click();
    await btn(other, /Carry on where I was/).click();
    await expect(other.locator('.prompt > span').last()).toHaveText(prompt);
    await expect(other.locator('.lesson .feedback')).toHaveText(feedback, { useInnerText: true });
    await btn(other, 'My island').click();
    await restore();
    await btn(other, 'Continue night flight').click();
    await expect(other.getByRole('slider')).toHaveValue('4');
  } finally { await copy.close(); }
});
