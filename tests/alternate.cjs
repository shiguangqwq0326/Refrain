/* Repeat the three prologue methods and the carried leap through the actual
   left exit. Avoid all phase alignment, restarts and direct room loading. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {driver}=require('./driver.cjs');
const {createHash}=require('node:crypto');
const out=path.resolve(__dirname,'..','records','alternate.json');
const results=[];
for(const mode of ['put','high','carry','hybrid']) {
  const d=driver(),carried=mode==='carry'||mode==='hybrid';
  d.prologue(mode);
  const entry={tick:d.g.tick,id:d.g.flowerId,carried:d.g.flower.carry,x:d.g.flower.x};
  assert.equal(entry.carried,carried);
  assert.equal(entry.id,carried?1:2);
  if(!carried) assert.equal(entry.x,8);
  d.first(); d.second(); d.third(); d.fourth(); d.leave();
  const matches=type=>d.events.filter(e=>e.type===type);
  const gates=matches('gate').map(e=>[e.room,e.tick]);
  const rooms=matches('room').map(e=>[e.room,e.tick]);
  assert.deepEqual(gates.map(g=>g[0]),['P','1-2','1-3','1-4']);
  assert.deepEqual(rooms.map(g=>g[0]),['1-1','1-2','1-3','1-4','end']);
  assert.equal(matches('land').filter(e=>e.final).length,1);
  assert.equal(matches('end').length,1);
  assert(d.g.finished);
  const inputDigest=createHash('sha256').update(JSON.stringify(d.steps)).digest('hex');
  const record={mode,entry,gates,rooms,segments:d.steps.length,inputDigest,finished:d.g.finished,total:d.g.tick};
  console.log(mode,entry,'gates',gates,'finish',d.g.tick);
  results.push(record);
}
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,JSON.stringify(results,null,2)+'\n');
