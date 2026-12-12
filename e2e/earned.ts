import type { Page } from '@playwright/test';
import { islands, writers } from '../apps/web/src/flight/replies/letters';
import { change, choose, current, passports, replyKeys, task, type Journey } from '../apps/web/src/flight/replies/passport';
import { hintMove, play } from '../apps/web/src/flight/replies/play';

// Start from a completed album built by the game, without creating any
// Story landings, cargo deliveries or signs that a lesson has been passed.
export async function withStamps(page:Page) {
  const rows=writers.map(id=>{
    const rules=passports[id];
    let save=rules.start;
    function move(j:Journey) {
      save=rules.move(save,j,crypto.randomUUID(),Date.now());
      if(!rules.valid(save)) throw Error('Bad test album for '+id);
      return save.fields.book.trail;
    }
    for(const e of [0,1] as const) {
      const letter=islands[id].letters[e];
      let j=move({...save.fields.book.trail,edition:e});
      j=move(choose(id,j,letter.pick));
      j=move(choose(id,j,letter.answer));
      for(let n=0;n<30 && task(id,j)==='game';n++) {
        const t=current(j), board=t.game!;
        j=move(change(j,{...t,game:play(board,e,hintMove(board,e))}));
      }
      if(task(id,j)!=='prize') throw Error('Unfinished test album for '+id);
    }
    return {key:replyKeys[id],value:save};
  });
  await page.evaluate(async rows=>{
    const db=await new Promise<IDBDatabase>((ok,fail)=>{
      const req=indexedDB.open('wayfinder');
      req.onsuccess=()=>ok(req.result);req.onerror=()=>fail(req.error);
    });
    const tx=db.transaction('kv','readwrite');
    for(const row of rows) tx.objectStore('kv').put(row);
    await new Promise<void>((ok,fail)=>{tx.oncomplete=()=>ok();tx.onabort=()=>fail(tx.error);});
    db.close();
  },rows);
}
