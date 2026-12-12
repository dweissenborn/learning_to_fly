import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '../../db';
import { islandBook } from '../islandBook';
import { sealAlbum, sealKey } from '../sealSave';
import { invited, writers, type Writer } from './letters';
import { type Passport, passports, replyKeys } from './passport';

const create=(id:Writer)=>islandBook<Passport>(replyKeys[id],passports[id]);
export const voyages={zig:create('zig'),flick:create('flick'),rusty:create('rusty'),fern:create('fern')};
export const recoverReplies=()=>Promise.all(writers.map(id=>voyages[id].recover()));

// One live read for the postcards. An older act book is enough. Looking at
// the mail never creates a bookmark or changes the order of earned acts.
export type Mail = Partial<Record<Writer,Passport>>;
export function usePost() {
  return useLiveQuery(async()=>{
    const [seal,...pages]=await db.kv.bulkGet([sealKey,...writers.map(id=>replyKeys[id])]);
    const post:Mail={};
    if (sealAlbum.valid(seal?.value)) {
      for (const act of seal.value.fields.book.acts) {
        const id=invited(act);
        post[id]=passports[id].start.fields.book;
      }
    }
    // An interrupted upload can leave a newer envelope ahead of its act.
    // A legitimate saved trip remains playable until both have arrived.
    writers.forEach((id,i)=>{
      const value=pages[i]?.value;
      if (passports[id].valid(value)) post[id]=value.fields.book;
    });
    return post;
  },[]);
}
