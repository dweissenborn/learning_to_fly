import { expect, test, type Page } from '@playwright/test';
import { axe, holdBookmarkWrites, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
type Choice=string|RegExp;
const button=(p:Page,name:Choice)=>p.getByRole('button',{name,exact:typeof name==='string'});
async function choose(p:Page,...labels:Choice[]) {
  for(const name of labels) await button(p,name).click();
}
async function shows(p:Page) {
  await onboard(p);
  await choose(p,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5',
    'Another note','Stars','1 out of 5','Try the gulls','Suns','4 out of 5',
    'Another note','Stars','1 out of 5');
}
const buttons=(nums:number[],name:string)=>nums.map(n=>new RegExp('^'+name+' '+n+','));
const sled=(path:string)=>[...path].map(n=>n==='1'?'Jump high':'Slide low');
const routes=[
  {name:'Zig',place:'Switchback Island',game:'Shell Sled',acts:[
    ['Shell track','Bend 4','Spiral shell',...sled('100101101')],
    ['Leaf track','Bend 6','Leaf beetle',...sled('011011')],
  ]},
  {name:'Flick',place:'Kitefin Island',game:'Fish Kite',acts:[
    ['Striped bows','4 bows','Leaping fish','Up','Right','Down','Right','Down','Left'],
    ['Spotted bows','3 bows','Spotted ray','Down','Left','Up','Down','Right','Up','Left','Down','Right','Up'],
  ]},
  {name:'Rusty',place:'Acorn Island',game:'Acorn Express',acts:[
    ['Bridge','3 cars','River boat',...buttons([1,2,4],'Turn'),'All aboard'],
    ['Tunnel','4 cars','Waving worm',...buttons([1,1,2,3,4,4],'Turn'),'All aboard'],
  ]},
  {name:'Fern',place:'Wingbeat Island',game:'Star Chimes',acts:[
    ['Shining stars','5 stars','Sky heart',...buttons([1,2,5],'Bell')],
    ['Covered stars','3 stars','Moon crown',...buttons([3,2],'Bell')],
  ]},
];
for(const route of routes) test(route.name+' writes back twice, with different words, quantities, controls and stamps',async({page})=>{
  await shows(page);
  await choose(page,'My island','Show mail','Read '+route.name+'’s letter');
  await expect(page.getByRole('heading',{name:route.place})).toBeVisible();
  for(const [i,act] of route.acts.entries()){
    const [word,n,prize,...moves]=act;
    if(i) await choose(page,'Open another letter');
    await choose(page,route.acts[1-i][0]);
    await expect(page.locator('.post-feedback')).not.toBeEmpty();
    await choose(page,'Hide hint');
    await expect(page.locator('.post-feedback')).toHaveCount(0);
    await choose(page,word,'Show me how');
    await expect(page.locator('.post-meter')).toHaveText('Example');
    await expect(page.locator('.post-answers')).toHaveCount(0);
    await choose(page,'Back to my turn');
    await page.locator('.post-answers button').filter({hasNotText:n}).first().click();
    await expect(page.locator('.post-feedback')).not.toBeEmpty();
    await expect(page.getByRole('heading',{name:route.game})).toHaveCount(0);
    await choose(page,n);
    await expect(page.getByRole('heading',{name:route.game})).toBeVisible();
    if(route.name==='Rusty'){
      await choose(page,'All aboard');
      await expect(page.locator('.post-pane')).toContainText('train stopped');
    }
    await choose(page,moves[0],'See letter');
    await expect(page.locator('.post-letter')).toBeInViewport();
    await choose(page,'Back to game','Hint');
    await expect(page.locator('.post-feedback')).not.toBeEmpty();
    if(!i) await axe(page,route.game);
    await choose(page,...moves.slice(1));
    await expect(page.getByRole('heading',{name:prize})).toBeVisible();
    await expect(page.locator('.post-meter')).toContainText((i+1)+' of 2');
    await choose(page,'See my stamp again');
  }
  await choose(page,'My island');
  const dock=page.getByRole('region',{name:'Island post'});
  for(const act of route.acts) {
    await dock.getByRole('button',{name:act[2]}).click();
    await expect(dock.getByRole('heading',{name:act[2]})).toBeVisible();
  }
  await page.reload();
  await expect(dock.getByRole('group',{name:'Play a stamp'}).getByRole('button')).toHaveCount(2);
});

test('the exact replay, the unfinished ticket under it, and each trip survive going away',async({page})=>{
  await shows(page);
  await choose(page,'Another note','Suns','Row B','3 out of 5','Show me how','My acts · 4',
    'Sun slide','Read Zig’s letter','Shell track','Bend 4','Jump high','Today');
  await page.goBack();
  await expect(page.locator('.post-meter')).toContainText('1 shell');
  await choose(page,'Back to Seal Rocks');
  await expect(button(page,'Continue Shell Sled')).toBeFocused();
  await choose(page,'Back to my turn');
  await expect(button(page,'3 out of 5')).toHaveAttribute('aria-pressed','true');
  await expect(button(page,'Hide example')).toBeVisible();
  await choose(page,'My acts · 4','Achoo!','Read Flick’s letter','Striped bows','4 bows','Up');
  await page.goBack();
  await expect(page.getByRole('heading',{name:'Achoo!'})).toBeVisible();
  await page.reload();
  await choose(page,'Show mail');
  await axe(page,'letters and islands');
  await choose(page,'Continue Fish Kite');
  await expect(page.locator('.post-meter')).toContainText('3 of 6');
  await choose(page,'Back to Show mail','Continue Shell Sled');
  await expect(page.locator('.post-meter')).toContainText('1 shell');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.post-meter')).toContainText('2 shells');
});

test('the first key works as soon as a restored game appears',async({page})=>{
  await onboard(page);
  await choose(page,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5',
    'Read Zig’s letter','Shell track','Bend 4','Jump high','My island','Show mail');
  await expect(button(page,'Continue Shell Sled')).toBeVisible();
  // A normal locator wait can miss the gap between painting a saved move
  // and accepting input. Send the first key in the same turn as the render.
  await page.evaluate(()=>{
    const observer=new MutationObserver(()=>{
      if(!document.querySelector('.post-meter')) return;
      observer.disconnect();
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown',{
        key:'ArrowDown',bubbles:true,cancelable:true,
      }));
    });
    observer.observe(document.body,{childList:true,subtree:true});
  });
  await choose(page,'Continue Shell Sled');
  await expect(page.locator('.post-meter')).toContainText('2 shells');
  await page.reload();
  await choose(page,'Show mail','Continue Shell Sled');
  await expect(page.locator('.post-meter')).toContainText('2 shells');
  const slide=button(page,'Slide low');
  await expect(slide).toHaveAttribute('aria-keyshortcuts','ArrowDown');
  for(const control of ['Back to Show mail','My island']){
    await button(page,control).focus();
    await page.keyboard.press('ArrowDown');
  }
  await slide.focus();
  await expect(page.locator('.post-meter')).toContainText('2 shells');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('.post-meter')).toContainText('3 shells');
});

test('a keyboard hint leads back to the choices on small screens',async({page})=>{
  await onboard(page);
  await setSettings(page,{size:4,spacing:'wide',font:'lexend',motion:'off'});
  await page.setViewportSize({width:320,height:568});
  await page.reload();
  await choose(page,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5','Read Zig’s letter');
  const help=page.locator('.post-feedback');
  for(const first of ['Shell track','Bend 4','Slide low']){
    const hint=button(page,'Hint');
    await hint.focus();
    await page.keyboard.press('Enter');
    await expect(help).toBeFocused();
    await expect(help).toBeInViewport({ratio:.98});
    await page.keyboard.press('Tab');
    const choices=page.locator('.post-answers button');
    await expect(choices.first()).toBeFocused();
    await choose(page,first);
    if(first==='Bend 4') await page.setViewportSize({width:568,height:320});
  }
});

test('a single show brings one invitation and hints for undiscovered islands without resetting the show',async({page})=>{
  await onboard(page);
  await choose(page,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5','My island','Show mail');
  await expect(page.locator('.post-mail[data-open=true]')).toHaveCount(1);
  await expect(page.locator('.post-mail[data-open=false]')).toHaveCount(3);
  await choose(page,'Try A heart with wings');
  await expect(page.getByRole('heading',{name:'Sun slide'})).toBeVisible();
  await choose(page,'My island');
  await setSettings(page,{size:4,spacing:'wide',font:'lexend',motion:'off',pictures:false});
  for(const [width,height] of [[320,568],[568,320],[683,340]]) {
    await page.setViewportSize({width,height});
    await choose(page,'Show mail');
    await button(page,/^(Read Zig|Continue )/).first().click();
    if(width===320) await choose(page,'Shell track','Bend 4');
    await choose(page,'See letter');
    await expect(page.locator('.post-letter')).toBeInViewport();
    await choose(page,'Hide letter');
    await expect(button(page,'Slide low')).toBeInViewport();
    await expect(page.locator('.post-frame canvas')).toBeInViewport();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    await choose(page,'My island');
  }
});

test('an interrupted ride, second letter and first stamp survive two private imports',async({page,browser})=>{
  test.setTimeout(90_000);
  await onboard(page);
  await choose(page,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5',
    'Read Zig’s letter','Shell track','Bend 4',...sled('100101101'),'Open another letter','Leaf track','Bend 6');
  await holdBookmarkWrites(page);
  await choose(page,'Slide low','Jump high');
  expect(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('ltf.reply-zig.wayfinder.')))).toBe(true);
  await page.reload();
  await choose(page,'Show mail','Continue Shell Sled');
  await expect(page.locator('.post-meter')).toContainText('2 leaves');
  await choose(page,'My island','Grown-ups','Data and report');
  const [file]=await Promise.all([page.waitForEvent('download'),choose(page,'Download game backup')]);
  const other=await browser.newPage();
  try {
    await quiet({page:other});
    await onboard(other);
    for(let i=0;i<2;i++) {
      await choose(other,'Grown-ups','Data and report');
      await other.getByLabel('Import a Learning to Fly file').setInputFiles(await file.path());
      await choose(other,'Import for Tester');
      await expect(other.getByText(/Restored missing progress/)).toBeVisible();
      await other.reload();
      await expect(other.getByRole('heading',{name:'Spiral shell'})).toBeVisible();
      await choose(other,'Show mail','Continue Shell Sled');
      await expect(other.locator('.post-meter')).toContainText((i+2)+' leaves');
      if(!i) await choose(other,'Jump high','My island');
    }
  } finally { await other.close(); }
});

test('the dock and a pending invitation each lead back to their own button',async({page})=>{
  await onboard(page);
  await choose(page,'Go to Seal Rocks','Back to my island');
  await expect(button(page,'Go to Seal Rocks')).toBeFocused();
  await choose(page,'Go to Seal Rocks','Start Sun slide','Suns','4 out of 5','Back to my island','Show mail');
  await choose(page,'Try A sunny nest');
  await expect(button(page,'Start A sunny nest')).toBeFocused();
  await choose(page,'Back to Show mail');
  await expect(button(page,'Try A sunny nest')).toBeFocused();
  await choose(page,'Try A sunny nest','Start A sunny nest','Suns','4 out of 5');
  await expect(button(page,'Read Rusty’s letter')).toBeVisible();
});

test('a second invitation waits for the ticket and the show already on stage',async({page})=>{
  await onboard(page);
  await setSettings(page,{size:4,spacing:'wide',font:'lexend',motion:'off'});
  await page.setViewportSize({width:320,height:568});
  await choose(page,'Fly the mail','Skip’s note','Gulls','Stars','1 out of 5','My island','Show mail',
    'Try Sun slide','Start Sun slide','Back to Show mail','Try Achoo!');
  await expect(button(page,'Go to my turn')).toBeFocused();
  await choose(page,'Go to my turn','Suns');
  await expect(button(page,'4 out of 5')).toBeInViewport();
  await choose(page,'4 out of 5');
  await expect(page.locator('.seal-stage')).toBeInViewport();
  await expect(button(page,'Start Achoo!')).not.toBeFocused();
  await expect(page.locator('.seal-play').getByRole('button',{name:'Start Achoo!'})).toBeVisible();
  await expect(button(page,'Read Zig’s letter')).toBeVisible();
  await choose(page,'Start Achoo!','Stars','1 out of 5');
  await expect(button(page,'Read Flick’s letter')).toBeVisible();
});

test('turn over an earned stamp only after visiting its shore and keep the next letter',async({page})=>{
  await onboard(page);
  await choose(page,'Fly the mail','Skip’s note','Seals','Suns','4 out of 5',
    'Read Zig’s letter','Shell track','Bend 4',...sled('100101101'));
  await expect(page.getByRole('heading',{name:'Spiral shell'})).toBeVisible();
  await expect(button(page,'Turn my stamp over')).toHaveCount(0);
  await expect(button(page,'Where can my stamp play?')).toBeInViewport({ratio:.99});
  await choose(page,'Open another letter','Leaf track','Bend 6','Slide low','My island',
    'Ripple Island','Leaf sail, shell',/Echo cave.*4 pads ahead/,'Hop to pad 7','My island');
  await choose(page,'Turn my stamp over');
  await expect(page.locator('.stamp-page')).toContainText('Will the shell sing back?');
  await choose(page,'Sing to the shell');
  await expect(page.locator('.stamp-page canvas')).toBeInViewport();
  await expect(page.locator('.stamp-page')).toContainText('Dot sings. The shell sings back!');
  await choose(page,'See it again','Back to stamp');
  await expect(button(page,'Turn my stamp over')).toBeFocused();
  await page.reload();
  await choose(page,'Show mail','Continue Shell Sled');
  await expect(page.locator('.post-meter')).toContainText('1 leaf');
  await choose(page,'Letter 1');
  await expect(button(page,'Turn my stamp over')).toBeInViewport({ratio:.99});
  await choose(page,'Turn my stamp over','Sing to the shell');
  await expect(page.locator('.stamp-page canvas')).toBeInViewport();
  await choose(page,'Back to stamp','Continue letter 2');
  await expect(page.locator('.post-meter')).toContainText('1 leaf');
});
