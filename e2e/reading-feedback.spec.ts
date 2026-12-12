import { expect, test, type Locator } from '@playwright/test';
import { onboard, quiet, resumeWarmup, setSettings, visibleFeedback } from './helpers';

test.beforeEach(quiet);

function press(button: Locator, touch: boolean) {
  return touch ? button.tap() : button.click();
}

// Playwright auto-scrolls before a tap. Test that the child can find the
// button, or the first line of the clue, before Playwright helps.
async function inReach(target: Locator) {
  await expect.poll(() => target.evaluate(el => {
    const first = el.getClientRects()[0];
    if (!first) return false;
    const x = Math.max(0, first.left) + (Math.min(innerWidth, first.right) - Math.max(0, first.left)) / 2;
    return el.contains(document.elementFromPoint(x, first.top + first.height / 2));
  })).toBe(true);
}

test('a long passage and a ticket have a direct route from Help to the clue and back', async ({ page, hasTouch }) => {
  await page.setViewportSize(hasTouch ? { width: 390, height: 844 } : { width: 1093, height: 544 });
  await onboard(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  for (const [id, answer] of [['n4-i144', 'the skater from Gull Point'], ['f4-i102', /^Train at 3:30 PM/]] as const) {
    await resumeWarmup(page, id);
    await press(button('Help'), hasTouch);
    await visibleFeedback(page, 'lit up');
    await inReach(button('See the clue'));
    await press(button('See the clue'), hasTouch);
    await inReach(page.locator('.passage .hl').first());
    await inReach(button('Back to answers'));
    if (hasTouch) await button('Back to answers').tap();
    else await page.keyboard.press('Enter');
    await inReach(button(answer));
    await expect(page.locator('.feedback')).toContainText('lit up');
    await press(button(answer), hasTouch);
    await expect(button('Next')).toBeFocused();
    await inReach(button('Next'));
    await press(button('Next'), hasTouch);
    await expect(page.getByText('Warm up · 5 of 6')).toBeVisible();
  }
});

test('landscape and a laptop at double zoom keep the way back from a clue in reach', async ({ page, hasTouch }) => {
  await onboard(page);
  await page.setViewportSize(hasTouch ? { width: 568, height: 320 } : { width: 683, height: 340 });
  if (hasTouch) await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide' });
  await resumeWarmup(page, 'f2-i68');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await press(button('Cleaning rod and cloth'), hasTouch);
  await press(button('Help'), hasTouch);
  await inReach(button('See the clue'));
  await press(button('See the clue'), hasTouch);
  await inReach(page.locator('.passage .hl').first());
  await inReach(button('Back to answers'));
  if (hasTouch) await button('Back to answers').tap();
  else await page.keyboard.press('Enter');
  await inReach(button('Flute case'));
  await press(button('Flute case'), hasTouch);
  await inReach(button('Next'));
  await press(button('Next'), hasTouch);
  await expect(page.getByText('Warm up · 5 of 6')).toBeVisible();
});

test('Maya shows the retry clue and the explanation above the toolbar', async ({ page, hasTouch }) => {
  await onboard(page);
  await setSettings(page, { pictures: true });
  await resumeWarmup(page, 'n1-i57');
  const maya = page.getByRole('button', { name: 'Maya', exact: true });
  const mom = page.getByRole('button', { name: 'Her mom', exact: true });
  await press(maya, hasTouch);
  await visibleFeedback(page, 'lit up');
  await press(mom, hasTouch);
  await visibleFeedback(page, 'clapped from the kitchen');
});

test('a single-column Bus Station question comes before the signs he can tap', async ({ page, hasTouch }) => {
  await page.setViewportSize(hasTouch ? { width: 320, height: 568 } : { width: 844, height: 390 });
  await onboard(page);
  await setSettings(page, { pictures: false });
  await resumeWarmup(page, 'f1-i08');
  const prompt = page.getByText(/First, Sam and Grandma Rose need tickets/);
  const firstSign = page.getByRole('button', { name: 'ELEVATOR' });
  await expect(prompt).toBeVisible();
  await expect(firstSign).toBeVisible();
  const question = (await prompt.boundingBox())!;
  expect(question.y + question.height).toBeLessThanOrEqual((await firstSign.boundingBox())!.y);
  const tickets = page.getByRole('button', { name: 'TICKETS' });
  await press(tickets, hasTouch);
  await visibleFeedback(page, 'The TICKETS sign');
});

test('sorting a sign reveals both destinations then returns to the next card', async ({ page, hasTouch }) => {
  await onboard(page);
  await resumeWarmup(page, 'f1-i10');
  const cards = page.getByRole('grid', { name: 'Cards to sort' });
  await press(cards.getByRole('row', { name: 'STOP', exact: true }), hasTouch);
  const stop = 'Tells you to stop or keep out';
  const destination = page.getByRole('button', { name: stop, exact: true });
  await expect(destination).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('button', { name: 'Tells you where to go', exact: true })).toBeInViewport({ ratio: 1 });
  await press(destination, hasTouch);
  await expect(page.getByRole('region', { name: stop }).getByRole('row', { name: 'STOP' })).toBeVisible();
  await expect(cards.getByRole('row')).toHaveCount(5);
  await expect(cards.getByRole('row').first()).toBeInViewport({ ratio: 1 });
});

test('the phone timetable reveals the last shuttle stop and returns to the first', async ({ page, hasTouch }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await onboard(page);
  await resumeWarmup(page, 'f3-i161');
  const right = page.getByRole('button', { name: 'Show columns to the right' });
  const left = page.getByRole('button', { name: 'Show columns to the left' });
  const table = page.getByRole('table', { name: 'Park Shuttle: Summer Weekends' });
  await expect(left).toBeDisabled();
  await press(right, hasTouch);
  await expect(right).toBeDisabled();
  await expect(table.getByRole('columnheader', { name: 'Summit Trailhead' })).toBeInViewport({ ratio: 1 });
  await press(left, hasTouch);
  await expect(left).toBeDisabled();
  await expect(table.getByRole('columnheader', { name: 'Shuttle' })).toBeInViewport({ ratio: 1 });
});

for (const layout of ['portrait', 'landscape']) {
  test(`large print in ${layout} keeps each shuttle stop with its highlighted time`, async ({ page, hasTouch }) => {
    await onboard(page);
    await page.setViewportSize(layout === 'portrait' ? { width: 320, height: 568 }
      : hasTouch ? { width: 568, height: 320 } : { width: 683, height: 340 });
    await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide' });
    await resumeWarmup(page, 'f3-i161');
    await press(page.getByRole('button', { name: 'Help' }), hasTouch);
    await press(page.getByRole('button', { name: 'See the clue' }), hasTouch);
    const table = page.getByRole('table', { name: 'Park Shuttle: Summer Weekends' });
    const headings = table.getByRole('columnheader');
    const times = table.locator('tr.hl').first().getByRole('cell');
    const right = page.getByRole('button', { name: 'Show columns to the right' });
    await expect(headings).toHaveCount(5);
    for (const [i, heading] of (await headings.all()).entries()) {
      const cutOff = await heading.evaluate(el => el.getBoundingClientRect().right > el.closest('.table-wrap')!.getBoundingClientRect().right + 1);
      if (cutOff) {
        await inReach(right);
        await press(right, hasTouch);
      }
      await expect(heading).toBeInViewport({ ratio: 0.99 });
      await expect(times.nth(i)).toBeInViewport({ ratio: 0.99 });
      await inReach(times.nth(i));
    }
  });
}

test('the club email address stays inside the passage at the largest reading size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await onboard(page);
  await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide' });
  await resumeWarmup(page, 'f5-i28');
  const paragraph = page.locator('.prose').filter({ hasText: 'trains@example.com' });
  await expect(paragraph).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await paragraph.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('long answers fit next to or below their pictures at the largest reading size', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await onboard(page);
  await setSettings(page, { size: 4, font: 'lexend', spacing: 'wide', pictures: true });
  await resumeWarmup(page, 'p1-i47');
  const answer = page.getByRole('button', { name: 'disappointment' });
  await expect(answer).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const box = await answer.boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(320);
  expect(await answer.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});
