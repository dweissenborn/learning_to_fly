import { describe, expect, it } from 'vitest';
import { createLearner, deleteLearner, deleteModule, sync } from '../src/store.js';
import { memoryRepo } from '../src/memory.js';

const device = 'ade36db1-79ed-4b40-8640-82a9fab9dff3';
const other = 'c18debdb-c695-49a8-9786-1c4c0d5dddd2';
const board = (name, revision, fields, origin = device) =>
  ({ name, device:origin, revision, value:{ page:'', ts:revision, fields } });
const quest = (revision, origin) => board('flag',revision,{book:{trail:{step:'flags',flags:['sunLeft']},parades:[]}},origin);
const ack = ({ name, device, revision }) => ({ name, device, revision });

async function setup() {
  const repo = memoryRepo(() => 1000);
  await createLearner(repo,{ id:'one',name:'Pilot' });
  await createLearner(repo,{ id:'two',name:'Pilot' });
  return { repo, run:(quests, link={}) => sync(repo,{ learner:'one',since:0,quests,...link }) };
}

describe('Side-quest backups', () => {
  it('distinguishes a newer help request from a game move without changing the receipt',async()=>{
    const {run}=await setup();
    const help={...quest(4),played:2};
    expect(await run([help])).toMatchObject({quests:[help],questAcks:[ack(help)]});
    for(const played of [-1,1.2,'Hello',null])
      await expect(run([{...help,played}])).rejects.toMatchObject({status:400});
  });
  it('keeps four replies independent of the show and all nine local arcades', async () => {
    const { run } = await setup();
    const islands = ['home','gull','cape','fossil','reef','star','rail','airfield','australia'];
    const authors = ['zig','flick','fern','rusty'];
    const game = {book:{games:{},patches:[],stars:[]}};
    const seal = board('seal',1,{book:{trail:{letter:'seals',row:'A'},acts:[]}});
    const batch = [seal, ...islands.map(id=>board('arcade-'+id,1,game)),
      ...authors.map(id=>board('reply-'+id,1,{book:{trail:{round:0},stamps:[]}}))];
    expect((await run(batch)).questAcks).toEqual(batch.map(ack));
    // Moving forward in an older installed copy only changes its own board.
    await run([{...seal,revision:2}]);
    expect((await run([])).quests).toEqual([{...seal,revision:2},...batch.slice(1)]);
    await expect(run([board('reply-home',1,game)])).rejects.toMatchObject({status:400});
    await expect(run([board('reply-fern',1,{book:{trail:{writing:'no'}}})])).rejects.toMatchObject({status:400});
  });

  it('acknowledges individual saves, and older builds and same-named learners cannot overwrite them', async () => {
    const { repo, run } = await setup();
    const a = quest(1), b = quest(1,other);
    expect((await run([a])).questAcks).toEqual([ack(a)]);
    expect((await run([b])).quests).toEqual([a,b]);
    const old = await sync(repo,{ learner:'one', events:[{id:'e1'}], since:1000 });
    expect(old.quests).toEqual([a,b]);
    expect((await run([quest(2)])).quests).toEqual([quest(2),b]);
    expect((await run([a])).questAcks).toEqual([ack(quest(2))]);
    expect((await run([quest(2)])).quests).toEqual([quest(2),b]);
    expect((await run([], {since:1001})).quests).toEqual([]);
    expect((await run([a],{learner:'two'})).quests).toEqual([a]);
    await deleteLearner(repo,'one');
    expect(await repo.changes('one',0)).toEqual([]);
    expect((await run([],{learner:'two'})).quests).toEqual([a]);
    await expect(run([a])).rejects.toMatchObject({status:404});
  });

  it('does not acknowledge an interrupted write and retries a stale conditional replacement', async () => {
    const { repo, run } = await setup();
    const put = repo.saveIfCurrent;
    repo.saveIfCurrent = async () => { throw Error('interrupted'); };
    await expect(run([quest(1)])).rejects.toThrow('interrupted');
    repo.saveIfCurrent = put;
    await run([quest(1)]);
    let release;
    const later = new Promise(resolve => { release = resolve; });
    let started;
    const inFlight = new Promise(resolve => { started = resolve; });
    repo.saveIfCurrent = async (doc, etag) => {
      if (doc.data.revision === 2) { started(); await later; }
      return put(doc, etag);
    };
    const pending = run([quest(2)]);
    await inFlight;
    await run([quest(3)]);
    release();
    expect((await pending).questAcks).toEqual([ack(quest(3))]);
    expect((await run([])).quests).toEqual([quest(3)]);
  });

  it('removes Story voyages with the Story module, retaining the separate mail flight and its tune', async () => {
    const { repo, run } = await setup();
    const song = board('airmail',1,{tune:['pip','pip','mum']});
    await run([song, board('island-adventures',1,{'prop-voyage-echo/1-0-2-0':true,harbourActs:[]}),
      board('story-shelf',1,{letterPlaces:{},adventuresOpen:true})]);
    await deleteModule(repo,'one','story');
    expect((await run([])).quests).toEqual([song]);
  });

  it('rejects invalid or private keys and malformed payloads before writing any of the request', async () => {
    const { repo, run } = await setup();
    const q = quest(1);
    for (const list of [[q,q],{}, [null],[{...q,revision:0}], [{...q,device:'x/y'}],
      [{...q,name:'story-answer'}],[{...q,name:'today'}],[{...q,name:'reading-answer'}],[{...q,name:'animal-fake'}],
      [board('airmail',1,{mail:{},settings:{}})], [board('ripple',1,{book:{arbitrary:{text:'private'}}})],
      [board('story-shelf',1,{postBoat:{photo:'private'}})], [board('moon',1,{book:{pin:'secret'}})],
      [board('flag',1,{book:{payload:'X'.repeat(280)}})]]) {
      await expect(run(list,{events:[{id:'something'}]})).rejects.toMatchObject({status:400});
    }
    expect((await repo.changes('one',0)).map(x=>x.kind)).toEqual(['profile']);
  });
});
