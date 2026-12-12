// Helpers every e2e spec shares: the app's own (e2e/) and each module's (modules/*/e2e/).
import { expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';
import type { Item } from '@wayfinder/schema';
import type { Flight } from '../apps/web/src/Session';

/** No speech during tests. */
export async function quiet({ page }: { page: Page }) {
  await page.addInitScript(() => { if (window.speechSynthesis) window.speechSynthesis.speak = () => {}; });
}

// WCAG 2.2 AA is the plan's baseline: accessibility regressions fail the build.
export async function axe(page: Page, where: string) {
  await page.waitForTimeout(400); // let colour transitions settle before measuring contrast
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map((v) => `${where}: ${v.id} (${v.nodes.length}) ${v.nodes.map((n) => n.html.slice(0, 120) + " :: " + (n.failureSummary ?? "").replace(/\s+/g, " ").slice(0, 160)).join(" || ")}`)).toEqual([]);
}

export async function onboard(page: Page) {
  await page.goto('/');
  await page.getByLabel("The learner's nickname").fill('Tester');
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: /Rook/ }).click();
  await page.getByRole('button', { name: /it is/ }).click();
  await page.getByRole('button', { name: 'Space', exact: true }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Next' }).click();
  await page.getByRole('button', { name: 'Skip, start at step 1' }).click();
  await page.getByRole('button', { name: /Go to my island/ }).click();
  await expect(page.getByRole('button', { name: /Start reading/ })).toBeVisible();
  // LTF-20: a new learner's forks are checked once on the first screen; tests that seed sessions need that saved first.
  await expect.poll(() => page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const row = await new Promise<{ value?: { forksSeen?: string[] } } | undefined>((res) => { const g = db.transaction('kv').objectStore('kv').get('settings'); g.onsuccess = () => res(g.result); });
    db.close();
    return row?.value?.forksSeen ?? [];
  })).toContain('gull');
  await setSettings(page, { guessCheck: false });
  await page.reload(); // the app reads settings through Dexie, which does not see a write made straight to IndexedDB
  await expect(page.getByRole('button', { name: /Start reading/ })).toBeVisible();
}

export async function setSettings(page: Page, patch: Record<string, unknown>) {
  await page.evaluate(async (patch) => {
    const db = await new Promise<IDBDatabase>((res, rej) => { const r = indexedDB.open('wayfinder'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const st = db.transaction('kv', 'readwrite').objectStore('kv');
    const g = st.get('settings');
    await new Promise((r) => { g.onsuccess = () => { g.result.value = { ...g.result.value, ...patch }; st.put(g.result).onsuccess = r; }; });
    db.close();
  }, patch);
}

/** Resume a real bank question as Warm up 4 of 6 in an onboarded test profile. */
export async function resumeWarmup(page: Page, id: string) {
  const bank = id.split('-')[0].toUpperCase();
  const items: Item[] = JSON.parse(readFileSync(`content/bank/${bank}.json`, 'utf8')).items;
  const item = items.find(i => i.id === id);
  if (!item) throw new Error(`Unknown warm-up item ${id}`);
  const warmup = items.filter(i => i !== item).slice(0, 5);
  warmup.splice(3, 0, item);
  await page.evaluate(async warmup => {
    const flight: Flight = {
      sid: 'test-' + warmup[3].id, ts: Date.now(), elapsed: 0, mode: 'lesson', step: 'warmup', idx: 3, watchStep: 0, wordDone: true,
      plan: { strand: 'functional', skill: 'F1', level: 1, skipWatch: true, skipTogether: false, newSkill: false,
        review: [warmup[3].skill], warmup, together: [], yourturn: [], express: [] },
      before: { mastered: new Set(), opened: false, finished: 0 }, checkItems: [], done: [], asked: [],
    };
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const r = indexedDB.open('wayfinder');
      r.onsuccess = () => resolve(r.result);
      r.onerror = () => reject(r.error);
    });
    const tx = db.transaction('kv', 'readwrite');
    tx.objectStore('kv').put({ key: 'flight', value: flight });
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(tx.error);
    });
    db.close();
  }, warmup);
  await page.reload();
  await page.getByRole('button', { name: /Start reading/ }).click();
  await page.getByRole('button', { name: /Carry on where I was/ }).click();
  await expect(page.getByText('Warm up · 4 of 6')).toBeVisible();
}

export async function holdBookmarkWrites(page: Page) {
  // Hold the bookmark store until the document goes away. This reproduces
  // a reload on the last frame without depending on the speed of the disk.
  await page.evaluate(() => new Promise<void>((resolve, reject) => {
    const open = indexedDB.open('wayfinder');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction('kv','readwrite');
      const kv = tx.objectStore('kv');
      const end = performance.now() + 10000;
      function hold() {
        kv.get('settings').onsuccess = () => {
          if (performance.now() < end) hold();
          resolve();
        };
      }
      hold();
      tx.oncomplete = () => db.close();
    };
  }));
}

export async function visibleFeedback(page: Page, text: string) {
  const feedback = page.locator('.feedback');
  await expect(feedback).toContainText(text);
  // A sticky toolbar can cover a message that's technically inside the viewport.
  await expect.poll(() => feedback.evaluate(el => {
    const r = el.getBoundingClientRect();
    return [r.top + 2, r.bottom - 2].every(y => el.contains(document.elementFromPoint(r.x + r.width / 2, y)));
  }), { message: 'Both ends of the feedback should be readable without scrolling' }).toBe(true);
}
