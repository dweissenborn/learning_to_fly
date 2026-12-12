import { expect, test, type Page } from '@playwright/test';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);

test('Back closes Save and returns to the right letter without losing a move',async({page})=>{
  await onboard(page);
  await setSettings(page,{size:4,font:'lexend',spacing:'wide'});
  await page.reload();
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  for(const name of ['Fly the mail','Skip’s note','Seals','Suns','4 out of 5','My island',
    'Show mail','Read Zig’s letter','Shell track','Bend 4','Jump high','Save','Save my progress']){
    await button(name).click();
  }
  const menu=page.getByRole('dialog',{name:'Save'});
  await expect(menu.getByRole('status')).toContainText('on this device');
  await page.setViewportSize({width:568,height:320});
  await page.goBack();
  await expect(menu).toHaveCount(0);
  const card=button('Continue Shell Sled');
  await expect(card).toBeFocused();
  await expect(card.locator('.post-byline')).toBeInViewport({ratio:.99});
  await expect(card.locator('b')).toBeInViewport({ratio:.99});
  await page.keyboard.press('Enter');
  await expect(page.locator('.post-meter')).toContainText('1 shell');
});

async function installed(page:Page,baseURL?:string) {
  test.skip(!test.info().config.metadata.offlineBuild || !baseURL ||
    !['localhost','127.0.0.1'].includes(new URL(baseURL).hostname),'Requires a local offline build');
  await onboard(page);
  // On a cold install the full offline cache can finish after onboarding's
  // reload. This worker takes control at the next navigation.
  const controlled=await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    return !!navigator.serviceWorker.controller;
  });
  if(!controlled) await page.reload();
  expect(await page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
}

async function queueUpdate(page:Page) {
  // A different script URL installs another copy of the real worker in
  // this disposable context. Only the game can ask it to take control.
  const before=await page.evaluate(async()=>{
    await navigator.serviceWorker.register('/sw.js?next',{scope:'/'});
    return performance.timeOrigin;
  });
  await expect.poll(()=>page.evaluate(async()=>
    (await navigator.serviceWorker.getRegistration())?.waiting?.state)).toBe('installed');
  return before;
}

for(const panel of ['Save confirmation','new flight cap']){
  test('an installed update waits for the '+panel+' on Home',async({page,baseURL,hasTouch})=>{
    await installed(page, baseURL);
    const save=panel==='Save confirmation';
    const menu=page.getByRole('dialog',{name:save?'Save':'New flight gear: Flight cap'});
    if(save){
      await page.getByRole('button',{name:'Save',exact:true}).click();
      await menu.getByRole('button',{name:'Save my progress'}).click();
      await expect(menu.getByRole('status')).toContainText('on this device');
    }else{
      await setSettings(page,{size:4,font:'lexend',spacing:'wide'});
      await page.setViewportSize(hasTouch?{width:320,height:568}:{width:568,height:320});
      await page.evaluate(async()=>{
        const db=await new Promise<IDBDatabase>((resolve,reject)=>{
          const open=indexedDB.open('wayfinder');
          open.onsuccess=()=>resolve(open.result);
          open.onerror=()=>reject(open.error);
        });
        const tx=db.transaction('events','readwrite');
        tx.objectStore('events').put({id:'cap',type:'activity',session:'test',ts:Date.now(),kind:'boost',points:4});
        await new Promise<void>((resolve,reject)=>{tx.oncomplete=()=>resolve();tx.onabort=()=>reject(tx.error);});
        db.close();
      });
      await page.reload();
      await expect(menu).toBeVisible();
    }

    const before=await queueUpdate(page);
    await axe(page,panel+' while an update waits');
    if(save) await expect(menu.getByRole('status')).toContainText('on this device');
    expect(await page.evaluate(()=>performance.timeOrigin)).toBe(before);
    const close=menu.getByRole('button',{name:save?'Done':/^Keep going/});
    await expect(close).toBeInViewport({ratio:.99});
    const refreshed=page.waitForEvent('framenavigated',f=>f===page.mainFrame());
    if(hasTouch) await close.tap(); else await close.click();
    await refreshed;
    await expect(page.getByRole('button',{name:/Start reading/})).toBeVisible();
    expect(await page.evaluate(()=>performance.timeOrigin)).not.toBe(before);
    if(!save) await expect(page.getByRole('button',{name:/Flight kit · 1 of 12/})).toBeVisible();
  });
}

test('an update activated in another tab leaves this flight open until Home',async({page,baseURL})=>{
  await installed(page,baseURL);
  // Use a static page on the same origin as the other client. A second
  // copy of the local app would immediately reinstall /sw.js over the
  // simulated /sw.js?next release as soon as that tab reloads.
  const other=await page.context().newPage();
  await other.goto('/icon.svg');

  await page.bringToFront();
  const button=(name:string)=>page.getByRole('button',{name,exact:true});
  await button('Fly the mail').click();
  await button('Add one').click();
  const load=page.locator('.mail-hold .loaded');
  await expect(load).toHaveCount(1);
  const before=await queueUpdate(page);
  await axe(page,'a flight in a second tab while an update waits');

  await other.evaluate(async()=>{
    const registration=await navigator.serviceWorker.ready;
    if(!registration.waiting) throw Error('No update waiting in the other tab');
    registration.waiting.postMessage({type:'SKIP_WAITING'});
  });
  await expect.poll(()=>page.evaluate(()=>navigator.serviceWorker.controller?.scriptURL)).toContain('/sw.js?next');
  await expect(load).toHaveCount(1);
  expect(await page.evaluate(()=>performance.timeOrigin)).toBe(before);
  await button('Add one').click();
  await expect(load).toHaveCount(2);
  const ready=page.waitForEvent('framenavigated',f=>f===page.mainFrame());
  await button('My island').click();
  await ready;
  await expect(page.getByRole('button',{name:/Start reading/})).toBeVisible();
  expect(await page.evaluate(()=>performance.timeOrigin)).not.toBe(before);
  await button('Fly the mail').click();
  await expect(load).toHaveCount(2);
});
