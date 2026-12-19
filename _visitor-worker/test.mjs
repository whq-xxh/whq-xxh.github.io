import {DatabaseSync} from 'node:sqlite';
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./migrations/0001_totals.sql',import.meta.url),'utf8'));
const env={BACKUP_KEY:'test',DB:{
  prepare(sql){const a=db.prepare(sql);let args=[];return {bind(...x){args=x;return this},all(){return {results:a.all(...args)}}}},
  async batch(q){return q.map(i=>i.all())}
}};
function call(path,origin='https://whq-xxh.github.io',country='CN',ua='Browser',key=''){
 const req=new Request('https://example.org/'+path,{method:path==='view'?'POST':'GET',body:path==='view'?'scholar.google.com':undefined,headers:{Origin:origin,Authorization:'Bearer '+key,'User-Agent':ua}});
 req.cf={country,latitude:'23.12',longitude:'113.3'};
 return worker.fetch(req,env);
}
assert.match(await (await call('')).text(),/service ready/);
assert.equal((await call('view','https://other.com')).status,403);
assert.equal((await (await call('stats')).json()).total,0);
await call('view');await call('view');await call('view',undefined,'US');
await call('view',undefined,'CN','Googlebot');
const r=await (await call('stats')).json();
assert.equal(r.total,3);assert.equal(r.days.length,30);assert.equal(r.days.at(-1)[1],3);
assert.deepEqual(r.points,[[24,114,3]]);assert.deepEqual(r.countries,[['CN',2],['US',1]]);
assert.deepEqual(r.sources,[['Google Scholar',3]]);
assert.equal((await call('export')).status,404);
const saved=await (await call('export',undefined,undefined,undefined,'test')).json();
assert.equal(saved.rows.length,5);
if(process.argv[2]){writeFileSync(process.argv[2],JSON.stringify(saved));writeFileSync(process.argv[2]+'.stats',JSON.stringify(r))}
console.log('Worker, SQLite and export tests passed');
