
import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {experiments} from './src/lab-data.ts';

const repo=new URL('../',import.meta.url), dist=new URL('./dist/',import.meta.url);
const template=readFileSync(new URL('index.html',dist),'utf8');
const write=(name:string,text:string) => writeFileSync(new URL(name,dist),text);
for(const e of experiments){
  const directory='deney/'+e.id+'/';
  mkdirSync(new URL(directory,dist),{recursive:true});
  const title='Deney '+e.id+' · '+e.title+' | Mantık Lab';
  const meta=e.intro.replaceAll('&','&amp;').replaceAll('"','&quot;');
  write(directory+'index.html',template.replace('<title>Mantık Lab · 8–13. deneyler</title>','<title>'+title+'</title>').replace(/<meta name="description" content="[^"]*">/,'<meta name="description" content="'+meta+'">'));
}
write('404.html',template.replace('<title>Mantık Lab · 8–13. deneyler</title>','<title>Deney bulunamadı | Mantık Lab</title>'));
copyFileSync(new URL('LICENSE',repo),new URL('LICENSE.txt',dist));
copyFileSync(new URL('public/lab-icon.svg',import.meta.url),new URL('lab-icon.svg',dist));
// Offer Corresponding Source for this exact network build without assuming a public Git remote.
// Include source, assets, examples, dependency lock and build scripts, not secrets or history.
const roots=['catalog','core','docs','fixtures','mcp','server','web','.github'];
const include=['.env.example','.gitignore','.gitattributes','LICENSE','README.md','package.json','package-lock.json','preview.mjs','tsconfig.json','vercel.json','wrangler.jsonc'];
function tree(directory:string):string[] {
 return readdirSync(new URL(directory+'/',repo),{withFileTypes:true}).flatMap(e=>{
   if(e.name==='dist'||e.name==='node_modules'||e.name==='.DS_Store'||e.name.startsWith('.env')||e.isSymbolicLink())return [];
   const child=directory+'/'+e.name;
   return e.isDirectory()?tree(child):[child];
 });
}
const archive=spawnSync('tar',['-czf',fileURLToPath(new URL('source.tar.gz',dist)),'-T','-'],{cwd:fileURLToPath(repo),input:[...include,...roots.flatMap(tree)].join('\n')+'\n',encoding:'utf8'});
if(archive.status!==0)throw new Error('Could not package source: '+(archive.stderr||archive.error));
console.log('Built six lab pages (8–13), an index, and the complete source archive.');
