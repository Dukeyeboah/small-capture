import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';
const root = resolve('dist');
const {default:workspaceHandler}=await import('./api/workspace.js');
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
createServer(async (req,res) => {
  try {
    if(new URL(req.url,'http://localhost').pathname==='/api/workspace'){let body='';for await(const chunk of req){body+=chunk;if(Buffer.byteLength(body)>2_000_000){res.writeHead(413);res.end();return;}}req.body=body;return workspaceHandler(req,res);}
    const path = resolve(root, '.' + decodeURIComponent(new URL(req.url,'http://localhost').pathname));
    if(path!==root && !path.startsWith(root+sep)) {res.writeHead(403);res.end();return;}
    const file=path===root?resolve(root,'index.html'):path;
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(body);
  } catch {res.writeHead(404);res.end('Not found');}
}).listen(4173,'127.0.0.1',()=>console.log('Small Capture: http://127.0.0.1:4173'));
