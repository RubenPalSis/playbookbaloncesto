import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const files=(await readdir('dist',{recursive:true,withFileTypes:true})).filter(x=>x.isFile()&&x.name!=='sw.js').map(x=>x.parentPath.slice(4)+'/'+x.name).sort();
const hash=createHash('sha256'); for(const f of files) hash.update(await readFile('dist'+f));
const version=hash.digest('hex').slice(0,12);
await writeFile('dist/sw.js',`
const NAME='playbook-${version}';
const scope=self.registration.scope;
const assets=${JSON.stringify(files)}.map(x=>new URL('.'+x,scope).href);
const index=new URL('index.html',scope).href;
self.addEventListener('install', e=>e.waitUntil(caches.open(NAME).then(c=>c.addAll(assets))));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('playbook-')&&k!==NAME).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch', e=>{
 const url=new URL(e.request.url);
 if(e.request.method!=='GET'||!url.href.startsWith(scope)) return;
 if(e.request.mode==='navigate'){e.respondWith(caches.open(NAME).then(async c=>await c.match(index,{ignoreVary:true})||fetch(e.request)));return;}
 if(assets.includes(url.href))e.respondWith(caches.open(NAME).then(async c=>await c.match(url.href,{ignoreVary:true})||fetch(e.request)));
});
`);
await writeFile('dist/version.json',JSON.stringify({version,revision:process.env.GITHUB_SHA??null}));
