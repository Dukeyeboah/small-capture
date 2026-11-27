import {PEOPLE,validateWorkspace} from '../dist/model.js';
export class ChangeError extends Error{constructor(message,status=400){super(message);this.status=status;}}
const plain=x=>x&&typeof x==='object'&&!Array.isArray(x);
const equal=(a,b)=>canonical(a)===canonical(b);
function canonical(x){if(Array.isArray(x))return '['+x.map(canonical).join(',')+']';if(plain(x))return '{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}';return JSON.stringify(x);}
const append=(history,event)=>[...history,event].slice(-500);
export function validateChangeRequest(request){
 if(!plain(request)||!PEOPLE.includes(request.actor))throw new ChangeError('Choose a tester name.');
 if(typeof request.mutationId!=='string'||! /^[a-zA-Z0-9-]{16,80}$/.test(request.mutationId))throw new ChangeError('Invalid save identifier.');
 if(typeof request.message!=='string'||request.message.length>500)throw new ChangeError('Invalid save summary.');
 if(!Array.isArray(request.changes)||request.changes.length>5000)throw new ChangeError('Invalid changes.');
 const ids=new Set();for(const c of request.changes){if(!plain(c)||!['sites','batches'].includes(c.collection)||typeof c.id!=='string'||!plain(c.after)||c.id!==c.after.id||(c.before!==null&&(!plain(c.before)||c.before.id!==c.id)))throw new ChangeError('Invalid record change.');const key=c.collection+':'+c.id;if(ids.has(key))throw new ChangeError('A record can only change once per save.');ids.add(key);}
 if(request.target!==null&&(!plain(request.target)||typeof request.target.before!=='number'||typeof request.target.after!=='number'))throw new ChangeError('Invalid target change.');
 return request;
}
export function applyChanges(current,input,now=new Date().toISOString()){
 const r=validateChangeRequest(input);let next={...current,sites:[...current.sites],batches:[...current.batches]};const event=text=>({at:now,actor:r.actor,text});
 for(const c of r.changes){const list=next[c.collection],index=list.findIndex(x=>x.id===c.id),old=index<0?null:list[index];
  if(!equal(old,c.before))throw new ChangeError(`Someone else changed ${old?.name||old?.reference||c.after.name||c.after.reference||'this record'}. Review the latest version before saving.`,409);
  let record={...c.after,history:old?.history||[]};
  if(c.collection==='sites'){
   if(old){const scope=['name','area','region','type','activity','notes','window'].some(k=>!equal(old[k],record[k]))||!equal(old.routes,record.routes);
    if(scope&&old.approval==='Approved'){record.approval='Reapproval needed';record.approvalRef='';record.history=append(record.history,event('Capture plan changed; client reapproval needed. Previous evidence: '+old.approvalRef));}
    if(['name','area','region'].some(k=>old[k]!==record[k])&&old.permission==='Granted'){record.permission='Not requested';record.permissionRef='';record.history=append(record.history,event('Location changed; permission must be reconfirmed. Previous evidence: '+old.permissionRef));}
   }
   if(record.permission==='Granted'&&!record.permissionRef?.trim()||record.approval==='Approved'&&!record.approvalRef?.trim())throw new ChangeError('Granted / approved states require written evidence references.');
  }else if(old&&(old.accepted>0||old.rejected>0)&&['siteId','reference','minutes'].some(k=>old[k]!==record[k])){
   record.accepted=0;record.rejected=0;record.decisionRef='';record.history=append(record.history,event(`Original footage changed; decision reset. Previous decision: ${old.accepted} accepted / ${old.rejected} rejected min; ${old.decisionRef}`));
  }
  const excluded=['history'];const changed=old?Object.keys(record).filter(k=>!excluded.includes(k)&&!equal(old[k],record[k])):[];
  const details=changed.map(k=>`${k}: ${typeof record[k]==='object'?JSON.stringify(record[k]):record[k]}`).join(' · ').slice(0,6000);
  record.history=append(record.history,event(old?`Updated ${record.name||record.reference}. ${details}`:`Created ${record.name||record.reference}${c.before===null?' in shared workspace':''}`));
  if(index<0)list.push(record);else list[index]=record;
 }
 if(r.target){if(current.targetHours!==r.target.before)throw new ChangeError('The project target changed. Review the latest target first.',409);next.targetHours=r.target.after;}
 next.events=append(current.events,event(r.message||'Shared workspace updated'));
 next.revision=current.revision+1;next.updatedAt=now;
 try{return validateWorkspace(next);}catch(e){throw new ChangeError(e.message);}
}
