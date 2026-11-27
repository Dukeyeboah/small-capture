import {makeStore} from '../lib/store.js';
import {validateChangeRequest,ChangeError} from '../lib/changes.js';
let store;
export default async function handler(req,res){return handleWorkspace(req,res,process.env.DATABASE_URL?()=>store??=makeStore(process.env.DATABASE_URL):null);}
export async function handleWorkspace(req,res,getStore){
 res.setHeader('Cache-Control','no-store, max-age=0');res.setHeader('Content-Type','application/json; charset=utf-8');res.setHeader('X-Content-Type-Options','nosniff');
 const send=(status,data)=>{res.statusCode=status;res.end(JSON.stringify(data));};
 if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return send(405,{error:'Method not allowed.'});}
 if(!getStore)return send(503,{code:'not_configured',error:'The shared database is not connected yet.'});
 if(req.method==='POST'){
  if(!String(req.headers['content-type']||'').startsWith('application/json'))return send(415,{error:'Send JSON.'});
  if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)return send(403,{error:'Use this site to save changes.'});}catch{return send(403,{error:'Invalid origin.'});}}
 }
 try{
  const activeStore=getStore();
  if(req.method==='GET'){const workspace=await activeStore.read();if(req.headers['x-workspace-revision']===String(workspace.revision))return send(200,{unchanged:true,revision:workspace.revision});return send(200,{workspace});}
  if(Number(req.headers['content-length'])>2_000_000)return send(413,{error:'Save fewer records at once (maximum 2 MB).'});
  const raw=typeof req.body==='string'?req.body:JSON.stringify(req.body);
  if(!raw||Buffer.byteLength(raw)>2_000_000)return send(413,{error:'Save fewer records at once (maximum 2 MB).'});
  let input;try{input=JSON.parse(raw);}catch{return send(400,{error:'Invalid JSON.'});}
  validateChangeRequest(input);
  return send(200,{workspace:await activeStore.mutate(input)});
 }catch(error){if(error instanceof ChangeError)return send(error.status,{code:error.status===409?'conflict':'validation',error:error.message});
  console.error('Shared workspace request failed',{name:error.name,code:error.code||'unknown'});
  return send(503,{code:'unavailable',error:'Shared data is temporarily unavailable. Your draft has not been discarded; try again.'});
 }
}
