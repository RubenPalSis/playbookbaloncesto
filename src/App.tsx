import {lazy,Suspense,useEffect,useMemo,useRef,useState,type FormEvent,type ReactNode} from 'react';
import {Court,BoardEditor} from './board';
import {drills as officialDrills,sessions as officialSessions,manuals,systems} from './content';
import {DrillCard,DrillDetail,DrillEditor,Library,ManualDetail,ResourceList} from './Library';
import {SessionEditor,SessionPreview} from './SessionEditor';
import {normalize,total,uid,type Drill,type Play,type Session} from './model';
import {download,drill as drillSchema,model,session as sessionSchema,useWorkspace,type Store} from './storage';
import {Empty,Header,Icon,Pagination,SearchField,type IconName} from './ui';
const Planning=lazy(()=>import('./Planning').then(m=>({default:m.Planning})));
const pages:[string,string,IconName][]=[['inicio','Inicio','home'],['ejercicios','Ejercicios','library'],['sesiones','Sesiones','calendar'],['pizarra','Pizarra','board'],['sistemas','Sistemas tácticos','target'],['manuales','Formación','book'],['scouting','Scouting','scout'],['planificacion','Planificación','chart'],['coleccion','Mi colección','folder']];
const baseIds=new Set([...officialDrills,...officialSessions,...systems,...manuals].map(x=>x.id));
const upsert=<T extends {id:string}>(xs:T[],item:T)=>xs.some(x=>x.id===item.id)?xs.map(x=>x.id===item.id?item:x):[item,...xs];
type Resource={id:string;title:string;description:string;type:string;route:string;search:string};
type InstallEvent=Event&{prompt:()=>Promise<void>;userChoice:Promise<{outcome:string}>};
const routeNow=()=>location.hash.replace(/^#\/?/,'').split('/').filter(Boolean).map(s=>{try{return decodeURIComponent(s)}catch{return s}});
const go=(route:string)=>{location.hash=route};
const confirmDelete=(what:string)=>window.confirm('¿Eliminar '+what+'? Esta acción no se puede deshacer.');
export default function App(){
 const {store,update,ready,error}=useWorkspace();
 const [route,setRoute]=useState(routeNow),[menu,setMenu]=useState(false),[search,setSearch]=useState(''),[notice,setNotice]=useState(''),[blockedDrill,setBlockedDrill]=useState<Session[]>([]),[install,setInstall]=useState<InstallEvent>(),[online,setOnline]=useState(navigator.onLine);
 const [view,id]=route.length?route:['inicio',''];
 const main=useRef<HTMLElement>(null),skipFocus=useRef(true);
 useEffect(()=>{const f=()=>{setRoute(routeNow());setMenu(false);setNotice('');setBlockedDrill([]);};window.addEventListener('hashchange',f);return()=>window.removeEventListener('hashchange',f);},[]);
 useEffect(()=>{if(!ready)return;if(skipFocus.current){skipFocus.current=false;return;}window.scrollTo(0,0);main.current?.focus({preventScroll:true});},[view,id,ready]);
 useEffect(()=>{document.documentElement.dataset.theme=store.theme},[store.theme]);
 useEffect(()=>{const capture=(e:Event)=>{e.preventDefault();setInstall(e as InstallEvent)}; const network=()=>setOnline(navigator.onLine);window.addEventListener('beforeinstallprompt',capture);window.addEventListener('online',network);window.addEventListener('offline',network);return()=>{window.removeEventListener('beforeinstallprompt',capture);window.removeEventListener('online',network);window.removeEventListener('offline',network);};},[]);
 const drills=useMemo(()=>[...store.drills,...officialDrills],[store.drills]), sessions=useMemo(()=>[...store.sessions,...officialSessions],[store.sessions]);
 const resources=useMemo<Resource[]>(()=>[
 ...drills.map(d=>({id:d.id,title:d.title,description:d.description,type:'Ejercicio',route:'ejercicio/'+d.id,search:[d.title,d.description,d.category,d.level,...d.ages,...d.objectives].join(' ')})),
 ...sessions.map(s=>({id:s.id,title:s.title,description:s.objective,type:'Sesión',route:'sesion/'+s.id,search:[s.title,s.category,s.objective,...s.ages].join(' ')})),
 ...systems.map(s=>({id:s.id,title:s.title,description:s.description,type:'Sistema',route:'sistema/'+s.id,search:[s.title,s.description,s.category].join(' ')})),
 ...manuals.map(s=>({id:s.id,title:s.title,description:s.summary,type:'Manual',route:'manual/'+s.id,search:[s.title,s.summary,...s.sections.map(x=>x.title)].join(' ')})),
 ...store.plays.map(s=>({id:s.id,title:s.title,description:s.board.frames.length+' fotogramas',type:'Jugada',route:'pizarra/'+s.id,search:s.title})),
 ],[drills,sessions,store.plays]);
 const byId=(i:string)=>resources.find(x=>x.id===i);
 const findDrill=(i:string)=>drills.find(d=>d.id===i);
 const mark=(i:string)=>update(s=>({...s,history:[{id:i,date:new Date().toISOString()},...s.history.filter(x=>x.id!==i)].slice(0,100)}));
 const resource=resources.find(r=>r.route===view+'/'+id);
 const resourceId=resource?.id;
 useEffect(()=>{if(ready&&resourceId)mark(resourceId)},[resourceId,ready]); // One entry per visit.
 const favorite=(i:string)=>update(s=>({...s,favorites:s.favorites.includes(i)?s.favorites.filter(x=>x!==i):[...s.favorites,i]}));
 const remove=(key:'drills'|'sessions'|'plays',i:string)=>update(s=>({...s,[key]:s[key].filter(x=>x.id!==i),favorites:s.favorites.filter(x=>x!==i),history:s.history.filter(x=>x.id!==i),folders:s.folders.map(f=>({...f,resources:f.resources.filter(x=>x!==i)}))}));
 const deleteDrill=(d:Drill)=>{
  const linked=sessions.filter(session=>session.blocks.some(block=>block.drill===d.id));
  if(linked.length){setBlockedDrill(linked);return;}
  if(confirmDelete('este ejercicio')){remove('drills',d.id);go('ejercicios')}
 };
 const saveDrill=(d:Drill)=>{const checked=drillSchema.safeParse({...d,material:d.material.filter(Boolean),objectives:d.objectives.filter(Boolean),variants:d.variants.filter(Boolean),corrections:d.corrections.filter(Boolean)});if(!checked.success){setNotice('Revisa la ficha y el diagrama antes de guardarlo.');return;}update(s=>({...s,drills:upsert(s.drills,checked.data)}));go('ejercicio/'+d.id)};
 const saveSession=(v:Session)=>{const check=sessionSchema.safeParse(v);if(!check.success||!v.title.trim()){setNotice('Revisa el título, las categorías y los tiempos de la sesión.');return;}update(s=>({...s,sessions:upsert(s.sessions,v)}));go('sesion/'+v.id)};
 const savePlay=(title:string,board:Play,i?:string)=>{const key=i||'play-'+uid();update(s=>({...s,plays:upsert(s.plays,{id:key,title,board})}));go('pizarra/'+key);setNotice('Jugada guardada en este dispositivo.')};
 useEffect(()=>{if(!menu)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setMenu(false);document.querySelector<HTMLButtonElement>('.mobile-menu')?.focus();}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close);},[menu]);
 const searchSubmit=(e:FormEvent)=>{e.preventDefault();if(search.trim())go('buscar/'+encodeURIComponent(search.trim()))};
 function actions(i:string,extras?:ReactNode){return <><button aria-pressed={store.favorites.includes(i)} onClick={()=>favorite(i)}><Icon name="star"/>{store.favorites.includes(i)?'En favoritos':'Favorito'}</button>{extras}<details className="resource-options"><summary>Organizar</summary><div className="panel stack"><label>Etiquetas (separadas por comas)<input key={(store.tags[i]??[]).join()} maxLength={700} defaultValue={(store.tags[i]??[]).join(', ')} onBlur={e=>{const tags=[...new Set(e.target.value.split(',').map(x=>x.trim().slice(0,60)).filter(Boolean))].slice(0,20);if(tags.join()!==(store.tags[i]??[]).join())update(s=>({...s,tags:{...s.tags,[i]:tags}}));}}/></label><div><strong>Carpetas</strong>{store.folders.length?store.folders.map(f=><label className="pill-check" key={f.id}><input type="checkbox" checked={f.resources.includes(i)} onChange={e=>update(s=>({...s,folders:s.folders.map(x=>x.id===f.id?{...x,resources:e.target.checked?[...x.resources,i]:x.resources.filter(y=>y!==i)}:x)}))}/>{f.title}</label>):<p>Crea una carpeta en <a href="#coleccion">Mi colección</a>.</p>}</div></div></details></>;}
 const d=id?findDrill(id):undefined, s=id?sessions.find(x=>x.id===id):undefined, t=id?systems.find(x=>x.id===id):undefined, m=id?manuals.find(x=>x.id===id):undefined, p=id?store.plays.find(x=>x.id===id):undefined;
 let content:ReactNode;
 if(!ready)content=<p className="loading" role="status">{error||'Abriendo tu cuaderno…'}</p>;
 else switch(view){
  case 'inicio':{
   const recent=store.history.slice(0,6).map(x=>byId(x.id)).filter((x):x is Resource=>!!x);
   const recommended=[officialDrills.find(x=>x.category==='Toma de decisiones'),officialDrills.find(x=>x.category==='Defensa'),officialDrills.find(x=>x.category==='Tiro')].filter((x):x is Drill=>!!x);
   content=<><section className="hero"><svg className="hero-court" viewBox="0 0 430 280" fill="none" aria-hidden="true"><rect x="22" y="12" width="386" height="255" rx="6"/><path d="M215 12v255M22 69a78 78 0 0 1 0 142m386-142a78 78 0 0 0 0 142M22 109h73v62H22m386-62h-73v62h73"/><circle cx="215" cy="139" r="44"/><path className="hero-trace" d="M64 178Q190 230 345 86M345 86l-24 4m24-4-7 24"/><circle className="hero-dot" cx="64" cy="178" r="10"/><circle className="hero-dot" cx="345" cy="86" r="10"/></svg><div className="hero-copy"><p className="eyebrow"><span className="signal"/> EL CUADERNO DEL ENTRENADOR</p><h1>Prepara el juego.<br/><em>Llévalo a pista.</em></h1><p>Diseña mejores entrenamientos, dibuja tus sistemas y ten tu trabajo a mano incluso sin conexión.</p><div className="row"><a className="button primary" href="#ejercicios">Explorar ejercicios <Icon name="arrow"/></a><a className="button inverse" href="#pizarra">Abrir pizarra</a></div></div></section>
   <div className="stat-grid">{[['library',officialDrills.length,'Ejercicios','ejercicios'],['calendar',officialSessions.length,'Sesiones de 90 min','sesiones'],['target',systems.length,'Sistemas tácticos','sistemas'],['book',manuals.length,'Manuales','manuales']].map(([icon,n,title,url])=><a href={'#'+url} className="stat panel" key={url}><Icon name={icon as IconName}/><div><strong>{n}</strong><span>{title}</span></div><Icon name="arrow" size={17}/></a>)}</div>
   <div className="section-title"><div><p className="eyebrow">Desde la biblioteca</p><h2>Ideas para el próximo entreno</h2></div><a href="#ejercicios">Ver todos <Icon name="arrow" size={16}/></a></div><div className="cards">{recommended.map(x=><DrillCard key={x.id} d={x} favorite={store.favorites.includes(x.id)} toggle={()=>favorite(x.id)}/>)}</div>
   {!!recent.length&&<section><div className="section-title"><h2>Vistos hace poco</h2></div><ResultList items={recent}/></section>}</>;break;
  }
  case 'ejercicios':content=<Library key={id} initialCategory={id} drills={drills} favorites={store.favorites} toggle={favorite} tags={store.tags}/>;break;
  case 'ejercicio':content=d&&<DrillDetail item={d} actions={actions(d.id,<><button onClick={()=>saveDrill({...structuredClone(d),id:'custom-'+uid(),title:d.title+' (copia)'})}>Duplicar</button>{!baseIds.has(d.id)&&<><a className="button" href={'#editar-ejercicio/'+d.id}>Editar</a><button className="danger" onClick={()=>deleteDrill(d)}>Eliminar</button></>}</>)}/>;break;
  case 'editar-ejercicio':content=(!id||d&&!baseIds.has(d.id))&&<DrillEditor key={id} initial={d} onSave={saveDrill}/>;break;
  case 'sesiones':content=<Sessions sessions={sessions} history={store.done} clear={index=>update(x=>({...x,done:x.done.filter((_,i)=>i!==index)}))}/>;break;
  case 'sesion':content=s&&<><Header kicker="Taller de sesiones" title={s.title} description={s.objective} actions={actions(s.id,<><button onClick={()=>saveSession({...structuredClone(s),id:'custom-'+uid(),title:s.title+' (copia)'})}>Duplicar</button>{!baseIds.has(s.id)&&<><a className="button" href={'#editar-sesion/'+s.id}>Editar</a><button className="danger" onClick={()=>{if(confirmDelete('esta sesión')){remove('sessions',s.id);go('sesiones')}}}>Eliminar</button></>}</>)}/>
  <div className="row session-tools"><button className="primary" onClick={()=>{update(x=>({...x,done:[{sessionId:s.id,title:s.title,date:new Date().toISOString()},...x.done]}));setNotice('Sesión registrada en el historial.')}}><Icon name="check"/>Registrar como realizada</button></div><SessionPreview key={s.id} item={s} lookup={findDrill}/></>;break;
  case 'editar-sesion':content=(!id||s&&!baseIds.has(s.id))&&<SessionEditor key={id} initial={s} drills={drills} onSave={saveSession}/>;break;
  case 'pizarra':
   content=(!id||p)&&<><Header kicker="Taller táctico" title={p?p.title:'Pizarra táctica'} description="Coloca fichas, dibuja recorridos y anima cada fase de la jugada." actions={p?actions(p.id,<><a className="button" href="#pizarra">Nueva jugada</a><button className="danger" onClick={()=>{if(confirmDelete('esta jugada')){remove('plays',p.id);go('pizarra')}}}>Eliminar</button></>):undefined}/>
   <div className="panel board-shell"><BoardEditor key={id} initial={p?.board} initialTitle={p?.title} onSave={(title,board)=>savePlay(title,board,p?.id)} onDuplicate={(title,board)=>savePlay(title,board)}/></div>
   {!!store.plays.length&&<><div className="section-title"><h2>Jugadas guardadas</h2></div><ResultList items={resources.filter(r=>r.type==='Jugada')}/></>}</>;break;
  case 'sistemas':content=<ResourceList key={view} items={systems} kind="sistema"/>;break;
  case 'sistema':content=t&&<DrillDetail item={t} actions={actions(t.id,<button onClick={()=>savePlay(t.title+' (copia)',structuredClone(t.board))}>Copiar a mi pizarra</button>)}/>;break;
  case 'manuales':content=<ResourceList key={view} items={manuals} kind="manual"/>;break;
  case 'manual':content=m&&<ManualDetail item={m} actions={actions(m.id)}/>;break;
  case 'scouting':case 'planificacion':content=<Suspense fallback={<p role="status">Abriendo el módulo…</p>}><Planning key={view} mode={view==='scouting'?'scouting':'planning'} data={store.planner} onChange={planner=>update(x=>({...x,planner}))}/></Suspense>;break;
  case 'buscar':content=<GlobalSearch key={id} q={id??''} items={resources} tags={store.tags}/>;break;
  case 'coleccion':content=<Collection data={store} update={update} items={resources}/>;break;
 }
 return <div className="app"><a className="skip" href="#main-content" onClick={e=>{e.preventDefault();main.current?.focus()}}>Saltar al contenido</a><aside className={'sidebar '+(menu?'open':'')} id="nav-sidebar"><a className="brand" href="#inicio"><span className="brand-icon"><Icon name="ball" size={25}/></span><span>PLAYBOOK<small>BALONCESTO</small></span></a>
 <nav aria-label="Navegación principal">{pages.map(([key,title,icon],i)=><div key={key}>{(i===1||i===6)&&<p className="nav-heading">{i===1?'RECURSOS Y PIZARRA':'TU EQUIPO'}</p>}<a href={'#'+key} aria-current={(view===key||(view==='ejercicio'&&key==='ejercicios')||(view==='sesion'&&key==='sesiones')||(view==='sistema'&&key==='sistemas')||(view==='manual'&&key==='manuales'))?'page':undefined} onClick={()=>setMenu(false)}><Icon name={icon} size={19}/>{title}</a></div>)}</nav>
 <div className="sidebar-bottom"><Icon name="ball" size={17}/> Hecho para entrenar</div></aside>
 {menu&&<button className="nav-overlay" aria-label="Cerrar menú" onClick={()=>setMenu(false)}/>}
 <div className="shell"><div className="top"><button className="icon-button mobile-menu" aria-label={menu?'Cerrar menú':'Abrir menú'} aria-expanded={menu} aria-controls="nav-sidebar" onClick={()=>setMenu(!menu)}><Icon name={menu?'close':'menu'}/></button><a className="mobile-logo" href="#inicio" aria-label="Playbook Baloncesto"><Icon name="ball"/></a>
 <form onSubmit={searchSubmit} role="search" className="top-search"><SearchField label="Buscar en Playbook" value={search} onChange={setSearch}/><button className="icon-button" aria-label="Buscar en todos los recursos"><Icon name="arrow"/></button></form>
 <div className="row top-actions"><span className="local"><span className="signal"/>{online?'Datos en este dispositivo':'Sin conexión'}</span>{install&&<button onClick={async()=>{await install.prompt();await install.userChoice;setInstall(undefined)}}>Instalar</button>}<button className="icon-button" aria-label={store.theme==='dark'?'Activar modo claro':'Activar modo oscuro'} onClick={()=>update(x=>({...x,theme:x.theme==='light'?'dark':'light'}))}><Icon name={store.theme==='dark'?'sun':'moon'}/></button></div></div>
 <main id="main-content" ref={main} tabIndex={-1} className="main">{error&&ready&&<p className="alert" role="alert">{error}</p>}{notice&&<p className="notice" role="status">{notice}</p>}{blockedDrill.length>0&&<div className="alert" role="alert"><strong>No se ha eliminado el ejercicio: sigue en uso.</strong><p>Quítalo o sustitúyelo en estas sesiones antes de eliminarlo:</p><ul>{blockedDrill.map(s=><li key={s.id}><a href={'#sesion/'+s.id}>{s.title}</a></li>)}</ul></div>}{content||<Empty>Recurso no encontrado. <a href="#inicio">Volver a inicio</a></Empty>}</main>
 <footer className="foot"><span>Playbook Baloncesto</span><span>Independiente · Sin cuenta · Almacenamiento local</span></footer></div></div>;
}
function ResultList({items}:{items:Resource[]}){return <div className="result-list">{items.map(x=><a className="panel result" href={'#'+x.route} key={x.id}><span className="chip">{x.type}</span><div><strong>{x.title}</strong><p>{x.description}</p></div><Icon name="arrow"/></a>)}</div>}
function GlobalSearch({q,items,tags}:{q:string;items:Resource[];tags:Store['tags']}){
 const [type,setType]=useState(''),[page,setPage]=useState(0);const query=normalize(q).split(/\s+/).filter(Boolean);const shown=items.filter(x=>(!type||x.type===type)&&query.every(w=>normalize(x.search+' '+(tags[x.id]??[]).join(' ')).includes(w)));
 return <><Header kicker="Buscador global" title={q?'Resultados para «'+q+'»':'Buscar en Playbook'} description={shown.length+' resultados en la biblioteca y tu colección.'}/><div className="panel filter"><label>Tipo de recurso<select value={type} onChange={e=>{setType(e.target.value);setPage(0)}}><option value="">Todos</option>{['Ejercicio','Sesión','Sistema','Manual','Jugada'].map(t=><option key={t}>{t}</option>)}</select></label></div>{shown.length?<ResultList items={shown.slice(page*18,page*18+18)}/>:<Empty>No se encontraron recursos.</Empty>}<Pagination page={page} pages={Math.ceil(shown.length/18)} onPage={setPage}/></>;
}
function Sessions({sessions,history,clear}:{sessions:Session[];history:Store['done'];clear:(index:number)=>void}){
 const [q,setQ]=useState(''),[f,setF]=useState(''),[p,setP]=useState(0),[tab,setTab]=useState('catalogo');const list=sessions.filter(x=>(!f||x.category===f)&&normalize(x.title+' '+x.objective+' '+x.ages.join(' ')).includes(normalize(q)));
 return <><Header kicker="Recursos / Sesiones" title="Sesiones de entrenamiento" description="Planes de 90 minutos listos para adaptar. Organiza los bloques y llévate un PDF a pista." actions={<a className="button primary" href="#editar-sesion"><Icon name="plus"/>Nueva sesión</a>}/>
 <div className="row section-tabs"><button aria-pressed={tab==='catalogo'} onClick={()=>setTab('catalogo')}>Catálogo</button><button aria-pressed={tab==='historial'} onClick={()=>setTab('historial')}>Historial de entrenamientos</button></div>
 {tab==='historial'?(history.length?<div className="result-list">{history.map((h,i)=><div className="panel bar" key={h.date+i}><div>{sessions.some(x=>x.id===h.sessionId)?<a href={'#sesion/'+h.sessionId}><strong>{h.title}</strong></a>:<strong>{h.title}</strong>}<p className="muted">{new Date(h.date).toLocaleString('es-ES')}</p></div><button className="danger" onClick={()=>{if(confirmDelete('esta entrada del historial'))clear(i)}}>Eliminar registro</button></div>)}</div>:<Empty>Cuando termines un entrenamiento, regístralo desde su ficha.</Empty>):<><div className="panel filter"><SearchField label="Buscar sesión por objetivo o categoría" value={q} onChange={x=>{setQ(x);setP(0)}}/><label>Enfoque<select value={f} onChange={e=>{setF(e.target.value);setP(0)}}><option value="">Todos</option>{[...new Set(sessions.map(s=>s.category))].map(x=><option key={x}>{x}</option>)}</select></label></div>
 {list.length?<div className="cards">{list.slice(p*12,p*12+12).map(x=><article className="card card-copy" key={x.id}><div className="bar"><span className="chip">{x.category||'Personalizada'}</span><span className="muted">{total(x.blocks)} min</span></div><h2><a href={'#sesion/'+x.id}>{x.title}</a></h2><p>{x.objective}</p><p className="meta">{x.ages.join(' · ')}</p></article>)}</div>:<Empty>No hay sesiones con esos filtros.</Empty>}<Pagination page={p} pages={Math.ceil(list.length/12)} onPage={setP}/></>}</>;
}
function Collection({data,update,items}:{data:Store;update:(x:(s:Store)=>Store)=>void;items:Resource[]}){
 const [tab,setTab]=useState('favoritos'),[name,setName]=useState(''),[msg,setMsg]=useState('');const [folder,setFolder]=useState('');
 const f=data.folders.find(x=>x.id===folder);
 const list=(tab==='favoritos'?data.favorites:tab==='recientes'?data.history.map(h=>h.id):tab==='mios'?[...data.drills,...data.sessions,...data.plays].map(x=>x.id):f?.resources??[]).map(id=>items.find(x=>x.id===id)).filter((x):x is Resource=>!!x);
 async function restore(file:File){
  if(file.size>15_000_000){setMsg('El archivo supera el límite de 15 MB.');return;}
  try{
   const incoming=JSON.parse(await file.text());
   if(incoming?.kind==='playbook-session'){
    const s=sessionSchema.parse(incoming.session), ds=drillSchema.array().max(100).parse(incoming.drills??[]), mapping=new Map<string,string>();
    const copies=ds.flatMap(d=>{if(baseIds.has(d.id))return [];const next='custom-'+uid();mapping.set(d.id,next);return [{...d,id:next}];});
    const v={...s,id:'custom-'+uid(),blocks:s.blocks.map(b=>({...b,drill:b.drill?mapping.get(b.drill)??b.drill:undefined}))};
    update(x=>({...x,sessions:[v,...x.sessions],drills:[...copies,...x.drills]}));setMsg('Sesión importada como copia editable.');return;
   }
   const v=model.parse(incoming);
   const check=(xs:{id:string}[])=>new Set(xs.map(x=>x.id)).size===xs.length;
   if(!check([...v.drills,...v.sessions,...v.plays])||!check(v.folders)||[...v.drills,...v.sessions,...v.plays].some(x=>baseIds.has(x.id)))throw Error();
   if(window.confirm('La copia sustituirá tus datos personales de este dispositivo. ¿Restaurarla?')){update(()=>v);setMsg('Copia restaurada.')}
  }catch{setMsg('Archivo incompatible o dañado. No se modificaron tus datos.');}
 }
 return <><Header kicker="Tu entorno" title="Mi colección" description="Favoritos, carpetas y datos de trabajo guardados en este navegador."/>
 <div className="panel bar"><div><strong>Copia de seguridad local</strong><p className="muted">El archivo completo incluye scouting y evaluaciones. Guárdalo de forma privada.</p></div><div className="row"><button onClick={()=>download(JSON.stringify(data,null,2),'copia-playbook-'+new Date().toISOString().slice(0,10)+'.json')}>Exportar copia</button><label className="button file-control">Importar JSON<input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void restore(file);e.target.value=''}}/></label></div></div>
 <p className="status" role="status">{msg}</p>
 <div className="row section-tabs">{[['favoritos','Favoritos'],['carpetas','Carpetas'],['recientes','Vistos hace poco'],['mios','Mis creaciones']].map(([k,title])=><button key={k} aria-pressed={tab===k} onClick={()=>setTab(k)}>{title}</button>)}</div>
 {tab==='carpetas'&&<div className="panel stack"><form className="row" onSubmit={e=>{e.preventDefault();if(!name.trim())return;const id='folder-'+uid();update(x=>({...x,folders:[...x.folders,{id,title:name.trim(),resources:[]}]}));setFolder(id);setName('')}}><label className="grow">Nombre de la nueva carpeta<input maxLength={150} value={name} onChange={e=>setName(e.target.value)}/></label><button className="primary">Crear carpeta</button></form><div className="row">{data.folders.map(x=><button aria-pressed={folder===x.id} onClick={()=>setFolder(x.id)} key={x.id}>{x.title} · {x.resources.length}</button>)}</div>{f&&<div className="row"><label className="grow">Cambiar nombre<input key={f.id} defaultValue={f.title} maxLength={150} onBlur={e=>{const title=e.target.value.trim();if(title&&title!==f.title)update(x=>({...x,folders:x.folders.map(z=>z.id===f.id?{...z,title}:z)}))}}/></label><button className="danger" onClick={()=>{if(confirmDelete('la carpeta (sus recursos se conservan)')){update(s=>({...s,folders:s.folders.filter(x=>x.id!==f.id)}));setFolder('')}}}>Eliminar carpeta</button></div>}</div>}
 {list.length?<ResultList items={list}/>:<Empty>{tab==='carpetas'?'Abre un recurso y elige «Organizar» para añadirlo a una carpeta.':'Todavía no hay recursos aquí.'}</Empty>}</>;
}
