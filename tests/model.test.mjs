import test from 'node:test';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
globalThis.crypto ??= webcrypto;
import {CATALOG} from '../dist/catalog.js';
import {seedWorkspace,validateWorkspace,plannedMinutes,ready,blockers,totals,validateVisit,visitLabel,footageTotals,addCatalog} from '../dist/model.js';
const approved=()=>({...seedWorkspace().sites[0],routes:{short:6,medium:2,long:1},permission:'Granted',permissionRef:'TEST site decision',approval:'Approved',approvalRef:'TEST client decision'});
test('exact sequence estimates and independent approval gates',()=>{
 const s=approved();assert.equal(plannedMinutes(s),24.5);assert.equal(plannedMinutes({...s,routes:{...s.routes,short:7}}),26.25);
 assert.equal(ready(s,'2026-11-27'),true);
 for(const patch of [{permission:'Requested'},{approval:'Submitted'},{permissionRef:''},{approvalRef:''},{expiry:'2026-11-26'},{routes:{short:0,medium:0,long:0}},{archived:true}])assert.equal(ready({...s,...patch},'2026-11-27'),false);
 assert.equal(ready({...s,expiry:'2026-11-27'},'2026-11-27'),true);
 assert.ok(blockers({...s,expiry:'2026-11-26'},'2026-11-27').includes('Site permission expired'));
});
test('catalogue has all 151 unique proposals in 10 clusters without fabricated approvals or duration mixes',()=>{
 const w=seedWorkspace();assert.equal(CATALOG.length,151);assert.equal(new Set(CATALOG.map(s=>s.code)).size,151);assert.equal(new Set(CATALOG.map(s=>s.cluster)).size,10);
 assert.equal(totals(w.sites).minutes,0);assert.equal(w.sites.some(s=>ready(s)),false);
 assert.equal(w.sites.find(s=>s.code==='NM-03').region,'Savannah');
 assert.deepEqual(validateWorkspace(JSON.parse(JSON.stringify(w))),w);
});
test('archive removes planning minutes and restoring returns them',()=>{
 const a=approved();assert.equal(totals([a]).minutes,24.5);assert.equal(totals([{...a,archived:true}]).minutes,0);
 assert.equal(totals([{...a,archived:false}]).minutes,24.5);
});
test('legacy imports preserve records and history, catalogue migration is idempotent',()=>{
 const w=seedWorkspace();const old={schema:1,targetHours:100,sites:[{...approved(),id:'legacy',code:undefined,history:[{at:'2026-11-26T12:00:00Z',text:'Site created'}],window:'Weekday morning, 8:00am -11:00am'}],revision:7};
 delete old.sites[0].code;const migrated=addCatalog(validateWorkspace(old));assert.equal(migrated.sites.length,152);assert.equal(migrated.sites[0].history[0].actor,'Unknown (earlier version)');assert.equal(migrated.sites[0].window,old.sites[0].window);assert.deepEqual(addCatalog(migrated),migrated);
 assert.deepEqual(validateWorkspace(JSON.parse(JSON.stringify(migrated))),migrated);
 const bad=JSON.parse(JSON.stringify(w));bad.sites.push(bad.sites[0]);assert.throws(()=>validateWorkspace(bad));
});
test('visit selections support AM/PM and reject incomplete or reversed ranges',()=>{
 const v={days:'Weekday',period:'Afternoon',start:'12:00',end:'15:30'};assert.equal(visitLabel(validateVisit(v)),'Weekday · Afternoon · 12:00 PM–3:30 PM');
 assert.equal(visitLabel({...v,start:'00:00',end:'01:00'}),'Weekday · Afternoon · 12:00 AM–1:00 AM');
 for(const change of [{end:''},{end:'11:00'},{start:'24:00'},{days:'Monday'}])assert.throws(()=>validateVisit({...v,...change}));
});
test('partial decisions, evidence, original uniqueness and voided records',()=>{
 const w=seedWorkspace();const b={id:'b1',siteId:w.sites[0].id,reference:'TEST-CAM1-001',date:'2026-11-27',operator:'Kofi',minutes:20,accepted:12,rejected:3,decisionRef:'TEST decision',notes:'',voided:false,history:[{actor:'Duke',at:'2026-11-27T12:00:00Z',text:'Logged'}]};w.batches=[b];
 assert.deepEqual(footageTotals(w.batches),{captured:20,accepted:12,rejected:3,pending:5});assert.equal(validateWorkspace(w).batches[0].history[0].actor,'Duke');
 for(const patch of [{accepted:18},{decisionRef:''},{minutes:-1},{date:'2026-02-31'}])assert.throws(()=>validateWorkspace({...w,batches:[{...b,...patch}]}));
 assert.throws(()=>validateWorkspace({...w,batches:[b,{...b,id:'b2',reference:'test-cam1-001'}]}));
 assert.equal(footageTotals([{...b,voided:true}]).accepted,0);
 assert.equal(footageTotals(w.batches).accepted,12,'site archiving does not alter captured history');
});
