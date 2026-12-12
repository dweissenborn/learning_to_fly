import { expect, test, type Page } from '@playwright/test';
import { axe, holdBookmarkWrites, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const button = (p:Page,name:string|RegExp) => p.getByRole('button',{name,exact:typeof name==='string'});
const click = (p:Page,name:string|RegExp) => button(p,name).click();
async function enter(p:Page) {
  await click(p,'Fly the mail');
  await click(p,'Mari’s note');
  await expect(p.getByRole('heading',{name:'Little Flag Island'})).toBeVisible();
}
const spots = ['Sun raft, left end','Sun raft, right end','Leaf raft, left end','Leaf raft, right end',
  'Speck the crab','Zip the crab','Pearl the crab'];
const clients = (p:Page) => p.locator('.flag-posts [aria-pressed=true]');

test('the painted flaps, all seven posts and both ways to share five flags work even without motion', async ({page,isMobile})=>{
  await page.setViewportSize(isMobile ? {width:320,height:568} : {width:1093,height:544});
  await onboard(page);
  await setSettings(page,{motion:'off',sound:false});
  await page.reload();
  await click(page,'Fly the mail');
  await expect(page.getByRole('heading',{name:'Fly the mail'})).toBeFocused();
  await click(page,'Add one');
  await click(page,'Mari’s note');
  const board = page.locator('.flag-game canvas');
  const picture = () => board.evaluate(el=>(el as HTMLCanvasElement).toDataURL());
  const tap = async (x:number,y:number) => {
    await board.scrollIntoViewIfNeeded();
    const box = (await board.boundingBox())!;
    const left=box.x+box.width*x/256, top=box.y+box.height*y/144;
    if(isMobile) await page.touchscreen.tap(left,top);
    else await page.mouse.click(left,top);
  };
  await axe(page,'Mari’s two flaps');
  const before = await picture();
  await tap(64,103);
  await expect(page.getByRole('status')).toContainText('train');
  expect(await picture()===before).toBe(false);
  await tap(192,103);
  await expect(page.locator('.flag-note')).toContainText('Seven dots');
  await click(page,'Count with me');
  await expect(page.locator('.flag-example')).toContainText('5 − 2 = 3');
  await expect(clients(page)).toHaveCount(0);
  await axe(page,'The seven flag posts');
  const posts = [[31,43],[97,43],[159,43],[225,43],[43,99],[128,99],[213,99]] as const;
  const put = async (i:number) => {
    const [x,y]=posts[i];
    const was = await button(page,spots[i]).getAttribute('aria-pressed');
    await tap(x,y);
    if(await board.isVisible() && await page.locator('.flag-posts').count())
      await expect(button(page,spots[i])).toHaveAttribute('aria-pressed',String(was!=='true'));
  };
  for(const i of [0,2,4,5,6]) await put(i);
  await expect(page.getByRole('status')).toContainText('Each raft has one');
  await tap(97,43);
  await expect(clients(page)).toHaveCount(5);
  await expect(page.getByRole('status')).toContainText('take it back');
  await put(2); await put(1);
  await expect(page.locator('.pond-sum')).toHaveText('2 + 1 + 1 + 1 = 5');
  await expect(page.locator('.flag-note')).toContainText('Sun');
  const sun = await picture();
  await click(page,'Play parade again');
  expect(await picture()===sun).toBe(true);
  await click(page,'Swap flags');
  await expect(button(page,'Count with me')).toBeVisible();
  for(const i of [4,5,2,3]) await put(i);
  await expect(page.locator('.pond-sum')).toHaveText('2 + 2 + 1 = 5');
  await expect(page.locator('.flag-note')).toContainText('Pearl');
  expect(await picture()===sun).toBe(false);
  await axe(page,'The parade');
  await click(page,'Swap flags');
  await put(0);
  await click(page,'My parades · 2');
  await click(page,'Sun parade');
  await click(page,'Back to my flags');
  await expect(clients(page)).toHaveCount(4);
  await expect(button(page,spots[0])).toHaveAttribute('aria-pressed','false');
  await click(page,'Back to Fly the mail');
  await expect(button(page,'Mari’s note')).toBeFocused();
  await expect(page.getByText('1 lamp',{exact:true})).toBeVisible();
  await click(page,'Back to my island');
  await expect(button(page,'Fly the mail')).toBeFocused();
});

test('follow the paper whale from a show or replay, keep the bridge, then go back through the mail', async ({page})=>{
  await onboard(page);
  await click(page,'Fly the mail');
  await click(page,'Loop’s note');
  await click(page,'Visit Sea bridge');
  await click(page,/Shell.*dry/);
  await click(page,'Try 2 bats');
  await click(page,'2 bats');
  await click(page,'Follow the whale');
  await click(page,'Salt ring');
  await click(page,spots[3]);
  await click(page,'Count with me');
  await page.goBack();
  await expect(button(page,'Follow the whale')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('2 splashes');
  await click(page,'Choose another arch');
  await click(page,/Moon.*dry/);
  await click(page,'Try 4 bats');
  await click(page,'My shows · 1');
  await click(page,/Sea bridge.*Shell arch/);
  await click(page,'1 bat');
  await click(page,'Follow the whale');
  await expect(button(page,spots[3])).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide counting')).toBeVisible();
  await click(page,'Back to Paper Moon Island');
  await expect(button(page,'Follow the whale')).toBeFocused();
  await expect(page.getByRole('status')).toContainText('1 splash');
  await click(page,'Back to my bridge');
  await expect(button(page,'Try 4 bats')).toHaveAttribute('aria-pressed','true');
  await click(page,'Back to Fly the mail');
  await click(page,'Mari’s note');
  await click(page,'Read the map again');
  await click(page,'Square hole');
  await click(page,'Back to my flags');
  await expect(button(page,spots[3])).toHaveAttribute('aria-pressed','true');
});

test('interrupted flags recover, cross a backup and leave newer work alone on repeat import', async ({page,browser})=>{
  test.setTimeout(90000);
  await onboard(page);
  await enter(page);
  await holdBookmarkWrites(page);
  await click(page,'Salt ring');
  for(const index of [0,1,2,3,4]) await click(page,spots[index]);
  await click(page,'Swap flags');
  await click(page,spots[4]);
  await click(page,'Count with me');
  expect(await page.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('ltf.flag.wayfinder.')).length)).toBeGreaterThanOrEqual(8);
  await page.reload();
  await enter(page);
  await expect(clients(page)).toHaveCount(4);
  await expect(button(page,'My parades · 1')).toBeVisible();
  await expect(button(page,'Hide counting')).toBeVisible();
  async function adult(p:Page) {
    await click(p,'My island');
    await click(p,'Grown-ups');
    await click(p,'Data and report');
  }
  await adult(page);
  const [file]=await Promise.all([page.waitForEvent('download'), click(page,'Download game backup')]);
  const other=await browser.newPage();
  try {
    await quiet({page:other}); await onboard(other); await enter(other);
    for(let pass=0;pass<2;pass++){
      await adult(other);
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await click(other,'Import for Tester');
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
      await enter(other);
      if(!pass) {
        await expect(clients(other)).toHaveCount(4);
        await expect(button(other,'Hide counting')).toBeVisible();
        await click(other,spots[5]);
        await expect(other.locator('.flag-note')).toContainText('Zip');
        await click(other,'Swap flags');
        await click(other,spots[0]);
        await click(other,spots[2]);
      }
    }
    await expect(clients(other)).toHaveCount(3);
    await expect(button(other,spots[5])).toHaveAttribute('aria-pressed','true');
    await expect(button(other,'My parades · 2')).toBeVisible();
    await expect(button(other,'Count with me')).toBeVisible();
  } finally { await other.close(); }
});

test('large text keeps the flag correction reachable and the spoken example separate from the actual count', async ({page,isMobile})=>{
  await page.setViewportSize(isMobile ? {width:568,height:320} : {width:1093,height:615});
  await onboard(page);
  await setSettings(page,{ size:4,font:'lexend',spacing:'wide',readAloud:true,theme:'contrast' });
  await page.reload();
  await page.evaluate(()=>{
    const spoken:string[]=[];
    Object.assign(window,{spoken});
    speechSynthesis.speak = u=>{ spoken.push(u.text); u.dispatchEvent(new Event('start')); };
    speechSynthesis.cancel = ()=>{ spoken.length=0; };
  });
  const queue=()=>page.evaluate(()=>(window as Window & {spoken?:string[]}).spoken);
  await enter(page);
  for(let attempt=0;attempt<2;attempt++){
    await click(page,'Square hole');
    await expect.poll(queue).toEqual(['The dawn train! Which mark did the water leave?']);
  }
  await click(page,'Salt ring');
  if (isMobile) {
    await page.setViewportSize({width:740,height:340});
    await click(page,'Count with me');
    await expect(page.locator('.flag-reply')).toBeInViewport({ratio:.99});
    await expect(page.locator('.flag-posts')).toBeInViewport({ratio:.99});
    await click(page,'Hide counting');
    await page.setViewportSize({width:568,height:320});
  }
  await click(page,/Read Shrimp crew/);
  expect(await queue()).toEqual(['Shrimp crew says, Each raft needs two flags. One at each end.']);
  await click(page,spots[0]);
  await click(page,spots[0]);
  await expect.poll(queue).toEqual(['5 flags left.', 'Tap a plus to add. Tap a flag to take it back.']);
  for(const i of [0,2,4,5]) await button(page,spots[i]).press('Enter');
  await click(page,'Count with me');
  await expect(page.locator('.flag-example strong')).toBeInViewport({ratio:.98});
  await expect.poll(queue).toEqual([
    'Example. Five flags. Two on a raft. Three left.', 'Your turn. 1 flag left.', 'Each raft has a bare end. What goes there?',
  ]);
  await button(page,spots[6]).press('Enter');
  await expect(button(page,'Count with me')).toBeVisible();
  await expect.poll(queue).toEqual(['0 flags left.', 'Each raft has one. Move a flag to the other raft.']);
  await expect(page.locator('.flag-reply')).toBeInViewport({ratio:.99});
  await expect(button(page,spots[6])).toBeFocused();
  await click(page,'Today');
  await page.goBack();
  await expect(clients(page)).toHaveCount(5);
  await expect(page.locator('.flag-reply')).toBeInViewport({ratio:.99});
  await expect(page.locator(':focus')).toBeInViewport();
  await click(page,spots[0]);
  await click(page,spots[3]);
  await expect.poll(queue).toEqual([
    'The Leaf raft leads three dancing crabs. A berry bounces to the beat!', 'Two plus one plus one plus one equals five.',
  ]);
  await click(page,'Swap flags');
  await click(page,spots[6]);
  await click(page,'My parades · 1');
  await click(page,'Back to my flags');
  await expect(clients(page)).toHaveCount(4);
  await expect(page.locator('.flag-posts')).toBeInViewport({ratio:.99});
});

test('a Tide Book stamp and a built shell raft appear only with Story on, without touching old books', async ({page})=>{
  await onboard(page);
  // A small slice of an older game. The player has built a raft, but a
  // workshop visit is optional. Speck's second question is unfinished.
  const books = [
    { key:'bookmark:animal-reef', value:{page:'',ts:100,fields:{book:{
      episode:1,phase:'count',at:7,sketches:[0,1],model:true,
    }}}},
    { key:'bookmark:story-shelf', value:{page:'',ts:110,fields:{islandLetterVoyages:{
      landings:[{letter:'reef',from:'cape',to:'rail',other:'reef',hand:1,post:2}],
      trips:{},bellSearches:{0:{cargo:{sent:true,loads:[4,2],visits:[]}}},
    }}}},
  ];
  async function shelf(enabled?:boolean) {
    return page.evaluate(async ({books,enabled})=>{
      const db=await new Promise<IDBDatabase>(resolve=>{
        const r=indexedDB.open('wayfinder'); r.onsuccess=()=>resolve(r.result);
      });
      const tx=db.transaction('kv',enabled===undefined?'readonly':'readwrite');
      const kv=tx.objectStore('kv');
      if (enabled!==undefined) {
        kv.put({key:'settings:story',value:{enabled}});
        if(enabled) for(const row of books) kv.put(row);
      }
      const result=await Promise.all(books.map(row=>new Promise(resolve=>{
        const read=kv.get(row.key); read.onsuccess=()=>resolve(read.result);
      })));
      db.close();
      return result;
    },{books,enabled});
  }
  await shelf(true);
  await page.reload();
  await enter(page);
  await expect(page.locator('.flag-note')).toContainText('shell raft');
  await expect(page.locator('.flag-note')).toContainText('tide book');
  await click(page,'Salt ring');
  await expect(page.locator('.flag-note')).toContainText('seven beats');
  await click(page,spots[1]);
  await click(page,'My island');
  expect(await shelf()).toEqual(books);
  await shelf(false);
  await page.reload();
  await enter(page);
  await expect(page.locator('.flag-note')).toContainText('seven beats');
  await expect(button(page,spots[1])).toHaveAttribute('aria-pressed','true');
  await click(page,'Read the map again');
  await expect(page.locator('.flag-note')).toContainText('sails in a shell');
  await expect(page.locator('.flag-note')).not.toContainText('tide book');
  expect(await shelf()).toEqual(books);
  await click(page,'Back to my flags');
  await click(page,spots[1]);
  for (const i of [2,3,4,5,6]) await click(page,spots[i]);
  await expect(page.locator('.flag-note')).toContainText('Speck’s sketchbook');
  await click(page,'My island');
  await click(page,'Reef Island');
  await click(page,/^Continue with Speck/);
  await click(page,'My sketchbook · 2');
  await expect(page.locator('.shore-berry')).toHaveCount(0);
  await click(page,'Join the dots');
  await expect(page.locator('.field-note .shore-sail .shore-berry')).toBeVisible();
  await expect(page.locator('.field-note .sketch circle')).toHaveCount(7);
  await expect(page.locator('.mail-note')).toContainText('A berry from the Leaf raft');
  await click(page,'Back to the story');
  await expect(page.getByRole('slider',{name:'Your number'})).toHaveValue('7');
  await expect(button(page,'Hide counting')).toBeVisible();
  expect(await shelf()).toEqual(books);
});
