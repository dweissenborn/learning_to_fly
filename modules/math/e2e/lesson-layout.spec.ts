import { test, expect, type Page } from '@playwright/test';
import { onboard, quiet, setSettings } from '../../../e2e/helpers';

test.beforeEach(quiet);

// An element inside the viewport can still be underneath the sticky navigation.
async function visibleProblem(page: Page) {
  await expect(page.getByRole('button', { name: 'Next box' })).toBeVisible();
  await expect.poll(() => page.locator('.math-prompt, .keypad button').evaluateAll(els =>
    els.filter(el => {
      const r = el.getBoundingClientRect();
      return r.top < 0 || r.bottom > innerHeight ||
        !el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
    }).map(el => el.getAttribute('aria-label') || el.textContent),
  )).toEqual([]);
}

test('the question, remainder arrow and Check stay together, including after Next', async ({ page, isMobile }) => {
  await onboard(page);
  const button = (name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });
  await button('Grown-ups').click();
  await button('Settings').click();
  await page.getByText('Math: fractions, and the skills under them').click();
  await page.getByRole('group', { name: 'What he already knows' }).getByText('Division with remainders').click();
  await button(/Back to/).first().click();
  await page.getByRole('region', { name: 'What would you like to do?' }).getByRole('button', { name: /Math/ }).click();
  if (!isMobile) await page.setViewportSize({ width: 1366, height: 670 });
  await button("Let's go").click();
  await visibleProblem(page);
  if (!isMobile) await page.setViewportSize({ width: 1093, height: 614 });
  await visibleProblem(page);
  const [n,d] = (await page.locator('.math-prompt').innerText()).match(/\d+/g)!.map(Number);
  for (const digit of String(Math.floor(n / d))) await button(digit).click();
  await button('Next box').click();
  await expect(button(/^Remainder:/)).toHaveAttribute('aria-pressed', 'true');
  await button(String(n % d)).click();
  await button('Check').click();
  await expect(page.getByText('Got it. On to the next one.')).toBeInViewport({ ratio: 1 });
  await expect(button('Next')).toBeFocused();
  await button('Next').click();
  await expect(page.getByText(/problem 2 of 2/)).toBeVisible();
  await visibleProblem(page);
  await setSettings(page, { size: 4, spacing: 'wide', font: 'lexend' });
  await page.reload();
  await page.getByRole('region', { name: 'What would you like to do?' }).getByRole('button', { name: /Math/ }).click();
  await expect(button('Next box')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
});
