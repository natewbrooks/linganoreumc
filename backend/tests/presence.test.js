import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { createPresence } from '../api/presence.js';

test('presence deduplicates browsers, handles leave ordering, validates and expires', () => {
 const presence = createPresence();
 const originalNow = Date.now;
 let now = originalNow();
 Date.now = () => now;
 const stream = new EventEmitter();
 const messages = [];
 Object.assign(stream, {set() {}, flushHeaders() {}, write(message) { messages.push(message); return true; }, end() { this.emit('close'); }});
 const visitorId = '11111111-1111-4111-8111-111111111111';
 const tabId = '22222222-2222-4222-8222-222222222222';
 const otherTab = '33333333-3333-4333-8333-333333333333';
 const otherVisitor = '44444444-4444-4444-8444-444444444444';
 const update = (body) => {
  let status;
  const res = {status(code) {status=code;return this}, json() {}, sendStatus(code) {status=code}};
  presence.heartbeat({body},res);
  return status;
 };
 const count = () => JSON.parse(messages.at(-1).split('data: ')[1]).count;
 try {
  presence.stream({user:{exp:Math.floor(now/1000)+3600}},stream);
  assert.equal(count(),0);
  assert.equal(update({visitorId:[visitorId],tabId,visible:true,sequence:1}),400);
  assert.equal(update({visitorId,tabId,visible:true,sequence:1}),204);
  assert.equal(count(),1);
  update({visitorId,tabId:otherTab,visible:true,sequence:1});
  assert.equal(count(),1);
  update({visitorId,tabId,visible:false,sequence:3});
  assert.equal(count(),1);
  update({visitorId,tabId:otherTab,visible:false,sequence:2});
  assert.equal(count(),0);
  update({visitorId,tabId,visible:true,sequence:2});
  assert.equal(count(),0,'Late heartbeat cannot undo leave');
  update({visitorId,tabId,visible:true,sequence:4});
  update({visitorId:otherVisitor,tabId:otherTab,visible:true,sequence:3});
  assert.equal(count(),1,'Cannot change owner of a tab');
  now += 45_001;
  presence.sweep();
  assert.equal(count(),0);
 } finally { presence.close(); Date.now=originalNow; }
});
