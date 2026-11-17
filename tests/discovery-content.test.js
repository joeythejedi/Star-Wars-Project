import { smallFieldNotes } from '../src/story/small-batch-field-notes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { discoveries, discoveryKey, readDiscoveries, recordDiscovery } from '../src/story/discovery-content.js';
test('optional field stories persist once and reject malformed or obsolete identities without touching campaigns',()=>{
 const data=new Map([['outer-rim-campaign-v2','keep']]);const storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 for(const d of discoveries) {recordDiscovery(storage,d.id);recordDiscovery(storage,d.id);assert(d.text.length>120);}
 assert.equal(readDiscoveries(storage).length,49+smallFieldNotes.length);assert.equal(new Set(discoveries.map(d=>d.prop)).size,16);
 assert.equal(data.get('outer-rim-campaign-v2'),'keep');recordDiscovery(storage,'unknown');assert.equal(readDiscoveries(storage).length,49+smallFieldNotes.length);
 storage.setItem(discoveryKey,'["unknown","kamino-night-shift","kamino-night-shift"]');assert.deepEqual(readDiscoveries(storage),['kamino-night-shift']);
 storage.setItem(discoveryKey,'{}');assert.deepEqual(readDiscoveries(storage),[]);assert.deepEqual(readDiscoveries(null),[]);
});
