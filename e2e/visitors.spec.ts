import { test, expect, type Page } from '@playwright/test';
import { withStamps } from './earned';
import { axe, onboard, quiet, setSettings } from './helpers';

test.beforeEach(quiet);
const btn=(p:Page,name:string|RegExp)=>p.getByRole('button',{name,exact:typeof name==='string'});
async function press(p:Page,...names:(string|RegExp)[]) {
  for(const name of names) await btn(p,name).click();
}
async function packed(p:Page) {
  await onboard(p);
  await withStamps(p);
  await setSettings(p,{motion:'off',pictures:true});
  await p.reload();
}
const visitors=(p:Page)=>p.getByRole('region',{name:'Visitors from my stamps'});
async function invite(p:Page,actions:string[]) {
  const area=visitors(p), art=area.locator('.guest-visit canvas');
  await press(p,'My stamps');
  await expect(btn(p,actions[0])).toBeFocused();
  await expect(btn(p,actions[0])).toBeInViewport({ratio:.99});
  const frames=new Set<string>();
  const replay=async (action:string)=>{
    await press(p,action);
    await expect(art).toBeInViewport({ratio:.96});
    await expect(area.locator('.guest-visit')).toBeFocused();
    const line=await art.getAttribute('aria-label');
    expect(line).toBeTruthy();
    await expect(area.locator('p')).toHaveText(line!);
    expect(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
    return art.evaluate((c:HTMLCanvasElement)=>c.toDataURL());
  };
  await expect(area.locator('.guest-buttons [aria-pressed]').filter({hasNot:p.locator('.ico')})).toHaveCount(actions.length);
  for (const action of actions) frames.add(await replay(action));
  expect(frames.size).toBe(actions.length);
  expect(frames.has(await replay(actions[0]))).toBe(true);
}

test('the player chooses a visitor after each of Loop’s four shows without changing the wave',async({page:p,isMobile})=>{
  test.setTimeout(90_000);
  await packed(p);
  await p.setViewportSize(isMobile?{width:320,height:568}:{width:1093,height:545});
  await press(p,'Fly the mail','Loop’s note');
  const shows=[
    {name:'Leaf',bats:3,actions:['Call the beetle','Wake the worm']},
    {name:'Moon',bats:4,actions:['Launch the boat','Send a heart']},
    {name:'Shell',bats:2,actions:['Call the fish','Call the ray']},
    {name:'Moon',bats:5,actions:['Lift the crown','Spin the shell']},
  ];
  for(const [i,s] of shows.entries()) {
    if(i) await press(p,i===2?'Visit Sea bridge':'Choose another arch');
    await press(p,new RegExp(s.name+'.*dry'));
    await expect(visitors(p)).toHaveCount(0);
    await expect(btn(p,'My stamps')).toHaveCount(0);
    await press(p,'Try '+s.bats+' bats',s.bats+' bats');
    await invite(p,s.actions);
    await expect(btn(p,s.bats+' bats')).toHaveAttribute('aria-pressed','true');
    if(i===1) await expect(btn(p,'Send Skip a copy')).toBeVisible();
    if(i===2) await expect(btn(p,'Follow the whale')).toBeVisible();
  }
  await axe(p,'Moon guest after the five stars');
  await press(p,'Choose another arch',/Shell.*dry/,'Try 1 bat','My shows · 4',/Pond bridge.*Leaf arch/);
  await invite(p,shows[0].actions);
  await press(p,'Back to my bridge');
  await expect(btn(p,'Try 1 bat')).toHaveAttribute('aria-pressed','true');
  await expect(visitors(p)).toHaveCount(0);
});

test('the five flag parades each have two visitors, and a swap keeps its other four flags',async({page:p})=>{
  test.setTimeout(90_000);
  await packed(p);
  await press(p,'Fly the mail','Mari’s note','Salt ring');
  const spots=['Sun raft, left end','Sun raft, right end','Leaf raft, left end','Leaf raft, right end',
    'Speck the crab','Zip the crab','Pearl the crab'];
  const plays=[
    [[0,1,2,3,4],['Call the ray','Roll the shell']],
    [[4,5],['Call the fish','Call the worm']],
    [[5,6],['Send a heart','Float the crown']],
    [[2,3,4,5],['Launch the boat','Call the fish']],
    [[0,1,2,3],['Call the beetle','Wake the worm']],
  ] as const;
  for(const [i,[taps,actions]] of plays.entries()) {
    if(i) await press(p,'Swap flags');
    await expect(visitors(p)).toHaveCount(0);
    await press(p,...taps.map(n=>spots[n]));
    await invite(p,[...actions]);
    await expect(btn(p,'My parades · '+(i+1))).toBeVisible();
  }
  await press(p,'Swap flags',spots[2],'My parades · 5','Sun parade');
  await invite(p,['Launch the boat','Call the fish']);
  await press(p,'Back to my flags');
  await expect(p.locator('.flag-posts [aria-pressed=true]')).toHaveCount(4);
  await expect(btn(p,spots[2])).toHaveAttribute('aria-pressed','false');
});

test('Pip and Dot recognise their own stamps after the rescue or the actual hop',async({page:p})=>{
  test.setTimeout(90_000);
  await packed(p);
  await press(p,'Ripple Island','Leaf sail, shell',/^Reed band/);
  await expect(visitors(p)).toHaveCount(0);
  await expect(btn(p,'My stamps')).toHaveCount(0);
  await press(p,'Hop to pad 5');
  await invite(p,['Call the beetle','Dance with the worm']);
  await press(p,'Hop to Echo cave','Hop to pad 7');
  await invite(p,['Sing to the shell','Call the ray','Light the cave']);
  await press(p,'My island','Fly the mail');
  for(const [place,n] of [['Lighthouse',3],['Treehouse',3],['Dock',4],['Star dome',2]] as const) {
    await press(p,...Array(n).fill('Add one'),place);
    if(place!=='Star dome') await press(p,'Next letter');
  }
  await press(p,'Follow the stars','A whale');
  const land=async(n:number)=>{
    const slider=p.getByRole('slider',{name:'Landing light'});
    await slider.press('Home');
    for(let i=0;i<n;i++) await slider.press('ArrowRight');
    await press(p,'Fly to light '+n);
  };
  await land(5);
  await press(p,'Find Mum','An arch');
  await expect(visitors(p)).toHaveCount(0);
  await land(6);
  await press(p,'Explore the island');
  await invite(p,['Call the fish','Sail the boat','Lift the crown']);
  await press(p,'Sing with Pip');
  await expect(visitors(p)).toHaveCount(0);
});

for(const wide of [false,true]) test('the fifth wave and the stamp shortcut stay together on a '+(wide?'wide':'short')+' screen',async({page:p,isMobile})=>{
  await packed(p);
  await setSettings(p,{size:4,spacing:'wide',font:'lexend',theme:'contrast'});
  await p.setViewportSize(isMobile
    ? (wide?{width:568,height:320}:{width:320,height:568})
    : (wide?{width:1366,height:670}:{width:1093,height:544}));
  await p.reload();
  await press(p,'Fly the mail','Loop’s note','Visit Sea bridge',/Moon.*dry/,'Try 5 bats');
  const link=btn(p,'My stamps');
  await expect(link).toBeInViewport({ratio:.98});
  await press(p,'5 bats');
  await expect(link).toBeInViewport({ratio:.98});
  await expect(p.locator('.moon-stage')).toBeInViewport({ratio:.98});
  await expect(p.locator('.moon-reply')).toContainText('5 stars shine');
  await expect(p.locator('.moon-reply')).toBeInViewport({ratio:.98});
  const controls=[link,btn(p,'1 bat'),btn(p,'5 bats')];
  if(!isMobile) controls.push(btn(p,'My shows · 1'),btn(p,'Back to Fly the mail'),btn(p,'My island'));
  for(const control of controls) {
    await expect(control).toBeInViewport({ratio:.99});
    await expect.poll(()=>control.evaluate(el=>{
      const r=el.getBoundingClientRect();
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
    }),{message:control.toString()}).toBe(true);
  }
  if(isMobile) await link.tap();
  else await link.press('Enter');
  await expect(btn(p,'Lift the crown')).toBeFocused();
  await expect(visitors(p).locator('.guest-visit')).toHaveCount(0);
});
