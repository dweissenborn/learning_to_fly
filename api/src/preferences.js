// Preserve fields a second device didn't touch. Keep the original full
// documents for initial setup, chosen file restores and old client builds.
const record = v => v && typeof v === 'object' && !Array.isArray(v);
const field = k => typeof k==='string' && /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/.test(k) &&
  k!=='constructor' && k!=='prototype';

export function validateEdits(edits,full,bad) {
  const keys=new Set(full);
  for (const edit of edits) {
    const {key,v,changed,values}=edit??{};
    if (typeof key!=='string' || !/^settings(?::[a-z][a-z0-9-]{0,31})?$/.test(key) ||
        key==='settings:reading' || keys.has(key) || typeof v!=='string' || !/^[a-f0-9-]{36}$/i.test(v) ||
        !Array.isArray(changed) || !changed.length || changed.length>128 || !changed.every(field) ||
        !record(values) || Object.keys(values).some(k=>!changed.includes(k))) throw bad('bad preference edit');
    keys.add(key);
  }
}

function applyChanges(previous,{key,changed,values}) {
  const next = {...previous};
  for(const k of changed) {
    if (!Object.hasOwn(values,k)) { delete next[k]; continue; }
    const value=values[k], was=previous[k];
    next[k]=value;
    if (key==='settings') {
      if(k==='kitSeen' && Number.isInteger(was) && Number.isInteger(value)) next[k]=Math.max(value,was);
      if(k==='forksSeen' && Array.isArray(was) && Array.isArray(value)) next[k]=[...new Set([...was,...value])];
      if(['islandsSeen','journeyChoices','routes'].includes(k) && record(was) && record(value)) {
        next[k]={...was,...value};
        for(const [id,old] of Object.entries(was)) {
          if (k==='islandsSeen' && old<value[id]) next[k][id]=old;
          if (k==='routes' && old?.at>value[id]?.at) next[k][id]=old;
        }
      }
    }
    if (key==='settings:story') {
      // Clearing the book is explicit. Reading an older copy offline
      // must not move an already completed chapter back.
      if (k==='chapter' && value!==0 && was>value) next[k]=was;
      if (k==='place' && value?.chapter<previous.chapter) next[k]=was;
      if ((k==='postmarks' || (k==='picks' && values.chapter!==0)) && record(was) && record(value))
        next[k]={...was,...value};
    }
  }
  return next;
}

export async function saveEdit(repo,learner,edit) {
  const id=edit.key, kind=id==='settings'?'settings':'module';
  for (let n=0;n<4;n++) {
    const prior=await repo.get(learner,id);
    if (!prior && kind==='settings') throw Error('No profile settings to update');
    const data=applyChanges(prior?.data??{},edit);
    if (await repo.saveIfCurrent({ id,learner,kind,data },prior?._etag)) return data;
  }
  throw Error('Concurrent preference changes. Retry on the next sync.');
}
