import {neon} from '@neondatabase/serverless';
import {seedWorkspace,validateWorkspace} from '../dist/model.js';
import {applyChanges,ChangeError} from './changes.js';
import {createHash,webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
export function makeStore(connectionString){
 let setup;
 const sql=neon(connectionString);
 async function initialize(){if(!setup)setup=(async()=>{
  await sql`CREATE TABLE IF NOT EXISTS small_capture_workspace (id integer PRIMARY KEY CHECK (id=1), revision integer NOT NULL DEFAULT 0, document jsonb NOT NULL)`;
  await sql`CREATE TABLE IF NOT EXISTS small_capture_mutations (id text PRIMARY KEY, request_hash text NOT NULL, revision integer NOT NULL, created_at timestamptz NOT NULL DEFAULT now())`;
  await sql`INSERT INTO small_capture_workspace(id,revision,document) VALUES(1,0,${JSON.stringify(seedWorkspace())}::jsonb) ON CONFLICT(id) DO NOTHING`;
 })().catch(e=>{setup=undefined;throw e;});await setup;}
 async function read(){await initialize();const [row]=await sql`SELECT revision,document FROM small_capture_workspace WHERE id=1`;return validateWorkspace({...row.document,revision:row.revision});}
 async function mutate(request){await initialize();const hash=createHash('sha256').update(JSON.stringify(request)).digest('hex');
  for(let attempt=0;attempt<5;attempt++){
   const [prior]=await sql`SELECT request_hash FROM small_capture_mutations WHERE id=${request.mutationId}`;
   if(prior){if(prior.request_hash!==hash)throw new ChangeError('This save identifier was already used. Retry with a new save.',409);return read();}
   const current=await read(),next=applyChanges(current,request);
   try{const rows=await sql`WITH changed AS (
     UPDATE small_capture_workspace SET document=${JSON.stringify(next)}::jsonb, revision=${next.revision}
     WHERE id=1 AND revision=${current.revision} RETURNING revision,document
    ), logged AS (
     INSERT INTO small_capture_mutations(id,request_hash,revision) SELECT ${request.mutationId},${hash},revision FROM changed RETURNING id
    ) SELECT changed.document FROM changed JOIN logged ON true`;
    if(rows.length)return validateWorkspace(rows[0].document);
   }catch(e){if(e.code!=='23505')throw e;}
  }
  throw new ChangeError('Several people are saving at once. Please try again.',409);
 }
 return {read,mutate};
}
