import {useRef,useState} from 'react';
import {Court} from './board';
import {ages,total,uid,type Block,type Drill,type Session} from './model';
import {download} from './storage';
import {exportPdf} from './pdf';
import {Empty,Header} from './ui';
export function SessionPreview({item,lookup}:{item:Session;lookup:(id:string)=>Drill|undefined}){
 const ref=useRef<HTMLDivElement>(null),[status,setStatus]=useState(''),[busy,setBusy]=useState(false);
 const share=async()=>{
  const text=item.title+' · '+total(item.blocks)+' min\n'+item.objective+'\n\n'+item.blocks.map(b=>b.minutes+' min · '+b.name).join('\n');
  try{if(navigator.share){await navigator.share({title:item.title,text});setStatus('Sesión compartida.');}else if(navigator.clipboard){await navigator.clipboard.writeText(text);setStatus('Resumen copiado.');}else{download(text,'sesion.txt','text/plain');setStatus('Resumen descargado.');}}
  catch(e){if(!(e instanceof DOMException&&e.name==='AbortError')){download(text,'sesion.txt','text/plain');setStatus('Resumen descargado.');}}
 };
 return <><div className="row no-print"><button disabled={busy} onClick={async()=>{if(!ref.current)return;setBusy(true);try{await exportPdf(ref.current,item.title);setStatus('PDF generado.')}catch{setStatus('No se pudo generar el PDF.')}finally{setBusy(false)}}}>{busy?'Generando…':'Descargar PDF'}</button><button onClick={share}>Compartir resumen</button><button onClick={()=>download(JSON.stringify({kind:'playbook-session',session:item,drills:[...new Map(item.blocks.flatMap(b=>{const d=b.drill?lookup(b.drill):undefined;return d?[[d.id,d] as const]:[]})).values()]},null,2),'sesion-playbook.json')}>Exportar sesión editable</button></div><p className="status" role="status">{status}</p>
 <div ref={ref} className="timeline"><h2 data-pdf="title">{item.title}</h2><p data-pdf="text">{item.ages.join(' · ')} · {total(item.blocks)} minutos</p><p data-pdf="text">{item.objective}</p>
 {item.blocks.map((b,i)=>{const drill=b.drill?lookup(b.drill):undefined;
 return <section className="panel timeline-block" key={b.id}><span className="stepnum">{String(i+1).padStart(2,'0')}</span><div><h3 data-pdf="heading">{b.name} · {b.minutes} min</h3><p data-pdf="text">{b.cue}</p>{drill&&<><p data-pdf="text">{drill.description}</p><div className="tinycourt" data-pdf="court"><Court board={drill.board}/></div></>}{b.drill&&!drill&&<p className="alert" data-pdf="text">El ejercicio enlazado no está disponible en este dispositivo. Sustitúyelo en el editor para recuperar una explicación y un diagrama.</p>}</div></section>})}
 </div></>;
}
export function SessionEditor({initial,drills,onSave}:{initial?:Session;drills:Drill[];onSave:(s:Session)=>void}){
 const [value,setValue]=useState<Session>(()=>initial?structuredClone(initial):{id:'custom-'+uid(),title:'',objective:'',category:'Personalizada',ages:['Infantil'],blocks:[]}),[pick,setPick]=useState(''),[preview,toggle]=useState(false),[drag,setDrag]=useState(-1),[status,setStatus]=useState('');
 const patch=(p:Partial<Session>)=>setValue(v=>({...v,...p}));
 const modify=(index:number,p:Partial<Block>)=>setValue(v=>({...v,blocks:v.blocks.map((b,i)=>i===index?{...b,...p}:b)}));
 const reorder=(from:number,to:number)=>{if(from===to||from<0||to<0||to>=value.blocks.length)return;setValue(v=>{const b=[...v.blocks];const [x]=b.splice(from,1);b.splice(to,0,x);return {...v,blocks:b};});};
 const add=()=>{const d=drills.find(d=>d.id===pick);patch({blocks:[...value.blocks,{id:uid(),drill:d?.id,name:d?.title??'Bloque libre',minutes:d?.minutes??10,cue:''}]});setPick('')};
 return <><Header kicker="Taller de sesiones" title={initial?'Editar sesión':'Nueva sesión'} description="Combina recursos de la biblioteca con tus propios bloques." actions={<><button onClick={()=>toggle(!preview)}>{preview?'Volver al editor':'Vista previa'}</button><a className="button" href="#sesiones">Volver a sesiones</a></>}/>
 {preview?<SessionPreview item={value} lookup={id=>drills.find(d=>d.id===id)}/>:<form className="stack" onSubmit={e=>{e.preventDefault();if(!value.ages.length||!value.blocks.length){setStatus('Añade al menos una categoría y un bloque antes de guardar.');return;}onSave({...value,title:value.title.trim()});}}>
 <div className="panel form-grid"><label>Título<input required maxLength={200} value={value.title} onChange={e=>patch({title:e.target.value})}/></label><label>Enfoque<input maxLength={160} value={value.category} onChange={e=>patch({category:e.target.value})}/></label><label className="span">Objetivo de la sesión<textarea maxLength={8000} value={value.objective} onChange={e=>patch({objective:e.target.value})}/></label>
 <fieldset className="span"><legend>Categorías</legend><div className="row">{ages.map(age=><label className="pill-check" key={age}><input type="checkbox" checked={value.ages.includes(age)} onChange={e=>patch({ages:e.target.checked?[...value.ages,age]:value.ages.filter(x=>x!==age)})}/>{age}</label>)}</div></fieldset></div>
 <div className="bar panel"><h2>Bloques</h2><strong>{total(value.blocks)} min</strong></div>
 {!value.blocks.length&&<Empty>Añade un ejercicio o un bloque libre para empezar.</Empty>}
 {value.blocks.map((b,i)=><div className="panel form-grid session-block" key={b.id} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();reorder(drag,i);setDrag(-1)}}>
 <div className="span bar"><strong draggable onDragStart={e=>{setDrag(i);e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',String(i));}} onDragEnd={()=>setDrag(-1)}>⠿ Bloque {i+1}</strong><div className="row"><button type="button" aria-label={'Subir bloque '+(i+1)} disabled={!i} onClick={()=>reorder(i,i-1)}>↑</button><button type="button" aria-label={'Bajar bloque '+(i+1)} disabled={i===value.blocks.length-1} onClick={()=>reorder(i,i+1)}>↓</button><button type="button" className="danger" onClick={()=>patch({blocks:value.blocks.filter((_,k)=>k!==i)})}>Quitar</button></div></div>
 <label>Nombre del bloque<input required maxLength={250} value={b.name} onChange={e=>modify(i,{name:e.target.value})}/></label><label>Minutos<input required type="number" min={1} max={300} value={b.minutes||''} onChange={e=>modify(i,{minutes:e.target.valueAsNumber||0})}/></label><label className="span">Consigna para el entrenador<textarea maxLength={8000} value={b.cue} onChange={e=>modify(i,{cue:e.target.value})}/></label></div>)}
 <div className="panel row"><label className="grow">Ejercicio de la biblioteca<select value={pick} onChange={e=>setPick(e.target.value)}><option value="">Bloque libre</option>{drills.map(d=><option key={d.id} value={d.id}>{d.category} · {d.title}</option>)}</select></label><button type="button" onClick={add}>Añadir bloque</button></div>
 <div className="row"><button className="primary" type="submit">Guardar sesión</button><p role="status">{status}</p></div>
 </form>}</>;
}
