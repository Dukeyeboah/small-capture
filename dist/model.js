import {CATALOG} from './catalog.js';
export const SCHEMA = 2;
export const STORAGE_KEY = 'small-capture.workspace.v1';
export const REGIONS = ['Ahafo','Ashanti','Bono','Bono East','Central','Eastern','Greater Accra','North East','Northern','Oti','Savannah','Upper East','Upper West','Volta','Western','Western North'];
export const DAY_OPTIONS=['Not set','Weekday','Weekend','Any day'];
export const PERIOD_OPTIONS=['Not set','Morning','Afternoon','Evening','Any time'];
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
export function catalogSites(){return CATALOG.map(c=>({...blankSite(),id:'catalog-'+c.code,...c,notes:c.watchFor,history:[{at:new Date().toISOString(),text:'Proposed location added from Figma; permissions and duration mix unconfirmed',actor:'System'}]}));}
export function seedWorkspace(){return {schema:SCHEMA,revision:0,targetHours:100,updatedAt:new Date().toISOString(),sites:catalogSites(),batches:[],events:[],catalogVersion:1};}
export function addCatalog(workspace){
 if(workspace.catalogVersion===1)return workspace;
 const present=new Set(workspace.sites.map(s=>s.code||s.id));
 // Keep prior demonstration records and user edits separate from unapproved catalogue candidates.
 return {...workspace,catalogVersion:1,sites:[...workspace.sites,...catalogSites().filter(s=>!present.has(s.code)&&!present.has(s.id))]};
}
export const emptyVisit=()=>({days:'Not set',period:'Not set',start:'',end:''});
export function validateVisit(v){
 if(!v||!DAY_OPTIONS.includes(v.days)||!PERIOD_OPTIONS.includes(v.period))throw Error('Choose a visit day and period from the available options.');
 for(const k of ['start','end'])if(typeof v[k]!=='string'||(v[k]&&!/^([01]\d|2[0-3]):[0-5]\d$/.test(v[k])))throw Error('Choose a valid visit time.');
 if(Boolean(v.start)!==Boolean(v.end))throw Error('Choose both a start and end time, or leave both unset.');
 if(v.start&&v.end<=v.start)throw Error('End time must be after start time on the same day.');
 return v;
}
export function timeLabel(time){if(!time)return '';const [h,m]=time.split(':').map(Number);return `${h%12||12}:${String(m).padStart(2,'0')} ${h<12?'AM':'PM'}`;}
export function visitLabel(v){return [v.days==='Not set'?'':v.days,v.period==='Not set'?'':v.period,v.start?`${timeLabel(v.start)}–${timeLabel(v.end)}`:''].filter(Boolean).join(' · ');}
export function footageTotals(batches){const active=batches.filter(b=>!b.voided);return {captured:active.reduce((n,b)=>n+b.minutes,0),accepted:active.reduce((n,b)=>n+b.accepted,0),rejected:active.reduce((n,b)=>n+b.rejected,0),pending:active.reduce((n,b)=>n+b.minutes-b.accepted-b.rejected,0)};}
export function validateBatch(b,siteIds){
 if(!b||typeof b.id!=='string'||!b.id||b.id.length>100||!siteIds.has(b.siteId))throw Error('Choose a saved site for this footage record.');
 for(const k of ['reference','decisionRef','notes','date'])if(typeof b[k]!=='string'||b[k].length>10000)throw Error('Invalid footage text.');
 if(!b.reference.trim())throw Error('An original footage / batch reference is required.');
 if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||!Number.isFinite(Date.parse(b.date))||new Date(b.date+'T00:00:00Z').toISOString().slice(0,10)!==b.date)throw Error('Choose a valid capture date.');
 if(!PEOPLE.includes(b.operator))throw Error('Choose an operator.');
 if(typeof b.minutes!=='number'||!Number.isFinite(b.minutes)||b.minutes<=0||b.minutes>100000)throw Error('Captured minutes must be greater than zero.');
 for(const k of ['accepted','rejected'])if(typeof b[k]!=='number'||!Number.isFinite(b[k])||b[k]<0)throw Error('Decision minutes cannot be negative.');
 if(b.accepted+b.rejected>b.minutes+1e-8)throw Error('Accepted plus rejected minutes cannot exceed captured minutes.');
 if((b.accepted>0||b.rejected>0)&&!b.decisionRef.trim())throw Error('Add the written client decision reference.');
 if(typeof b.voided!=='boolean')throw Error('Invalid footage record state.');
 validateHistory(b.history);return b;
}
function validateHistory(history){
 if(!Array.isArray(history)||history.length>500)throw Error('Invalid change history.');
 for(const h of history)if(!h||typeof h.text!=='string'||h.text.length>10000||typeof h.at!=='string'||!Number.isFinite(Date.parse(h.at))||(h.actor!==undefined&&![...PEOPLE,'System','Unknown (earlier version)'].includes(h.actor)))throw Error('A history entry is invalid.');
}
export function validateWorkspace(value){
 if(!value||![1,SCHEMA].includes(value.schema)||!Array.isArray(value.sites)||value.sites.length>5000)throw Error('Choose a Small Capture workspace export (up to 5,000 sites).');
 if(typeof value.targetHours!=='number'||!Number.isFinite(value.targetHours)||value.targetHours<=0||value.targetHours>100000)throw Error('The target hours are invalid.');
 const ids=new Set();
 const sites=value.sites.map(s=>{
  if(!s||typeof s.id!=='string'||!s.id||s.id.length>100||ids.has(s.id))throw Error('Site IDs must be present and unique.');ids.add(s.id);
  for(const key of ['name','area','region','owner','contact','window','notes','permissionRef','approvalRef','expiry'])if(typeof s[key]!=='string'||s[key].length>10000)throw Error('A site contains invalid text fields.');
  if(!s.name.trim()||!s.area.trim()||!s.region.trim())throw Error('Each site needs a name, area and region.');
  if(!['Indoor','Outdoor','Mixed'].includes(s.type)||!['Low','Medium','High'].includes(s.activity)||!PEOPLE.includes(s.owner)||!PERMISSION.includes(s.permission)||!APPROVAL.includes(s.approval))throw Error('A site contains an unsupported status.');
  if(!s.routes||['short','medium','long'].some(k=>!Number.isInteger(s.routes[k])||s.routes[k]<0||s.routes[k]>10000))throw Error('Route counts must be whole numbers between 0 and 10,000.');
  if(!s.rights||['photo','scan','drone'].some(k=>!RIGHTS.includes(s.rights[k])))throw Error('A site contains invalid rights.');
  if(s.expiry && (!/^\d{4}-\d{2}-\d{2}$/.test(s.expiry)||!Number.isFinite(Date.parse(s.expiry+'T00:00:00Z'))||new Date(s.expiry+'T00:00:00Z').toISOString().slice(0,10)!==s.expiry))throw Error('A permission expiry date is invalid.');
  if(typeof s.example!=='boolean'||typeof s.archived!=='boolean'||!Array.isArray(s.history)||s.history.length>500)throw Error('A site contains invalid record metadata.');
  for(const h of s.history)if(!h||typeof h.text!=='string'||h.text.length>10000||typeof h.at!=='string'||!Number.isFinite(Date.parse(h.at)))throw Error('A site history entry is invalid.');
  for(const key of ['code','cluster','category','phase','watchFor'])if(s[key]!==undefined&&(typeof s[key]!=='string'||s[key].length>10000))throw Error('Invalid catalogue metadata.');
  if(s.proposedSequences!==undefined&&(!Number.isInteger(s.proposedSequences)||s.proposedSequences<0||s.proposedSequences>10000))throw Error('Invalid proposed sequence count.');
  validateHistory(s.history);
  if(s.visit)validateVisit(s.visit);
  return {...s,history:s.history.map(h=>({...h,actor:h.actor||'Unknown (earlier version)'}))};
 });
 const batches=value.batches||[],events=value.events||[];
 if(!Array.isArray(batches)||batches.length>10000)throw Error('Invalid footage records.');
 const batchIds=new Set(),refs=new Set();
 for(const b of batches){validateBatch(b,ids);const ref=b.reference.trim().toLowerCase();if(batchIds.has(b.id)||(!b.voided&&refs.has(ref)))throw Error('Footage IDs and active original references must be unique.');batchIds.add(b.id);if(!b.voided)refs.add(ref);}
 validateHistory(events);
 return {schema:SCHEMA,targetHours:value.targetHours,sites,batches,events,catalogVersion:value.catalogVersion===1?1:0,revision:Number.isSafeInteger(value.revision)&&value.revision>=0?value.revision:0,updatedAt:typeof value.updatedAt==='string'?value.updatedAt:new Date().toISOString()};
}
