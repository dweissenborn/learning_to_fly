import { expect, test, type Page } from '@playwright/test';
import { holdBookmarkWrites, onboard, quiet, resumeWarmup, visibleFeedback } from './helpers';

test.beforeEach(quiet);
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
const cards = (page: Page) => page.getByRole('grid', { name: 'Cards to sort' }).getByRole('row');
const pending = (page: Page, subject: 'reading' | 'math') =>
  page.evaluate(s => localStorage.getItem('ltf.pending.wayfinder.bookmark:' + s + '-answer'), subject);

async function resume(page: Page) {
  await page.reload();
  await button(page, /Start reading/).click();
  await button(page, /Carry on where I was/).click();
}

async function data(page: Page) {
  await button(page, 'Grown-ups').click();
  await button(page, 'Data and report').click();
}

for (const [lesson, id] of [['story map', 'n1-i00'], ['sign sort', 'f1-i10']]) {
  test(lesson + ' gives one example for Help, even after a detour and a reload', async ({ page }) => {
    await onboard(page);
    await resumeWarmup(page, id);
    await button(page, 'Help').click();
    await button(page, 'Help').click();
    async function checkExample() {
      if (lesson === 'story map') {
        await expect(button(page, 'Leo')).toHaveAttribute('aria-pressed', 'true');
        await expect(button(page, 'the skate park')).toHaveAttribute('aria-pressed', 'false');
      } else await expect(cards(page)).toHaveCount(5);
    }
    await checkExample();
    await button(page, 'Today').click();
    await button(page, 'Reading').click();
    await button(page, /Carry on where I was/).click();
    await checkExample();
    await resume(page);
    await checkExample();
  });

  test(lesson + ' keeps unfinished choices when the last one is saved first', async ({ page, browser }) => {
    await onboard(page);
    await resumeWarmup(page, id);
    if (lesson === 'story map') await button(page, 'Saturday morning').click();
    else {
      await page.getByRole('row', { name: 'EXIT', exact: true }).click();
      await button(page, 'Tells you where to go').click();
    }
    await expect(button(page, 'Check')).toBeDisabled();
    await button(page, 'My island').click();
    await data(page);
    const [file] = await Promise.all([page.waitForEvent('download'), button(page, 'Download game backup').click()]);
    const other = await browser.newPage();
    try {
      await quiet({ page: other });
      await onboard(other);
      for (let i = 0; i < 2; i++) {
        await data(other);
        await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
        await button(other, 'Import for Tester').click();
        await expect(other.getByText(/Restored missing progress/)).toBeVisible();
        await resume(other);
        if (lesson === 'story map') await expect(button(other, 'Saturday morning')).toHaveAttribute('aria-pressed', 'true');
        else {
          const placed = other.getByRole('region', { name: 'Tells you where to go' });
          await expect(placed.getByRole('row', { name: 'EXIT' })).toBeVisible();
          await expect(cards(other)).toHaveCount(5);
        }
        await expect(button(other, 'Check')).toBeDisabled();
        await button(other, 'My island').click();
      }
    } finally { await other.close(); }
  });
}

test('an independent answer stays independent while Next is waiting, including after a reload', async ({ page }) => {
  await onboard(page);
  await resumeWarmup(page, 'f2-i68');
  const ask = button(page, "I'm not sure");
  await button(page, 'Cleaning rod and cloth').click();
  await expect(ask).toBeEnabled();
  await button(page, 'Flute case').click();
  await expect(ask).toBeDisabled();
  await expect(button(page, 'Help')).toBeDisabled();
  await resume(page);
  await expect(ask).toBeDisabled();
  await button(page, 'Next').click();
  await expect(ask).toBeEnabled();
  await expect(button(page, 'Help')).toBeEnabled();
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>(resolve => {
      const r = indexedDB.open('wayfinder');
      r.onsuccess = () => resolve(r.result);
    });
    const answers = db.transaction('events').objectStore('events').index('type').getAll('answer');
    db.close();
    return new Promise(resolve => { answers.onsuccess = () => resolve(answers.result); });
  })).toEqual([expect.objectContaining({ item: 'f2-i68', correct: true, hint: 0, tries: 1 })]);
});

test('Cleaning the Flute keeps the first step if a reload interrupts the write', async ({ page, hasTouch }) => {
  await onboard(page);
  await resumeWarmup(page, 'f2-i68');
  await button(page, 'Help').click();
  await visibleFeedback(page, 'lit up');
  await holdBookmarkWrites(page);
  const rod = button(page, 'Cleaning rod and cloth');
  if (hasTouch) await rod.tap();
  else await rod.click();
  await expect(rod.locator('.stepn')).toHaveText('1');
  expect(await pending(page, 'reading')).not.toBeNull();
  await resume(page);
  await expect(rod.locator('.stepn')).toHaveText('1');
  await expect(page.locator('.feedback')).toContainText('lit up');
  await expect.poll(() => pending(page, 'reading')).toBeNull();
  await button(page, 'Flute case').click();
  await expect(button(page, 'Next')).toBeEnabled();
});

test('the temporary Reading copy leaves private writing in the lesson database', async ({ page }) => {
  await onboard(page);
  await resumeWarmup(page, 'p1-i04');
  await button(page, 'lonely').click();
  await button(page, 'she sat at the end of the table by herself').click();
  await button(page, 'Done').click();
  const note = page.getByRole('textbox', { name: /Add your own words/ });
  await note.fill('Synthetic draft');
  await holdBookmarkWrites(page);
  await note.fill('Synthetic edit');
  const copy = await pending(page, 'reading');
  expect(copy).not.toBeNull();
  expect(copy).not.toMatch(/ItemView\.note|Synthetic/);
  await resume(page);
  await expect(note).toHaveValue('Synthetic draft');
  await expect.poll(() => pending(page, 'reading')).toBeNull();
});

test('Math keeps both numbers and the active keypad box if a reload interrupts the write', async ({ page, hasTouch }) => {
  await onboard(page);
  await button(page, 'Grown-ups').click();
  await button(page, 'Settings').click();
  await page.getByText('Math: fractions, and the skills under them').click();
  await page.getByRole('group', { name: 'What he already knows' }).getByText('Division with remainders').click();
  await button(page, /Back to/).first().click();
  const math = page.getByRole('region', { name: 'What would you like to do?' }).getByRole('button', { name: /Math/ });
  await math.click();
  await button(page, "Let's go").click();
  const prompt = await page.locator('.math-prompt').innerText();
  await holdBookmarkWrites(page);
  for (const key of ['4', 'Next box', '2']) {
    if (hasTouch) await button(page, key).tap();
    else await button(page, key).click();
  }
  await expect(button(page, 'Remainder: 2')).toHaveAttribute('aria-pressed', 'true');
  expect(await pending(page, 'math')).not.toBeNull();
  await page.reload();
  await math.click();
  await expect(page.locator('.math-prompt')).toHaveText(prompt);
  await expect(button(page, 'Answer: 4')).toBeVisible();
  await expect(button(page, 'Remainder: 2')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(() => pending(page, 'math')).toBeNull();
});
