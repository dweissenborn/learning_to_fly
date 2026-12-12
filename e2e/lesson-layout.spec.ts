import { expect, test, type Locator } from '@playwright/test';
import { onboard, quiet, resumeWarmup, setSettings, visibleFeedback } from './helpers';

test.beforeEach(quiet);

async function checkBadge(card: Locator, step: number) {
  const number = card.locator('.stepn');
  await expect(number).toHaveText(String(step));
  expect(await number.evaluate(el => {
    const badge = el.getBoundingClientRect();
    const card = el.closest('button')!.getBoundingClientRect();
    return badge.top >= card.top && badge.right <= card.right && badge.bottom <= card.bottom && badge.left >= card.left;
  }), `Step ${step} stays on its own object`).toBe(true);
}

test('Cleaning the Flute keeps the title readable and both steps on their chosen objects', async ({ page, isMobile, hasTouch }) => {
  await onboard(page);
  await setSettings(page, { pictures: true, theme: isMobile ? 'dark' : 'light' });
  await resumeWarmup(page, 'f2-i68');
  const passage = page.getByRole('article', { name: 'Cleaning the Flute' });
  await expect(passage.getByRole('button', { name: 'Read to me' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const scene = page.getByRole('group', { name: 'Scene' });
  const rod = scene.getByRole('button', { name: 'Cleaning rod and cloth' });
  const fluteCase = scene.getByRole('button', { name: 'Flute case' });
  await expect(scene.locator('.semoji svg')).toHaveCount(3);
  const sizes = isMobile ? [page.viewportSize()!] : [{ width: 1366, height: 680 }, { width: 1280, height: 680 }, { width: 1093, height: 614 }];
  for (const size of sizes) {
    await page.setViewportSize(size);
    const lines = await passage.locator('.passage-head > span, .passage-head h3, .passage-head .lbl').evaluateAll(els =>
      els.map(el => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight))));
    expect(lines, `Symbol, title and read button at ${size.width}px`).toEqual([1, 1, 1]);
    if (!isMobile) {
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
      const choices = scene.getByRole('button');
      await expect(choices).toHaveCount(3);
      for (const choice of await choices.all()) await expect(choice).toBeInViewport({ ratio: 1 });
    }
  }

  const press = (button: Locator) => hasTouch ? button.tap() : button.click();
  await press(rod);
  await checkBadge(rod, 1);
  await expect(rod.locator('.stepn')).toBeInViewport({ ratio: 1 });
  await press(page.getByRole('button', { name: 'Help', exact: true }));
  await visibleFeedback(page, 'lit up');
  await setSettings(page, { pictures: false });
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Carry on where I was/ }).click();
  await checkBadge(rod, 1);
  await expect(scene.locator('.semoji')).toHaveCount(0);
  await visibleFeedback(page, 'lit up');
  await press(fluteCase);
  await checkBadge(fluteCase, 2);
  await expect(page.getByRole('button', { name: 'Next' })).toBeEnabled();
});

test('the library exit is the middle door in the picture, speech, clue and choices', async ({ page }) => {
  await onboard(page);
  // The words on a sign are the actual question, even with picture support off.
  await setSettings(page, { pictures: false });
  await resumeWarmup(page, 'f1-i00');
  const passage = page.getByRole('article', { name: 'Doors at the Library' });
  const order = [/STAFF ONLY/, /EXIT/, /RESTROOMS/];
  await expect(passage.locator('.v-sign')).toHaveText(order);
  const doors = page.getByRole('group', { name: 'Scene' }).getByRole('button');
  await expect(doors).toHaveText(order);
  await expect(doors.nth(1)).toHaveAccessibleName(/Middle door.*EXIT/);
  const spoken = await page.evaluateHandle(() => {
    const lines: string[] = [];
    speechSynthesis.speak = utterance => { lines.push(utterance.text); };
    return lines;
  });
  await passage.getByRole('button', { name: 'Read to me' }).click();
  expect((await spoken.jsonValue()).join(' ')).toMatch(/STAFF ONLY.*EXIT.*RESTROOMS/);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(passage.locator('.v-sign.hl')).toContainText('EXIT');
  await doors.nth(1).click();
  await expect(page.locator('.feedback')).toContainText('Sam uses the middle door');
});

test('the platform change sign shows the destination on the page', async ({ page }) => {
  await onboard(page);
  await resumeWarmup(page, 'f1-i90');
  // The spoken label used to include PLATFORM 3 while the visible sign ended at FROM.
  const notice = page.getByRole('article', { name: 'Platform Change' })
    .getByText('TODAY: PLATFORM 2 TRAINS LEAVE FROM PLATFORM 3');
  await expect(notice).toBeVisible();
  await notice.scrollIntoViewIfNeeded();
  await expect(notice).toBeInViewport({ ratio: 1 });
  expect(await notice.evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});
