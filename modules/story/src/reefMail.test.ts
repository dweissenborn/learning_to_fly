import { expect, it } from 'vitest';
import { readReefMail } from './bellCargo';

const left = { from:'cape', to:'reef', other:'rail', hand:1, post:2 };
const sent = { from:'cape', to:'rail', other:'reef', hand:1, post:2 };
const shipment = (loads: unknown, sent: unknown = true) => ({ cargo:{ loads,sent } });
function visit(landings: unknown, bellSearches: unknown = {}) {
  const shelf = { islandLetterVoyages: { landings, bellSearches } };
  const before = structuredClone(shelf);
  const result = readReefMail(shelf);
  expect(shelf).toEqual(before);
  return result;
}

it('distinguishes stamps left, sent and absent independently of any shell raft', () => {
  expect(visit([left],{0:shipment([2,4],false)})).toEqual({stamp:'hand'});
  expect(visit([left,sent],{1:shipment([4,2])})).toEqual({stamp:'post',raft:true});
  expect(visit([{...sent,post:0}],{0:shipment([4,2])})).toEqual({raft:true});
  expect(visit([{...left,hand:0}],{0:shipment([1,4])})).toEqual({});
  expect(visit([sent,left])).toEqual({stamp:'hand'});
});

it('counts only sent boards at Reef across senders, even with a different intervening port', () => {
  const other = { ...sent, from:'nursery' };
  const dock = { ...left, to:'star' };
  expect(visit([other,dock,left],{0:shipment([4,1]),1:shipment([4,2]),2:shipment([1,3])})).toEqual({stamp:'hand',raft:true});
  expect(visit([other,dock],{0:shipment([4,1]),1:shipment([2,4])})).toEqual({});
});

it('handles a pre-letter game and ignores malformed entries', () => {
  expect(readReefMail({})).toEqual({});
  expect(visit({})).toEqual({});
  expect(visit([null,{...sent,post:'2'}],{1:shipment([4,'3'])})).toEqual({});
  expect(visit([left,sent],{0:shipment([3,4],'true'),1:shipment(null)})).toEqual({stamp:'post'});
});
