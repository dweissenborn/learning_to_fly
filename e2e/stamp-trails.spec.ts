import { expect, test } from '@playwright/test';
import { onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);

test('an earned boat can visit Loop before the night flight without changing Rusty’s letter',async({page,isMobile})=>{
  const button=(name:string|RegExp)=>page.getByRole('button',{name,exact:typeof name==='string'});
  async function choose(...names:(string|RegExp)[]) {
    for(const name of names) await button(name).click();
  }
  await onboard(page);
  await setSettings(page,{motion:'off',readAloud:false});
  await page.reload();
  const invite='Where can my stamp play?';
  await expect(button(invite)).toHaveCount(0);
  await choose('Fly the mail','Skip’s note','Gulls','Another note','Suns','4 out of 5','Read Rusty’s letter',
    'Bridge','3 cars',/^Turn 1,/,/^Turn 2,/,/^Turn 4,/,'All aboard',invite);
  const clue=page.getByRole('region',{name:'Rusty’s clue'});
  await expect(clue).toBeFocused();
  await expect(clue).toContainText('A boat between two moons?');
  await expect(button('Turn my stamp over')).toHaveCount(0);
  await choose('Back to stamp');
  await expect(button(invite)).toBeFocused();
  await choose('Open another letter','Tunnel','My island');
  await setSettings(page,{size:4,font:'lexend',spacing:'wide',pictures:true});
  if(isMobile) await page.setViewportSize({width:568,height:320});
  await page.reload();
  const speech=await page.evaluate(()=>{
    if(!window.speechSynthesis) return false;
    speechSynthesis.speak=u=>{
      u.dispatchEvent(new Event('start'));
      document.body.dataset.spoken=(document.body.dataset.spoken??'')+u.text+' ';
    };
    return true;
  });
  await choose(invite);
  const path='Fly the mail. Open Loop’s note. Try Moon on Pond bridge. Look for My stamps.';
  await expect(clue).toContainText(path);
  if(speech) {
    await choose('Hear clue');
    await expect(page.locator('body')).toHaveAttribute('data-spoken','Rusty’s clue A boat between two moons? '+path+' ');
    await expect(clue.locator('[data-speaking=true]')).toHaveText('Look for My stamps.');
  } else {
    await expect(button('Hear clue')).toHaveCount(0);
  }
  await expect(button('Back to stamp')).toBeInViewport({ratio:1});
  await choose('Back to stamp','Fly the mail');
  await expect(button('Follow the stars')).toHaveCount(0);
  await choose('Loop’s note','Moon dry','Try 4 bats','My stamps','Launch the boat');
  await expect(page.getByText('The boat sails between the moon and its twin.')).toBeVisible();
  await choose('My island','Show mail','Continue Rusty’s letter');
  await expect(button('4 cars')).toBeVisible();
});
