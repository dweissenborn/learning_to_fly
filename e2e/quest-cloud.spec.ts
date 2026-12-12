import { expect, test, type Page } from '@playwright/test';
import { memoryRepo } from '../api/src/memory.js';
import { createLearner, learners, sync } from '../api/src/store.js';
import { onboard, quiet } from './helpers';

const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true });
const untilSynced = { timeout: 15_000 };
const profile = { name: 'Tester', onboarded: true, sound: false, motion: 'off' };

function family() {
  const repo = memoryRepo();
  const requests: string[] = [];
  // A fulfilled browser mock can answer even in WebKit offline mode.
  // Disconnect the fake service too, independently on each device.
  const disconnected=new Set<Page>();
  const api = {
    legacy: false,
    beforeLegacyReply: Promise.resolve(),
    repo,
    async offline(page:Page,value:boolean) {
      if(value) disconnected.add(page);
      else disconnected.delete(page);
      await page.context().setOffline(value);
    },
    async add(id: string) {
      await createLearner(repo, { id, name: profile.name });
      await sync(repo, { learner: id, settings: profile });
    },
    copy: (learner: string) => sync(repo, { learner, since: 0 }),
    async connect(page: Page) {
      await quiet({ page });
      await page.route('**/.auth/me', r => r.fulfill({ json: { clientPrincipal: {
        userDetails: 'grown-up@example.invalid', userRoles: ['authenticated', 'family'],
      } } }));
      await page.route('**/api/learners', async r => r.fulfill({ json: await learners(repo) }));
      await page.route('**/api/sync', async r => {
        if(disconnected.has(page)) return r.abort('internetdisconnected');
        const body = r.request().postDataJSON();
        requests.push(JSON.stringify(body));
        if (!api.legacy) return r.fulfill({ json: await sync(repo, body) });
        // An older server can save learning records without acknowledging the new boards.
        const { quests, questAcks, ...old } = await sync(repo, { ...body, quests: undefined });
        if (body.quests?.length) await api.beforeLegacyReply;
        await r.fulfill({ json: old });
      });
    },
    requests,
  };
  return api;
}

async function startMail(page: Page) {
  const api = family();
  await api.add('first');
  await api.connect(page);
  await page.goto('/');
  await button(page, 'Tester').click();
  await button(page, 'Fly the mail').click();
  return api;
}

// This device was already linked before games had a cloud queue. No quest needs to be reopened.
async function oldGame(page: Page) {
  await page.route('**/.auth/me', r => r.fulfill({ json: { clientPrincipal: null } }));
  await onboard(page);
  return page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const r = indexedDB.open('wayfinder');
      r.onsuccess = () => ok(r.result);
      r.onerror = () => fail(r.error);
    });
    const tx = db.transaction(['kv', 'events', 'outbox'], 'readwrite'), kv = tx.objectStore('kv');
    localStorage.setItem('ltf.dbs', JSON.stringify({ first: db.name }));
    kv.put({ key: 'cloud', value: { learner: 'first', since: 0 } });
    tx.objectStore('events').put({ id: 'built', ts: Date.now(), type: 'world', piece: 'house', x: 3, y: 5 });
    tx.objectStore('outbox').put({ key: 'event:built', v: crypto.randomUUID() });

    const names: string[] = [];
    function board(name: string, fields: object) {
      names.push(name);
      kv.put({ key: 'bookmark:' + name, value: { page: '', ts: Date.now(), fields } });
    }
    board('airmail', {
      mail: { next: 4, packed: 3, delivered: false, stamps: ['reading', 'story', 'today', 'math'] },
      stars: { leg: 'mist', page: 'island', finished: ['song', 'mist'], drafts: { arch: { light: 3, plotting: true } } },
      tune: ['pip', 'pip', 'mum', 'pip', 'mum', 'mum', 'mum', 'pip'], draft: 'private-marker',
    });
    board('ripple', { book: { trail: { letter: 'map', step: 'read', pad: 3, hint: true }, scenes: ['map-reeds'] } });
    board('moon', { book: { trail: { bridge: 'sea', step: 'fill', arch: 'moon', group: 2 }, shows: ['pond-leaf'] } });
    board('flag', { book: { trail: { step: 'flags', flags: ['sunLeft'], count: true }, parades: ['speck'] } });
    board('seal', { book: { trail: { letter: 'seals', row: 'A', crew: 'gulls', mark: 'star', model: true },
      acts: [{ letter: 'gulls', row: 'B', crew: 'seals', mark: 'star' }] } });
    const route = 'echo/1-0-2-0';
    board('island-adventures', {
      adventureView: { page: 'voyage', key: route }, ['prop-voyage-' + route]: false,
      islandLogbook: { [route]: { id: 'echo', edition: { find: 1, plan: 0, amount: 2, ending: 0 },
        step: 'make', trail: 0, amount: 1, help: true, pages: [{ trail: 1, amount: 2 }] } },
    });
    board('story-shelf', { adventuresOpen: true, letterPort: 'reef' });
    for (const id of ['home', 'gull', 'cape', 'fossil', 'reef', 'star', 'rail', 'airfield', 'australia']) {
      board('animal-' + id, { book: { episode: 1, phase: 'count', at: 7, sketches: [0], model: true, note: 'private-marker' } });
    }
    for (const id of ['home', 'gull', 'reef', 'airfield', 'australia']) {
      board('arcade-' + id, { book: { games: {}, patches: ['maze', 'jump'], stars: ['maze'] } });
    }
    for (const key of ['today', 'reading-answer', 'math-answer', 'story-answer', 'unknown']) {
      kv.put({ key: 'bookmark:' + key, value: { page: '', ts: Date.now(), fields: { draft: 'private-marker' } } });
    }
    await new Promise<void>((ok, fail) => { tx.oncomplete = () => ok(); tx.onabort = () => fail(tx.error); });
    db.close();
    return names.sort();
  });
}

test('an existing linked game backs up untouched side quests and restores only the chosen learner', async ({ page, browser }) => {
  const api = family();
  const names = await oldGame(page);
  await api.add('first');
  await api.add('second');
  await api.connect(page);
  await page.reload();
  const first = () => api.copy('first');
  await expect.poll(async () => (await first()).quests.map(q => q.name).sort(), untilSynced).toEqual(names);
  expect((await first()).events).toContainEqual(expect.objectContaining({ id: 'built', piece: 'house' }));
  expect(api.requests.join('')).not.toContain('private-marker');

  const other = await browser.newPage();
  try {
    await api.connect(other);
    await other.goto('/');
    await other.getByRole('button', { name: /^Tester/ }).first().click();
    await button(other, 'Fly the mail').click();
    await button(other, 'Mari’s note').click();
    await expect(button(other, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(other, 'Hide counting')).toBeVisible();
    await button(other, 'Zip the crab').click();
    await expect(button(other, 'Zip the crab')).toHaveAttribute('aria-pressed','true');
    const flags = async () => (await first()).quests.find(q => q.name === 'flag' && q.value.fields.book.trail.flags.includes('zip'));
    await expect.poll(flags, untilSynced).toBeTruthy();
    for (const name of ['My island', 'Grown-ups', 'Data and report', 'Switch learner', 'Open Tester', 'Fly the mail', 'Mari’s note']) {
      await button(other, name).click();
    }
    await button(other, 'Salt ring').click();
    await expect(other.locator('.flag-posts [aria-pressed=true]')).toHaveCount(0);
    await button(other, 'Pearl the crab').click();
    await expect.poll(async () => (await api.copy('second')).quests.map(q => q.value.fields.book.trail.flags), untilSynced)
      .toEqual([['pearl']]);
    expect((await api.copy('second')).events).toEqual([]);
    expect((await flags())?.value.fields.book.trail.flags).toEqual(['sunLeft', 'zip']);
    expect(api.requests.join('')).not.toContain('private-marker');
  } finally { await other.close(); }
});

for (const trigger of ['Save my progress', 'returning to the game', 'Save while signed out']) {
  test('a missed family check keeps the move and retries · ' + trigger, async ({ page }) => {
    const api = await startMail(page);
    let failed = true;
    await page.route('**/.auth/me', route => {
      if (failed) return route.fulfill({ status: 503 });
      if (trigger === 'Save while signed out') return route.fulfill({ json: { clientPrincipal: null } });
      return route.fallback();
    });
    await page.reload();
    await button(page, 'Fly the mail').click();
    await button(page, 'Add one').click();
    await button(page, 'Save').click();
    const menu = page.getByRole('dialog', { name: 'Save' });
    await expect(menu).toContainText('1 side quest still needs to be sent.');
    await expect(menu.getByRole('status')).toContainText('try your family copy again soon');
    const cargo = async () => (await api.copy('first')).quests.find(q => q.name === 'airmail')?.value.fields.mail.packed;
    expect(await cargo()).not.toBe(1);
    const before = api.requests.length;
    failed = false;
    if (trigger === 'returning to the game') {
      await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    } else await menu.getByRole('button', { name: 'Save my progress' }).click();
    if (trigger === 'Save while signed out') {
      await expect(menu.getByRole('status')).toContainText('A grown-up needs to sign in');
      await expect(menu).toContainText('1 side quest still needs to be sent.');
      expect(api.requests).toHaveLength(before);
    } else {
      await expect.poll(cargo, untilSynced).toBe(1);
      await expect(menu).toContainText('1 side quest backed up.');
      await expect(menu.getByRole('status')).toContainText(/Family copy updated|in your family's copy/);
    }
    await button(page, 'Done').click();
    await expect(page.locator('.mail-hold .loaded')).toHaveCount(1);
  });
}

test('an unacknowledged move survives reconnect and the next move saves automatically', async ({ page }) => {
  const api = await startMail(page);
  api.legacy = true;
  const attempted = page.waitForResponse(r => r.url().endsWith('/api/sync') && r.request().postDataJSON().quests?.length);
  await button(page, 'Add one').click();
  await (await attempted).finished();
  const cargo = async () => (await api.copy('first')).quests.find(q => q.name === 'airmail')?.value.fields.mail.packed;
  expect(await cargo()).toBeUndefined();
  await page.context().setOffline(true);
  api.legacy = false;
  await page.context().setOffline(false);
  await expect.poll(cargo, untilSynced).toBe(1);
  await page.context().setOffline(true);
  await button(page, 'Add one').click();
  await expect(page.locator('.mail-hold .loaded')).toHaveCount(2);
  await page.context().setOffline(false);
  await expect.poll(cargo, untilSynced).toBe(2);
});

test('a reconnect during a slow save retries the same move without waiting for the periodic sync', async ({ page }) => {
  const api = await startMail(page);
  let release!: () => void;
  api.legacy = true;
  api.beforeLegacyReply = new Promise<void>(done => { release = done; });
  const moves = () => api.requests.flatMap(data => JSON.parse(data).quests ?? []);
  try {
    await button(page, 'Add one').click();
    await expect.poll(() => moves().length, untilSynced).toBe(1);
    // The network recovers before the older in-flight request has returned.
    const refreshed = page.waitForResponse('**/.auth/me');
    await page.evaluate(() => window.dispatchEvent(new Event('online')));
    await (await refreshed).finished();
  } finally {
    api.legacy = false;
    release();
  }
  await expect.poll(async () => (await api.copy('first')).quests.length, untilSynced).toBe(1);
  expect(moves()).toEqual([moves()[0], moves()[0]]);
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog', { name:'Save' })).toContainText('1 side quest backed up.');
});

test('an open Save menu replaces its warning when the same side quest is confirmed', async ({ page }) => {
  const api = await startMail(page);
  api.legacy = true;
  await button(page, 'Add one').click();
  await button(page, 'Save').click();
  const menu = page.getByRole('dialog', { name: 'Save' });
  const status = menu.getByRole('status');
  await expect(menu).toContainText('1 side quest still needs to be sent.');
  await menu.getByRole('button', { name: 'Save my progress' }).click();
  await expect(status).toContainText('not confirmed every side quest');
  await expect(menu).not.toContainText('Family copy updated');
  api.legacy = false;
  await page.context().setOffline(true);
  await page.context().setOffline(false);
  await expect(menu).toContainText('1 side quest backed up.', untilSynced);
  await expect(status).toContainText("on this device and in your family's copy.");
  await expect(menu).not.toContainText('not confirmed');
  await button(page, 'Done').click();
  await expect(page.locator('.mail-hold .loaded')).toHaveCount(1);
});

test('a parade from another device waits for the island without moving flags under his hands', async ({ page }) => {
  const api = await startMail(page);
  await button(page, 'Mari’s note').click();
  await button(page, 'Salt ring').click();
  await button(page, 'Sun raft, left end').click();
  const local = async () => (await api.copy('first')).quests.find(q => q.name === 'flag');
  await expect.poll(async () => (await local())?.value.fields.book.trail.flags, untilSynced).toEqual(['sunLeft']);

  // A second tab left on Home must not apply the other device's parade to this live puzzle.
  const home = await page.context().newPage();
  await api.connect(home);
  const ready = home.waitForResponse('**/api/sync');
  await home.goto('/');
  await (await ready).finished();
  await expect(button(home, 'Fly the mail')).toBeVisible();
  await page.bringToFront();
  const incoming = { device: crypto.randomUUID(), revision: 1, name: 'flag', value: { page: '', ts: Date.now(),
    fields: { book: { trail: { step: 'flags', flags: ['pearl'] }, parades: ['speck'] } } } };
  await page.context().setOffline(true);
  await sync(api.repo, { learner: 'first', quests: [incoming] });
  // Both tabs observe the same table. The idle tab need not make a second
  // request. Ignore any delayed response sent before the other device's move.
  const pulled = page.waitForResponse(async r => r.url().endsWith('/api/sync') && r.ok()
    && (await r.json()).quests?.some((q:{device:string})=>q.device === incoming.device));
  await page.context().setOffline(false);
  expect(await (await pulled).json()).toMatchObject({ quests:expect.arrayContaining([incoming]) });
  await button(page, 'Count with me').click();
  await expect(button(page, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => (await local())?.value.fields.book, untilSynced).toEqual({
    trail: { step: 'flags', flags: ['sunLeft'], count: true }, parades: [],
  });
  for (const name of ['My island', 'Fly the mail', 'Mari’s note']) await button(page, name).click();
  await expect(button(page, 'My parades · 1')).toBeVisible();
  await expect(button(page, 'Sun raft, left end')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Pearl the crab')).toHaveAttribute('aria-pressed', 'false');
});

test('a sent moon survives a fresh device, including an act, a wrong ticket and the player’s example', async ({ page, browser }) => {
  const api = await startMail(page);
  const press = async (p:Page, ...labels:string[]) => {
    for (const label of labels) await button(p,label).click();
  };
  await press(page,'Loop’s note');
  await page.getByRole('button',{name:/Moon.*dry/}).click();
  await press(page,'Try 4 bats','Send Skip a copy','Seals','Suns','4 out of 5',
    'Another note','Stars','Row B','3 out of 8','Show me how');
  const shows = async () => (await api.copy('first')).quests.filter(q => q.name === 'seal').map(q => q.value.fields.book);
  await expect.poll(shows,untilSynced).toMatchObject([{
    trail: { sent:true, crew:'seals', mark:'star', row:'B', ticket:2, model:true },
    acts:[{crew:'seals', mark:'sun', row:'A', sent:true}],
  }]);
  await press(page,'Save');
  const menu = page.getByRole('dialog',{name:'Save'});
  await expect(menu).toContainText('2 side quests backed up.');
  await expect(menu).toContainText('Family copy updated');
  const other = await browser.newPage();
  try {
    await api.connect(other);
    await other.goto('/?recover=1');
    await other.getByRole('button',{name:/^Tester .*Game 1/}).click();
    await expect(other.getByText('Side quests in this family copy · 2')).toBeVisible();
    await press(other,'Open saved game','Fly the mail','Skip’s note');
    await expect(other.locator('.seal-stamp')).toContainText('Loop');
    await expect(button(other,'3 out of 8')).toHaveAttribute('aria-pressed','true');
    await expect(button(other,'Hide example')).toBeVisible();
    await expect(button(other,'My acts · 1')).toBeVisible();
    await press(other,'5 out of 8');
    await expect(button(other,'My acts · 2')).toBeVisible();
    await expect.poll(async () => (await shows()).map(b=>b.acts.length).sort(),untilSynced).toEqual([1,2]);
    await press(other,'Back to Fly the mail','Loop’s note');
    await expect(button(other,'Send Skip a copy')).toBeVisible();
    // New moves on a second device leave the playing tablet untouched.
    await press(page,'Done');
    await expect(button(page,'3 out of 8')).toHaveAttribute('aria-pressed','true');
  } finally { await other.close(); }
});

test('a linked installation catches up on previously unknown arcades once, without resetting its old games', async ({page}) => {
  const api = family();
  const known = await oldGame(page);
  await api.add('first');
  const latest = ['cape','fossil','rail','star'].map(id=>'arcade-'+id);
  const before = await sync(api.repo, { learner:'first', quests: latest.map((name,i) => ({
    device:'3636f500-f433-448c-ae10-574b04f4a331', revision:1+i, name,
    value:{page:'',ts:90+i,fields:{book:{games:{tower:{game:'tower',x:2,y:1,step:0,facing:1,
      secret:false,found:[],won:false,round:0}},patches:['jump'],stars:[]}}},
  })) });
  const since = before.since+1;
  await page.evaluate(async cursor => {
    const base = await new Promise<IDBDatabase>(ok => {
      const r=indexedDB.open('wayfinder');
      r.onsuccess = () => ok(r.result);
    });
    const tx = base.transaction('kv','readwrite'), kv = tx.objectStore('kv');
    kv.put({key:'cloud',value:{learner:'first',since:cursor}});
    kv.put({key:'quest-sync',value:{learner:'first',device:crypto.randomUUID(),seq:0,
      ready:true,saved:{},received:{},waiting:[]}});
    await new Promise<void>(ok => { tx.oncomplete=()=>ok(); });
    base.close();
  },since);
  await api.connect(page);
  await page.reload();
  await page.bringToFront();
  await expect.poll(() => page.evaluate(async names=>{
    const base = await new Promise<IDBDatabase>(ok => {
      const r=indexedDB.open('wayfinder');
      r.onsuccess = () => ok(r.result);
    });
    const kv = base.transaction('kv').objectStore('kv');
    const floors = await Promise.all(names.map(name=>new Promise<number|undefined>(ok=>{
      const r=kv.get('bookmark:'+name);
      r.onsuccess=()=>ok(r.result?.value.fields.book.games.tower.y);
    })));
    base.close();
    return floors;
  }, latest),untilSynced).toEqual([1,1,1,1]);
  expect((await api.copy('first')).quests.map(q=>q.name).sort()).toEqual([...known,...latest].sort());
  expect(api.requests.filter(r=>JSON.parse(r).since===0)).toHaveLength(1);
  const next = page.waitForRequest(r=>r.url().endsWith('/api/sync'));
  await page.reload();
  expect((await next).postDataJSON().since).toBeGreaterThanOrEqual(since);
});

test('every reply retries automatically, then restores on the right family game with its own position', async ({page,browser})=>{
  test.setTimeout(90_000);
  const api=await startMail(page);
  await api.add('second');
  const press=async(p:Page,...labels:string[])=>{for(const name of labels) await button(p,name).click();};
  await press(page,'Skip’s note','Seals','Suns','4 out of 5',
    'Another note','Stars','1 out of 5','Try the gulls','Suns','4 out of 5',
    'Another note','Stars','1 out of 5','My island','Show mail','Read Zig’s letter');
  const boards=async()=>Object.fromEntries((await api.copy('first')).quests.map(q=>[q.name,q.value.fields.book]));
  await expect.poll(async()=>(await boards()).seal?.acts.length,untilSynced).toBe(4);
  api.legacy=true;
  const attempts=()=>api.requests.flatMap(raw=>JSON.parse(raw).quests??[]).filter(q=>q.name==='reply-zig');
  await press(page,'Shell track','Bend 4','Jump high');
  await expect.poll(()=>attempts().at(-1)?.value.fields.book.trail.first.game?.path,untilSynced).toEqual([1]);
  await api.offline(page,true);
  expect((await boards())['reply-zig']).toBeUndefined();
  api.legacy=false;
  await api.offline(page,false);
  await expect.poll(async()=>(await boards())['reply-zig']?.trail.first.game.path,untilSynced).toEqual([1]);
  expect(attempts().at(-1)).toEqual(attempts().at(-2));

  await api.offline(page,true);
  await press(page,'Back to Show mail','Read Flick’s letter','Striped bows','4 bows','Up',
    'Back to Show mail','Read Rusty’s letter','Bridge','3 cars','All aboard',
    'Back to Show mail','Read Fern’s letter','Shining stars','5 stars','Bell 1, off','Bell 2, off','Bell 5, off',
    'Open another letter','Covered stars','Show me how');
  expect(Object.keys(await boards()).sort()).toEqual(['reply-zig','seal']);
  await api.offline(page,false);
  await expect.poll(async()=>Object.keys(await boards()).sort(),untilSynced)
    .toEqual(['reply-fern','reply-flick','reply-rusty','reply-zig','seal']);
  const saved=await boards();
  expect(saved['reply-fern']).toMatchObject({stamps:['first'],trail:{edition:1,second:{model:true}}});
  expect(saved['reply-flick'].trail.first.game).toMatchObject({at:0,caught:[14]});
  expect(saved['reply-rusty'].trail.first.game.ride).toBe(true);
  expect((await api.copy('second')).quests).toEqual([]);
  const other=await browser.newPage();
  try {
    await api.connect(other);
    await other.goto('/?recover=1');
    await other.getByRole('button',{name:/^Tester .*Game 1/}).click();
    await expect(other.getByText('Side quests in this family copy · 5')).toBeVisible();
    await press(other,'Open saved game','Show mail','Continue Shell Sled');
    await expect(other.locator('.post-meter')).toContainText('1 shell');
    await press(other,'Back to Show mail','Continue Fish Kite');
    await expect(other.locator('.post-meter')).toContainText('3 of 6');
    await press(other,'Back to Show mail','Continue Acorn Express');
    await expect(other.locator('.post-detail')).toContainText('train stopped');
    await press(other,'Back to Show mail','Continue Fern’s letter');
    await expect(other.locator('.post-meter')).toHaveText('Example');
    await press(other,'Back to my turn','3 stars','Bell 3, off','Bell 2, off');
    await expect(other.getByRole('heading',{name:'Moon crown'})).toBeVisible();
    await expect.poll(async()=>(await api.copy('first')).quests.filter(q=>q.name==='reply-fern')
      .map(q=>q.value.fields.book.stamps.length).sort(),untilSynced).toEqual([1,2]);
    await expect(page.locator('.post-meter')).toHaveText('Example');
  } finally { await other.close(); }
});

test('a hint on an older offline device keeps the real move and the other device’s comfort choice',async({page,browser})=>{
  test.setTimeout(90_000);
  const api=await startMail(page);
  const press=async(p:Page,...labels:string[])=>{for(const name of labels) await button(p,name).click();};
  const restore=async(p:Page)=>{
    await api.connect(p);
    await p.goto('/');
    await press(p,'Tester','Show mail','Continue Shell Sled');
  };
  const copy=()=>api.copy('first');
  const games=async()=>(await copy()).quests.filter(q=>q.name==='reply-zig');
  const pathOf=(q:Awaited<ReturnType<typeof games>>[number])=>q.value.fields.book.trail.second?.game?.path?.join('');
  await press(page,'Skip’s note','Seals','Suns','4 out of 5','Read Zig’s letter','Shell track','Bend 4',
    ...[...'100101101'].map(c=>c==='0'?'Slide low':'Jump high'),'Open another letter','Leaf track','Bend 6','Slide low');
  await expect.poll(async()=>(await games()).map(pathOf),untilSynced).toEqual(['0']);
  const b=await browser.newPage(), c=await browser.newPage();
  try {
    await restore(b);
    await expect(b.locator('.post-meter')).toContainText('1 leaf');
    for(const p of [page,b]) await api.offline(p,true);
    await press(page,'Jump high','Jump high','Slide low','My island','Comfort settings','Large');
    await page.keyboard.press('Escape');
    await press(b,'Hint','My island','Comfort settings','Calm');
    await b.keyboard.press('Escape');
    await api.offline(page,false);
    await expect.poll(async()=>(await games()).map(pathOf),untilSynced).toEqual(['0110']);
    await expect.poll(async()=>(await copy()).settings.size,untilSynced).toBe(3);
    await api.offline(b,false);
    await expect.poll(async()=>(await games()).length,untilSynced).toBe(2);
    await expect.poll(async()=>(await copy()).settings,untilSynced).toMatchObject({theme:'calm',size:3});
    const records=await games();
    expect(records.find(q=>pathOf(q)==='0110')?.played).toBeGreaterThan(records.find(q=>pathOf(q)==='0')?.played);
    await restore(c);
    await expect(c.locator('.post-meter')).toContainText('4 leaves');
    await press(c,'Jump high','Jump high');
    await expect(c.getByRole('heading',{name:'Leaf beetle'})).toBeVisible();
  } finally { await b.close();await c.close(); }
});
