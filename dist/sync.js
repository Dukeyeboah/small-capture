// Pure patch helpers shared by the browser and server. No credentials here.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function makeChanges(base,next){
 const changes=[];
 for(const collection of ['sites','batches']){
  const originals=new Map(base[collection].map(x=>[x.id,x]));
  for(const item of next[collection]){const before=originals.get(item.id)||null;if(!same(before,item))changes.push({collection,id:item.id,before,after:item});originals.delete(item.id);}
  if(originals.size)throw Error('Records must be archived or voided, not deleted.');
 }
 const target=base.targetHours===next.targetHours?null:{before:base.targetHours,after:next.targetHours};
 return {changes,target};
}
export function mergeNewRecords(current,imported){
 const sites=new Map(current.sites.map(s=>[s.id,s])),batches=new Map(current.batches.map(b=>[b.id,b]));let added=0,skipped=0;
 for(const s of imported.sites){if(sites.has(s.id)){skipped++;continue;}sites.set(s.id,s);added++;}
 const refs=new Set(current.batches.filter(b=>!b.voided).map(b=>b.reference.trim().toLowerCase()));
 for(const b of imported.batches){if(batches.has(b.id)||(!b.voided&&refs.has(b.reference.trim().toLowerCase()))){skipped++;continue;}batches.set(b.id,b);if(!b.voided)refs.add(b.reference.trim().toLowerCase());added++;}
 return {workspace:{...current,sites:[...sites.values()],batches:[...batches.values()]},added,skipped};
}
export class SyncError extends Error{constructor(message,status,code){super(message);this.status=status;this.code=code;}}
export class SharedClient{
 constructor(fetcher=(...args)=>fetch(...args)){this.fetcher=fetcher;this.pending=null;}
 async request(options={}){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),20000);
  try{const response=await this.fetcher('/api/workspace',{cache:'no-store',...options,signal:controller.signal});
   let data;try{data=await response.json();}catch{throw new SyncError('The shared service did not return data.',response.status,'unavailable');}
   if(!response.ok)throw new SyncError(data.error||'Shared save failed.',response.status,data.code);
   return data;
  }catch(error){if(error.name==='AbortError')throw new SyncError('The connection timed out. Your draft is still open; retry saving.',0,'timeout');throw error;}finally{clearTimeout(timer);}
 }
 async read(revision){return this.request({headers:revision===undefined?{}:{'X-Workspace-Revision':String(revision)}});}
 async write(base,next,actor,message,mutationId){
  const patch=makeChanges(base,next),key=JSON.stringify({...patch,actor,message});
  if(!this.pending||this.pending.key!==key)this.pending={key,body:JSON.stringify({...patch,actor,message,mutationId})};
  const pending=this.pending;
  try{const result=await this.request({method:'POST',headers:{'Content-Type':'application/json'},body:pending.body});if(this.pending===pending)this.pending=null;return result;}
  catch(error){if(error.status>=400&&error.status<500&&this.pending===pending)this.pending=null;throw error;}
 }
}
