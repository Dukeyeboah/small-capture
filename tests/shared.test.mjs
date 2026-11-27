import test from 'node:test';
import assert from 'node:assert/strict';
import {seedWorkspace} from '../dist/model.js';
import {applyChanges} from '../lib/changes.js';
import {makeChanges,mergeNewRecords,SharedClient} from '../dist/sync.js';
import {handleWorkspace} from '../api/workspace.js';
const request=(base,next,actor='Reez')=>({...makeChanges(base,next),actor,message:'Test update',mutationId:crypto.randomUUID()});
const clone=x=>structuredClone(x);
test('independent site edits merge; stale edits to the same site are rejected',()=>{
 const base=seedWorkspace(),a=clone(base),b=clone(base);a.sites[0].owner='Duke';b.sites[1].owner='Kofi';
 const first=applyChanges(base,request(base,a));const both=applyChanges(first,request(base,b));
 assert.equal(both.sites[0].owner,'Duke');assert.equal(both.sites[1].owner,'Kofi');assert.equal(both.revision,2);
 assert.throws(()=>applyChanges(first,request(base,a)),e=>e.status===409);
 assert.equal(both.sites[1].history.at(-1).actor,'Reez');
});
test('server stamps identity and time and enforces plan reapproval',()=>{
 const base=seedWorkspace();Object.assign(base.sites[0],{approval:'Approved',approvalRef:'old decision'});
 const next=clone(base);next.sites[0].routes.short=7;next.sites[0].history.push({actor:'Duke',at:'2020-01-01',text:'spoofed'});
 const saved=applyChanges(base,request(base,next),'2026-11-27T22:00:00Z');const site=saved.sites[0];
 assert.equal(site.approval,'Reapproval needed');assert.equal(site.approvalRef,'');assert.equal(site.history.at(-1).actor,'Reez');assert.equal(site.history.at(-1).at,'2026-11-27T22:00:00Z');assert.ok(!site.history.some(h=>h.text==='spoofed'));
 const bad=clone(base);bad.sites[1].permission='Granted';assert.throws(()=>applyChanges(base,request(base,bad)),/evidence/);
});
test('original footage changes clear decisions; invalid writes are atomic',()=>{
 const base=seedWorkspace();base.batches=[{id:'test',siteId:base.sites[0].id,reference:'TEST',date:'2026-11-27',operator:'Kofi',minutes:20,accepted:12,rejected:3,decisionRef:'Decision',notes:'',voided:false,history:[]}];
 const next=clone(base);next.batches[0].minutes=22;
 const saved=applyChanges(base,request(base,next));assert.equal(saved.batches[0].accepted,0);assert.equal(saved.batches[0].decisionRef,'');assert.equal(base.batches[0].minutes,20);
 next.sites[0].routes.short=-1;assert.throws(()=>applyChanges(base,request(base,next)));assert.equal(base.batches[0].accepted,12);
});
test('imports add only new records and preserve the shared target and existing records',()=>{
 const base=seedWorkspace(),backup=clone(base);backup.targetHours=999;backup.sites[0].name='Overwrite attempt';backup.sites.push({...backup.sites[0],id:'new-test',name:'New site'});
 const merged=mergeNewRecords(base,backup);assert.equal(merged.added,1);assert.equal(merged.skipped,151);assert.equal(merged.workspace.targetHours,base.targetHours);assert.equal(merged.workspace.sites[0].name,base.sites[0].name);
 assert.throws(()=>makeChanges(base,{...base,sites:[]}));
 const target=clone(base);target.targetHours=200;const newer=applyChanges(base,request(base,target));assert.throws(()=>applyChanges(newer,request(base,target)),e=>e.status===409);
});
test('uncertain network retry keeps its mutation ID',async()=>{
 const bodies=[];const client=new SharedClient(async(url,options)=>{bodies.push(options.body);if(bodies.length===1)throw Error('Network lost');return {ok:true,json:async()=>({workspace:{}})};});
 const base=seedWorkspace(),next=clone(base);next.sites[0].owner='Duke';
 await assert.rejects(()=>client.write(base,next,'Duke','Saved',crypto.randomUUID()));await client.write(base,next,'Duke','Saved',crypto.randomUUID());assert.equal(bodies[0],bodies[1]);
});
async function call(method,body,getStore,headers={}){let result;const res={setHeader(){},end(raw){result={status:this.statusCode,body:JSON.parse(raw)};}};await handleWorkspace({method,body,headers:{host:'example.test','content-type':'application/json',...headers}},res,getStore);return result;}
test('API reports setup and validation failures, serves shared revisions and commits changes',async()=>{
 assert.equal((await call('GET',null,null)).body.code,'not_configured');
 let state=seedWorkspace();const store=()=>({read:async()=>state,mutate:async r=>state=applyChanges(state,r)});
 assert.equal((await call('POST',{},store,{origin:'https://other.test'})).status,403);
 assert.equal((await call('POST','broken',store)).status,400);
 assert.equal((await call('POST',{},store)).status,400);
 assert.equal((await call('DELETE',null,store)).status,405);
 assert.equal((await call('GET',null,store,{'x-workspace-revision':'0'})).body.unchanged,true);
 const next=clone(state);next.sites[0].owner='Duke';assert.equal((await call('POST',request(state,next),store)).status,200);
 assert.equal((await call('GET',null,store)).body.workspace.sites[0].owner,'Duke');
});
