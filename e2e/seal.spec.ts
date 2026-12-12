import { expect, test, type Page } from '@playwright/test';
import { axe, holdBookmarkWrites, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (p:Page, name:string|RegExp) => p.getByRole('button',{name,exact:typeof name==='string'});
const choose = async (p:Page, ...labels:(string|RegExp)[]) => {
  for (const label of labels) await button(p,label).click();
};
const enter = (p:Page) => choose(p,'Fly the mail','Skip’s note');

test('a new pilot directs all four acts by reading a different request and counting a part of a whole', async ({page}) => {
  await onboard(page);
  await enter(page);
  await expect(page.getByRole('heading',{name:'Seal Rocks'})).toBeVisible();
  await expect(page.locator('.seal-letter')).toContainText('a paper moon');
  await expect(page.locator('.seal-stamp')).toHaveCount(0);
  await choose(page,'Seals','Stars');
  await expect(page.locator('.seal-feedback')).toContainText('gulls');
  await choose(page,'Who are they?');
  await expect(page.locator('.seal-feedback')).toContainText('“They”');
  await choose(page,'Suns','1 out of 4');
  await expect(page.locator('.seal-feedback')).toContainText('whole row');
  await choose(page,'1 out of 5');
  await expect(page.locator('.seal-feedback')).toContainText('stars');
  await choose(page,'Show me how');
  await expect(page.locator('.seal-model')).toContainText('Two stars out of three');
  await axe(page,'fraction model and three tickets');
  await choose(page,'Hide example','4 out of 5');
  await expect(page.getByRole('heading',{name:'Sun slide'})).toBeVisible();
  await expect(page.locator('.seal-count')).toContainText('4 out of 5');
  await choose(page,'Play again','Another note','Stars','1 out of 5');
  await expect(page.getByRole('heading',{name:'Achoo!'})).toBeVisible();
  await choose(page,'Try the gulls','Suns','Row B','3 out of 8');
  await expect(page.getByRole('heading',{name:'A sunny nest'})).toBeVisible();
  await choose(page,'Another note','Stars','5 out of 8');
  await expect(page.getByRole('heading',{name:'A heart with wings'})).toBeVisible();
  await axe(page,'a finished act');
  await choose(page,'Another note','Suns','3 out of 5','Show me how','My acts · 4');
  await expect(page.locator('.pond-card')).toHaveCount(4);
  await axe(page,'four saved acts');
  await choose(page,'Sun slide','Back to my turn');
  await expect(button(page,'3 out of 5')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide example')).toBeVisible();
  await choose(page,'Back to Fly the mail');
  await expect(button(page,'Skip’s note')).toBeFocused();
  await choose(page,'Skip’s note','Today','My island');
  await page.reload();
  await enter(page);
  await expect(button(page,'3 out of 5')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide example')).toBeVisible();
  await expect(button(page,'My acts · 4')).toBeVisible();
});

test('send Loop’s moon from the pond or album and return to the same wave, unfinished bats and ticket',async ({page})=>{
  await onboard(page);
  await choose(page,'Fly the mail','Loop’s note',/Moon.*dry/,'Try 4 bats','3 bats','Send Skip a copy');
  await expect(page.locator('.seal-letter')).toContainText('your copy');
  await choose(page,'Gulls','Stars','Row B','3 out of 8');
  await expect(page.locator('.seal-stamp')).toContainText('Loop');
  await page.goBack();
  await expect(button(page,'Send Skip a copy')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('3 rings');
  await choose(page,'Choose another arch',/Leaf.*dry/,'Try 2 bats','My shows · 1',/Pond bridge.*Moon arch/,'1 bat','Send Skip a copy');
  await expect(button(page,'3 out of 8')).toHaveAttribute('aria-pressed','true');
  await choose(page,'5 out of 8','Back to Paper Moon Island');
  await expect(button(page,'Send Skip a copy')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('1 ring');
  await choose(page,'Back to my bridge');
  await expect(button(page,'Try 2 bats')).toHaveAttribute('aria-pressed','true');
  await choose(page,'Back to Fly the mail','Skip’s note');
  await expect(button(page,'My acts · 1')).toBeVisible();
  await expect(page.locator('.seal-stamp')).toContainText('Loop');
  await page.goBack();
  await expect(button(page,'Skip’s note')).toBeFocused();
});

test('recover an interrupted show on a narrow screen and keep a later direction through repeated file restore',async ({page,browser})=>{
  test.setTimeout(90000);
  await onboard(page);
  await setSettings(page,{ size:4, pictures:false, font:'lexend', motion:'off', spacing:'wide' });
  await page.setViewportSize({width:320,height:568});
  await page.reload();
  await enter(page);
  await expect(button(page,'Gulls')).toBeVisible();
  await holdBookmarkWrites(page);
  await choose(page,'Gulls','Stars','1 out of 5','Try row B','3 out of 5','Show me how');
  expect(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('ltf.seal.wayfinder.')))).toBe(true);
  await page.reload();
  await enter(page);
  await expect(button(page,'My acts · 1')).toBeVisible();
  await expect(button(page,'3 out of 5')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide example')).toBeVisible();
  await expect(page.locator('.seal-words')).toContainText('Row B');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await choose(page,'My island','Grown-ups','Data and report');
  const [file]=await Promise.all([page.waitForEvent('download'),choose(page,'Download game backup')]);
  const other=await browser.newPage();
  try {
    await quiet({page:other});
    await onboard(other);
    for(let i=0;i<2;i++){
      await choose(other,'Grown-ups','Data and report');
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await choose(other,'Import for Tester');
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
      await enter(other);
      await expect(button(other,'My acts · 1')).toBeVisible();
      if (!i) {
        await expect(button(other,'Hide example')).toBeVisible();
        await choose(other,'Hide example','Row A','1 out of 4','My island');
      } else {
        await expect(button(other,'1 out of 4')).toHaveAttribute('aria-pressed','true');
      }
    }
  } finally { await other.close(); }
});
