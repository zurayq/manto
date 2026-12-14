
import {createServer} from 'node:http';
import {access,readFile} from 'node:fs/promises';

const root=new URL('./web/dist/',import.meta.url);
try { await access(new URL('index.html',root)); }
catch { console.error('Run npm ci and npm run build first.');process.exit(1); }
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.gz':'application/gzip'};
const port=Number(process.env.PORT??4173);
createServer(async(req,res)=>{
  if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{Allow:'GET, HEAD'});res.end();return;}
  const path=new URL(req.url??'/','http://localhost').pathname;
  const exp=/^\/deney\/(8|9|10|11|12|13)\/?$/.exec(path)?.[1];
  const allowed=path==='/'?'index.html':exp?'deney/'+exp+'/index.html':/^\/(?:assets\/[\w.-]+|lab-icon\.svg|source\.tar\.gz|LICENSE\.txt)$/.test(path)?path.slice(1):'404.html';
  let file=allowed,status=allowed==='404.html'?404:200,body;
  try{body=await readFile(new URL(file,root));}
  catch{status=404;file='404.html';body=await readFile(new URL(file,root));}
  res.writeHead(status,{'Content-Type':types[file.slice(file.lastIndexOf('.'))]??'application/octet-stream','X-Content-Type-Options':'nosniff'});
  res.end(req.method==='HEAD'?undefined:body);
}).listen(port,'127.0.0.1',()=>console.log('Mantık Lab: http://127.0.0.1:'+port));
