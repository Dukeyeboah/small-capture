export const SCHEMA = 1;
export const STORAGE_KEY = 'small-capture.workspace.v1';
export const PEOPLE = ['Reez','Kofi','David','Kojo','Duke'];
export const PERMISSION = ['Not requested','Requested','Granted','Denied'];
export const APPROVAL = ['Not submitted','Submitted','Approved','Changes requested','Reapproval needed'];
export const RIGHTS = ['Not requested','Requested','Granted','Not permitted'];
export const today = () => new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Accra',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export const plannedMinutes = s => s.routes.short*1.75 + s.routes.medium*3.5 + s.routes.long*7;
export const expired = (s, day=today()) => Boolean(s.expiry && s.expiry < day);
export function blockers(s,day=today()) {
  const result=[];
  if(s.permission!=='Granted')result.push(s.permission==='Denied'?'Site permission denied':'Site permission needed');
  else if(!s.permissionRef.trim())result.push('Permission evidence needed');
  if(expired(s,day))result.push('Site permission expired');
  if(s.approval!=='Approved')result.push(s.approval==='Changes requested'?'Client changes requested':s.approval==='Reapproval needed'?'Client reapproval needed':'Client approval needed');
  else if(!s.approvalRef.trim())result.push('Client approval evidence needed');
  if(plannedMinutes(s)<=0)result.push('Add planned routes');
  if(s.archived)result.push('Archived');
  return result;
}
export const ready = (s,day=today()) => blockers(s,day).length===0;
export function stage(s) {
  if(s.archived)return 'Archived';
  if(expired(s))return 'Permission expired';
  if(ready(s))return 'Ready to plan';
  if(s.permission==='Denied'||['Changes requested','Reapproval needed'].includes(s.approval))return 'Needs changes';
  if(s.permission!=='Granted'||!s.permissionRef.trim())return 'Site permission';
  if(s.approval!=='Approved'||!s.approvalRef.trim())return 'Client approval';
  return 'Routes needed';
}
export function totals(sites) {
 const active=sites.filter(s=>!s.archived), minutes=active.reduce((n,s)=>n+plannedMinutes(s),0);
 return {active,minutes,ready:active.filter(s=>ready(s)),readyMinutes:active.filter(s=>ready(s)).reduce((n,s)=>n+plannedMinutes(s),0),outdoor:active.filter(s=>s.type==='Outdoor').reduce((n,s)=>n+plannedMinutes(s),0),short:active.reduce((n,s)=>n+s.routes.short*1.75,0),medium:active.reduce((n,s)=>n+s.routes.medium*3.5,0),long:active.reduce((n,s)=>n+s.routes.long*7,0)};
}
export function blankSite(){return {id:crypto.randomUUID(),name:'',area:'',region:'Greater Accra',type:'Outdoor',activity:'Medium',owner:'Reez',contact:'',window:'',notes:'',routes:{short:0,medium:0,long:0},permission:'Not requested',permissionRef:'',expiry:'',approval:'Not submitted',approvalRef:'',rights:{photo:'Not requested',scan:'Not requested',drone:'Not requested'},example:false,archived:false,history:[]};}
export function seedWorkspace(){
 const specs=[['Kaneshie Market','Accra Central','Outdoor','High',6,2,1,'Granted','Approved'],['Makola Market','Accra Central','Outdoor','High',8,3,1,'Granted','Submitted'],['Jamestown','Accra Central','Outdoor','Medium',6,2,0,'Requested','Not submitted'],['Accra Mall','Spintex','Indoor','Medium',4,2,1,'Granted','Approved'],['University of Ghana','Legon','Outdoor','Low',8,4,2,'Granted','Submitted'],['Tema Fishing Harbour','Tema','Outdoor','High',6,3,1,'Requested','Not submitted']];
 return {schema:SCHEMA,revision:0,targetHours:100,updatedAt:new Date().toISOString(),sites:specs.map((a,i)=>({...blankSite(),id:'sample-'+i,name:a[0],area:a[1],type:a[2],activity:a[3],routes:{short:a[4],medium:a[5],long:a[6]},permission:a[7],approval:a[8],permissionRef:a[7]==='Granted'?'Example evidence — replace before real use':'',approvalRef:a[8]==='Approved'?'Example client decision — replace before real use':'',window:i===0?'06:30–09:00 · busy period':'Confirm with site contact',notes:'Illustrative planning record. No actual permission or booking is implied.',example:true,history:[{at:new Date().toISOString(),text:'Example record loaded'}]}))};
}
export function validateWorkspace(value){
 if(!value||value.schema!==SCHEMA||!Array.isArray(value.sites)||value.sites.length>5000)throw Error('Choose a Small Capture v1 workspace export (up to 5,000 sites).');
 if(typeof value.targetHours!=='number'||!Number.isFinite(value.targetHours)||value.targetHours<=0||value.targetHours>100000)throw Error('The target hours are invalid.');
 const ids=new Set();
 const sites=value.sites.map(s=>{
  if(!s||typeof s.id!=='string'||!s.id||s.id.length>100||ids.has(s.id))throw Error('Site IDs must be present and unique.');ids.add(s.id);
  for(const key of ['name','area','region','owner','contact','window','notes','permissionRef','approvalRef','expiry'])if(typeof s[key]!=='string'||s[key].length>10000)throw Error('A site contains invalid text fields.');
  if(!s.name.trim()||!s.area.trim()||!s.region.trim())throw Error('Each site needs a name, area and region.');
  if(!['Indoor','Outdoor'].includes(s.type)||!['Low','Medium','High'].includes(s.activity)||!PEOPLE.includes(s.owner)||!PERMISSION.includes(s.permission)||!APPROVAL.includes(s.approval))throw Error('A site contains an unsupported status.');
  if(!s.routes||['short','medium','long'].some(k=>!Number.isInteger(s.routes[k])||s.routes[k]<0||s.routes[k]>10000))throw Error('Route counts must be whole numbers between 0 and 10,000.');
  if(!s.rights||['photo','scan','drone'].some(k=>!RIGHTS.includes(s.rights[k])))throw Error('A site contains invalid rights.');
  if(s.expiry && (!/^\d{4}-\d{2}-\d{2}$/.test(s.expiry)||!Number.isFinite(Date.parse(s.expiry+'T00:00:00Z'))||new Date(s.expiry+'T00:00:00Z').toISOString().slice(0,10)!==s.expiry))throw Error('A permission expiry date is invalid.');
  if(typeof s.example!=='boolean'||typeof s.archived!=='boolean'||!Array.isArray(s.history)||s.history.length>500)throw Error('A site contains invalid record metadata.');
  for(const h of s.history)if(!h||typeof h.text!=='string'||h.text.length>10000||typeof h.at!=='string'||!Number.isFinite(Date.parse(h.at)))throw Error('A site history entry is invalid.');
  return {...s,history:s.history.map(h=>({at:h.at,text:h.text}))};
 });
 return {schema:SCHEMA,targetHours:value.targetHours,sites,revision:Number.isSafeInteger(value.revision)&&value.revision>=0?value.revision:0,updatedAt:typeof value.updatedAt==='string'?value.updatedAt:new Date().toISOString()};
}
