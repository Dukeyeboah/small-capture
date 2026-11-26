import test from 'node:test';
import assert from 'node:assert/strict';
import { webcrypto } from 'node:crypto';
globalThis.crypto ??= webcrypto;
import {seedWorkspace,validateWorkspace,plannedMinutes,ready,blockers,totals} from '../dist/model.js';
test('the brief example yields 24.5 minutes, not 25 rounded minutes',()=>{
 assert.equal(plannedMinutes({routes:{short:6,medium:2,long:1}}),24.5);
});
test('both approvals, evidence, planned routes and current permission are required',()=>{
 const s=seedWorkspace().sites[0];
 assert.equal(ready(s,'2026-11-26'),true);
 for(const patch of [{permission:'Requested'},{approval:'Submitted'},{permissionRef:''},{approvalRef:''},{expiry:'2026-11-25'},{routes:{short:0,medium:0,long:0}},{archived:true}])assert.equal(ready({...s,...patch},'2026-11-26'),false,JSON.stringify(patch));
 assert.equal(ready({...s,expiry:'2026-11-26'},'2026-11-26'),true);
 assert.ok(blockers({...s,expiry:'2026-11-25'},'2026-11-26').includes('Site permission expired'));
});
test('footage mix sums duration, not counts, and excludes archived records',()=>{
 const [a,b]=seedWorkspace().sites;
 const result=totals([{...a,routes:{short:4,medium:0,long:0}},{...b,routes:{short:0,medium:0,long:1}}, {...a,id:'archived',archived:true}]);
 assert.equal(result.minutes,14);assert.equal(result.short/result.minutes,.5);assert.equal(result.active.length,2);
});
test('backup roundtrip validates and rejects malformed or duplicated records',()=>{
 const good=seedWorkspace();assert.deepEqual(validateWorkspace(JSON.parse(JSON.stringify(good))),good);
 for(const change of [x=>x.schema=2,x=>x.targetHours=-1,x=>x.sites.push(x.sites[0]),x=>x.sites[0].routes.short=-1,x=>x.sites[0].routes.medium=2.5,x=>x.sites[0].permission='Maybe',x=>x.sites[0].expiry='2026-02-31',x=>x.sites[0].history[0].at='yesterday']){
 const bad=JSON.parse(JSON.stringify(good));change(bad);assert.throws(()=>validateWorkspace(bad));
 }
});
