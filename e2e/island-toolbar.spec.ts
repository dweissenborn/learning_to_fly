import { expect, test } from '@playwright/test';
import { onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);

test('nine visited islands keep the animal, arcade and all four lessons in reach', async ({ page, hasTouch }) => {
  await onboard(page);
  await page.getByRole('button', { name: 'Grown-ups' }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByText('Math: fractions, and the skills under them').click();
  await page.getByText('Story: a chapter book with choices').click();
  await page.getByRole('button', { name: 'Back to the island' }).click();
  await setSettings(page, {
    motion: 'off', lastModule: 'reading',
    islandsSeen: { gull: 5, reef: 10, airfield: 15, australia: 25, cape: 10, rail: 15, fossil: 20, star: 25 },
  });
  if (!hasTouch) await page.setViewportSize({ width: 1093, height: 544 });
  await page.reload();
  const islands = page.getByRole('group', { name: 'Your islands' }).getByRole('button');
  const lessons = page.getByRole('region', { name: 'What would you like to do?' }).getByRole('button');
  const arcade = page.getByRole('button', { name: 'Pixel arcade', exact: true });
  await expect(islands).toHaveCount(9);
  await expect(lessons).toHaveCount(4);
  await page.evaluate(() => document.fonts.ready);
  for (const island of await islands.all()) {
    await expect(island).toBeInViewport({ ratio: 1 });
    if (hasTouch) await island.tap();
    else await island.press('Enter');
    await expect(island).toHaveAttribute('aria-pressed', 'true');
    for (const control of [arcade, page.getByRole('button', { name: /^Meet / }), ...await lessons.all()]) {
      await expect(control).toBeInViewport({ ratio: 1 });
    }
  }
});
