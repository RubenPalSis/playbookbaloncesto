import {useEffect,useRef,useState} from 'react';
import {z} from 'zod';
import {categories,levels,ages} from './model';
import {emptyPlanner,plannerSchema} from './planner-schema';
const texts=z.array(z.string().max(8000)).max(150);
const id=z.string().min(1).max(128);
const point=z.tuple([z.number().min(0).max(100),z.number().min(0).max(188)]);
const move=z.object({token:id,to:point,via:point.optional(),dashed:z.boolean().optional(),kind:z.enum(['move','dribble','pass','shot','screen','cut'])});
export const play=z.object({court:z.enum(['half','full']),tokens:z.array(z.object({id,kind:z.enum(['attack','defense','ball','cone','equipment']),label:z.string().max(50),color:z.string().regex(/^#[0-9a-f]{6}$/i).optional()})).max(60),frames:z.array(z.object({note:z.string().max(8000),positions:z.record(id,point),moves:z.array(move).max(120).optional()})).min(1).max(150)}).superRefine((p, ctx)=>{
  const tokens=new Set(p.tokens.map(t=>t.id)), bound=p.court==='half'?94:188;
  if(tokens.size!==p.tokens.length || p.frames.some(f=>Object.entries(f.positions).some(([k,v])=>!tokens.has(k)||v[1]>bound) || f.moves?.some(m=>!tokens.has(m.token)||m.to[1]>bound||(m.via?.[1]??0)>bound)))ctx.addIssue({code:'custom',message:'Diagrama fuera de pista o referencia inválida'});
});
export const drill=z.object({id,title:z.string().min(1).max(250),category:z.enum(categories),level:z.enum(levels),ages:z.array(z.enum(ages)).min(1),minutes:z.number().int().min(1).max(300),players:z.tuple([z.number().int().min(1).max(100),z.number().int().min(1).max(100)]),material:texts,description:z.string().min(1).max(8000),objectives:texts,variants:texts,corrections:texts,board:play}).refine(x=>x.players[0]<=x.players[1]);
const block=z.object({id,drill:id.optional(),name:z.string().min(1).max(250),minutes:z.number().int().min(1).max(300),cue:z.string().max(8000)});
export const session=z.object({id,title:z.string().min(1).max(250),ages:z.array(z.enum(ages)).min(1),category:z.string().max(250),objective:z.string().max(8000),blocks:z.array(block).max(100)});
const saved=z.object({id,title:z.string().min(1).max(250),board:play});
const folder=z.object({id,title:z.string().min(1).max(250),resources:z.array(id).max(3000)});
export const model=z.object({format:z.literal(1),drills:z.array(drill).max(2000),sessions:z.array(session).max(2000),plays:z.array(saved).max(2000),favorites:z.array(id).max(4000),folders:z.array(folder).max(500),tags:z.record(id,z.array(z.string().max(60)).max(20)),history:z.array(z.object({id,date:z.string().max(35)})).max(100),done:z.array(z.object({sessionId:id,date:z.string().max(35),title:z.string().max(250)})).max(10000),planner:plannerSchema.default(emptyPlanner),theme:z.enum(['light','dark']).default('light')});
export type Store=z.infer<typeof model>;
export const empty:Store={format:1,drills:[],sessions:[],plays:[],favorites:[],folders:[],tags:{},history:[],done:[],planner:emptyPlanner,theme:'light'};
let pending:Promise<IDBDatabase>|undefined;
function db(){
 if(!pending) pending=new Promise((resolve,reject)=>{
  const req=indexedDB.open('playbook-baloncesto',1);
  req.onupgradeneeded=()=>req.result.createObjectStore('workspaces');
  req.onerror=()=>reject(req.error); req.onsuccess=()=>resolve(req.result);
 });
 return pending;
}
export async function read(){const d=await db();return new Promise<Store>((resolve,reject)=>{
 const r=d.transaction('workspaces').objectStore('workspaces').get('current');
 r.onsuccess=()=>{try{resolve(r.result?model.parse(r.result):empty)}catch(e){reject(e)}};r.onerror=()=>reject(r.error);
});}
async function write(s:Store){const d=await db();return new Promise<void>((resolve,reject)=>{
 const t=d.transaction('workspaces','readwrite');t.onabort=t.onerror=()=>reject(t.error);t.oncomplete=()=>resolve();t.objectStore('workspaces').put(s,'current');
});}
export function useWorkspace(){
 const preference=():Store['theme']|null=>{try{const saved=localStorage.getItem('playbook:theme');return saved==='light'||saved==='dark'?saved:null;}catch{return null;}};
 const [store,set]=useState(()=>({...empty,theme:preference()??empty.theme})),[ready,readySet]=useState(false),[error,setError]=useState('');
 const current=useRef(store);
 useEffect(()=>{let mounted=true;read().then(s=>{if(mounted){const loaded={...s,theme:preference()??s.theme};current.current=loaded;set(loaded);readySet(true)}}).catch(()=>{if(mounted)setError('No se pudo leer el almacenamiento local. Revisa los permisos del navegador y vuelve a abrir la aplicación.');});return()=>{mounted=false};},[]);
 function update(change:(s:Store)=>Store){const s=change(current.current);if(s.theme!==current.current.theme){try{localStorage.setItem('playbook:theme',s.theme)}catch{/* IndexedDB remains the fallback. */}}current.current=s;set(s);write(s).then(()=>setError('')).catch(()=>setError('No se pudieron guardar los cambios en este navegador. Exporta una copia desde Mi colección.'));}
 return {store,update,ready,error};
}
export function download(data:BlobPart,name:string,type='application/json'){const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
