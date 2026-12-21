import { useState, type FormEvent, type ReactNode } from 'react'
import './planning.css'

type Game = {
  id: string; date: string; phase: 'Previo' | 'Posterior'; home: boolean;
  pointsFor: number | null; pointsAgainst: number | null; turnovers: number | null;
  offensiveRebounds: number | null; defensiveRebounds: number | null;
  threeMade: number | null; threeAttempted: number | null; notes: string;
}
type Rival = {
  id: string; name: string; category: string; strengths: string; weaknesses: string;
  players: string; offense: string; defense: string; strategy: string; games: Game[];
}
type Season = { id: string; name: string; from: string; to: string; goals: string; preseason: string }
type EventKind = 'Entrenamiento' | 'Partido' | 'Pretemporada' | 'Evaluación' | 'Descanso'
type Event = { id: string; season: string; title: string; date: string; time: string; minutes: number; kind: EventKind; place: string; goals: string }
type Objective = { id: string; season: string; title: string; player: string; date: string; measure: string; progress: number }
type Evaluation = { id: string; season: string; player: string; date: string; technique: number; tactics: number; physical: number; attitude: number; notes: string }
export type PlannerData = { rivals: Rival[]; seasons: Season[]; events: Event[]; objectives: Objective[]; evaluations: Evaluation[] }
export const emptyPlanner: PlannerData = { rivals: [], seasons: [], events: [], objectives: [], evaluations: [] }
type Change = (data: PlannerData) => void
const categories = ['Prebenjamín','Benjamín','Alevín','Infantil','Cadete','Junior','Sub-22','Sénior']
const kinds: EventKind[] = ['Entrenamiento','Partido','Pretemporada','Evaluación','Descanso']
const dateFormatter = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium' })
const monthFormatter = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' })
const pretty = (date: string) => date ? dateFormatter.format(new Date(date + 'T12:00:00')) : 'Sin fecha'
const pad = (n: number) => String(n).padStart(2, '0')
const iso = (date: Date) => [date.getFullYear(),pad(date.getMonth()+1),pad(date.getDate())].join('-')
const inputDate = (date: string) => new Date(date + 'T12:00:00')
const today = () => iso(new Date())
const uuid = () => crypto.randomUUID()
const byDate = <T extends {date:string}>(xs: T[]) => [...xs].sort((a,b) => a.date.localeCompare(b.date))
const change = <T extends { id: string }>(xs: T[], item: T) => xs.some(x => x.id === item.id) ? xs.map(x => x.id === item.id ? item : x) : [...xs,item]
const remove = <T extends { id:string }>(xs:T[], id:string) => xs.filter(x => x.id !== id)
const submit = (doSave: () => void) => (e:FormEvent<HTMLFormElement>) => { e.preventDefault(); doSave() }
const metrics = [
  ['pointsFor','Puntos a favor'], ['pointsAgainst','Puntos en contra'], ['turnovers','Pérdidas'],
  ['offensiveRebounds','Rebotes ofensivos'], ['defensiveRebounds','Rebotes defensivos'],
  ['threeMade','Triples anotados'], ['threeAttempted','Triples intentados']
] as const
const scores = [['technique','Técnica'], ['tactics','Táctica'], ['physical','Preparación física'], ['attitude','Actitud']] as const
const blankGame = (): Game => ({ id:uuid(),date:today(),phase:'Previo',home:true,pointsFor:null,pointsAgainst:null,turnovers:null,offensiveRebounds:null,defensiveRebounds:null,threeMade:null,threeAttempted:null,notes:'' })
const blankRival = (): Rival => ({ id:uuid(),name:'',category:'Junior',strengths:'',weaknesses:'',players:'',offense:'',defense:'',strategy:'',games:[] })
const blankSeason = (): Season => ({ id:uuid(),name:'',from:today(),to:'',goals:'',preseason:'' })
const blankEvent = (season:string,date=today()):Event => ({ id:uuid(),season,title:'',date,time:'',minutes:90,kind:'Entrenamiento',place:'',goals:'' })
const blankObjective = (season:string):Objective => ({ id:uuid(),season,title:'',player:'',date:today(),measure:'',progress:0 })
const blankEvaluation = (season:string):Evaluation => ({ id:uuid(),season,player:'',date:today(),technique:3,tactics:3,physical:3,attitude:3,notes:'' })
const rivalNotes = [['strengths','Fortalezas'], ['weaknesses','Debilidades'], ['players','Jugadores destacados'], ['offense','Sistemas ofensivos'], ['defense','Sistemas defensivos'], ['strategy','Estrategia de partido']] as const

function Field({label,children}:{label:string;children:ReactNode}) {
  return <label className="pb-field"><span>{label}</span>{children}</label>
}
function Text({label,value,set,required=false}:{label:string;value:string;set:(s:string)=>void;required?:boolean}) {
  return <Field label={label}><input value={value} onChange={e=>set(e.target.value)} required={required} maxLength={140} /></Field>
}
function Notes({label,value,set}:{label:string;value:string;set:(s:string)=>void}) {
  return <Field label={label}><textarea rows={3} value={value} onChange={e=>set(e.target.value)} maxLength={5000} /></Field>
}
function Delete({what,act}:{what:string;act:()=>void}) {
  return <button type="button" className="danger" onClick={()=>{ if (window.confirm('¿Eliminar ' + what + '?')) act() }}>Eliminar</button>
}
function Blank({children}:{children:ReactNode}) { return <p className="pb-muted">{children}</p> }

type Section = [heading:string, body:string]
async function makeReport(title:string, sections:Section[]) {
  const { jsPDF } = await import('jspdf')
  const pdf = new jsPDF({orientation:'portrait', unit:'mm', format:'a4'})
  const start = () => {
    pdf.setFillColor(23, 37, 58).rect(0,0,210,14,'F')
    pdf.setFont('helvetica','bold').setFontSize(11).setTextColor(255,255,255).text('PLAYBOOK BALONCESTO',14,9)
    pdf.setFont('helvetica','normal').setFontSize(9).setTextColor(90,100,119).text(String(pdf.getNumberOfPages()),196,288,{align:'right'})
    pdf.setTextColor(23,37,58)
  }
  start()
  let y=25
  const lines = (text:string,size:number,lineHeight:number,bold:boolean) => {
    pdf.setFont('helvetica',bold?'bold':'normal').setFontSize(size)
    for (const line of pdf.splitTextToSize(text||'Sin anotaciones',182) as string[]) {
      if(y>274){pdf.addPage();start();pdf.setFont('helvetica',bold?'bold':'normal').setFontSize(size);y=25}
      pdf.text(line,14,y); y+=lineHeight
    }
  }
  lines(title,20,8,true); y+=3
  for (const [heading,body] of sections) {
    if(y>259){pdf.addPage();start();y=25}
    lines(heading,13,6,true); lines(body,10,5,false); y+=5
  }
  pdf.save(title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,90)+'.pdf')
}
function ReportButton({title,sections}:{title:string;sections:Section[]}) {
  const [status,set]=useState('')
  const [busy,setBusy]=useState(false)
  return <><button type="button" disabled={busy} onClick={async()=>{setBusy(true);set('');try { await makeReport(title,sections) } catch {set('No se pudo generar el PDF. Vuelve a intentarlo.')} finally {setBusy(false)} }}>{busy?'Generando…':'Descargar PDF'}</button>{status&&<span role="alert">{status}</span>}</>
}

function Scout({data,onChange}:{data:PlannerData;onChange:Change}) {
  const [draft,setDraft] = useState<Rival|null>(null)
  const [active,setActive] = useState('')
  const [game,setGame] = useState<Game|null>(null)
  const [query,setQuery] = useState('')
  const selected = data.rivals.find(x=>x.id===active)
  const save = (next:Rival) => onChange({...data,rivals:change(data.rivals,next)})
  const open = (id:string) => {setActive(id);setGame(null);setDraft(null)}
  const gameBody = (g:Game) => [
    g.home?'Local':'Visitante',
    ...metrics.filter(([k])=>g[k]!==null).map(([k,label])=>label+': '+g[k]),
    g.threeAttempted && g.threeMade!==null ? 'Acierto de tres: '+Math.round(100*g.threeMade/g.threeAttempted)+'%' : '',
    g.notes
  ].filter(Boolean).join('\n')
  return <section className="pb-workspace">
    <div className="pb-header"><div><h2>Scouting de rivales</h2><p>Del informe previo a la revisión del partido, en una misma ficha.</p></div><button className="primary" type="button" onClick={()=>{setDraft(blankRival());setGame(null)}}>Nuevo rival</button></div>
    <div className="pb-split">
      <aside className="panel pb-panel"><Field label="Buscar rival"><input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Equipo o categoría" /></Field>
        <div className="pb-list">{data.rivals.filter(x=>(x.name+' '+x.category).toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())).map(x=>
          <button type="button" className="pb-list-item" key={x.id} aria-pressed={x.id===active} onClick={()=>open(x.id)}><strong>{x.name}</strong><span>{x.category} · {x.games.length} informes</span></button>)}</div>
        {!data.rivals.length&&<Blank>Crea una ficha para preparar tu próximo partido.</Blank>}
      </aside>
      <div className="pb-stack">
        {draft ? <form className="panel pb-panel pb-stack" onSubmit={submit(()=>{if(!draft.name.trim())return;save({...draft,name:draft.name.trim()});open(draft.id)})}>
          <h3>{data.rivals.some(x=>x.id===draft.id)?'Editar rival':'Nueva ficha rival'}</h3>
          <div className="pb-fields"><Text label="Equipo" required value={draft.name} set={name=>setDraft({...draft,name})} /><Field label="Categoría"><select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></Field></div>
          <div className="pb-fields">{rivalNotes.map(([key,label])=><Notes key={key} label={label} value={draft[key]} set={value=>setDraft({...draft,[key]:value})} />)}</div>
          <div className="pb-actions"><button className="primary">Guardar rival</button><button type="button" onClick={()=>setDraft(null)}>Cancelar</button></div>
        </form> : selected ? <>
          <section className="panel pb-panel pb-stack">
            <div className="pb-header"><div><h3>{selected.name}</h3><span className="pb-muted">{selected.category}</span></div><div className="pb-actions">
              <button type="button" onClick={()=>setDraft(structuredClone(selected))}>Editar</button>
              <ReportButton title={'Scouting: '+selected.name} sections={[[ 'Categoría', selected.category ],...rivalNotes.map(([key,label]):Section=>[label,selected[key]]),...byDate(selected.games).map((g):Section=>[g.phase+' · '+pretty(g.date),gameBody(g)])]} />
              <Delete what={'la ficha de '+selected.name+' y sus informes'} act={()=>{onChange({...data,rivals:remove(data.rivals,selected.id)});open('')}} />
            </div></div>
            <dl className="pb-fields pb-defs">{rivalNotes.map(([key,label])=><div key={key}><dt>{label}</dt><dd>{selected[key]||'Sin anotaciones'}</dd></div>)}</dl>
          </section>
          <section className="panel pb-panel pb-stack"><div className="pb-header"><h3>Informes de partido</h3><button type="button" onClick={()=>setGame(blankGame())}>Nuevo informe</button></div>
            {game&&<GameEditor game={game} set={setGame} save={()=>{save({...selected,games:change(selected.games,game)});setGame(null)}} />}
            {!selected.games.length&&!game&&<Blank>Añade un previo o registra el resultado y lo que aprendiste del partido.</Blank>}
            {byDate(selected.games).reverse().map(g=><article className="pb-entry" key={g.id}>
              <div><h4>{g.phase} · {pretty(g.date)}</h4><p>{gameBody(g)}</p></div><div className="pb-actions">
                <button type="button" onClick={()=>setGame({...g})}>Editar informe</button>
                <ReportButton title={g.phase+' · '+selected.name+' · '+pretty(g.date)} sections={[[ 'Plan de partido',selected.strategy ],['Observaciones y estadísticas',gameBody(g)]]} />
                <Delete what="este informe" act={()=>{save({...selected,games:remove(selected.games,g.id)});if(game?.id===g.id)setGame(null)}} />
              </div></article>)}
          </section>
        </>:<section className="panel pb-panel"><Blank>Selecciona un rival o empieza por crear una ficha.</Blank></section>}
      </div>
    </div>
  </section>
}

function GameEditor({game,set,save}:{game:Game;set:(g:Game|null)=>void;save:()=>void}) {
  const incorrect = game.threeAttempted!==null&&game.threeMade!==null&&game.threeMade>game.threeAttempted
  return <form className="pb-stack pb-entry pb-form" onSubmit={submit(()=>{if(!incorrect)save()})}>
    <div className="pb-fields"><Field label="Fecha"><input type="date" required value={game.date} onChange={e=>set({...game,date:e.target.value})} /></Field>
      <Field label="Tipo de informe"><select value={game.phase} onChange={e=>set({...game,phase:e.target.value as Game['phase']})}><option>Previo</option><option>Posterior</option></select></Field>
      <Field label="Condición"><select value={game.home?'Local':'Visitante'} onChange={e=>set({...game,home:e.target.value==='Local'})}><option>Local</option><option>Visitante</option></select></Field></div>
    <div className="pb-fields">{metrics.map(([key,label])=><Field key={key} label={label}><input type="number" min={0} max={999} step={1} value={game[key]??''} onChange={e=>set({...game,[key]:e.target.value===''?null:e.target.valueAsNumber})} /></Field>)}</div>
    {incorrect&&<p role="alert">Los triples anotados no pueden superar los intentados.</p>}
    <Notes label={game.phase==='Previo'?'Consignas y aspectos a observar':'Lectura del partido y ajustes'} value={game.notes} set={notes=>set({...game,notes})} />
    <div className="pb-actions"><button className="primary" disabled={incorrect}>Guardar informe</button><button type="button" onClick={()=>set(null)}>Cancelar</button></div>
  </form>
}

type View = 'Semana' | 'Mes' | 'Año' | 'Pretemporada'
const weekDay = ['Lun','Mar','Mié','Jue','Vie','Sáb','Dom']
const dateAdd = (date:Date,days:number) => new Date(date.getFullYear(),date.getMonth(),date.getDate()+days,12)
const weekStart = (date:Date) => dateAdd(date,-((date.getDay()+6)%7))
function Calendar({events,add,edit}:{events:Event[];add:(date:string)=>void;edit:(ev:Event)=>void}) {
  const [view,setView]=useState<View>('Semana')
  const [anchor,setAnchor]=useState(today)
  const date=inputDate(anchor)
  const y=date.getFullYear(), m=date.getMonth()
  const move=(d:number)=>{
    if(view==='Semana')setAnchor(iso(dateAdd(date,7*d)))
    else if(view==='Mes')setAnchor(iso(new Date(y,m+d,1,12)))
    else setAnchor(iso(new Date(y+d,m,1,12)))
  }
  const startOfWeek=weekStart(date), startOfMonth=weekStart(new Date(y,m,1,12))
  const days=view==='Semana'?7:Math.ceil((((new Date(y,m,1,12).getDay()+6)%7)+new Date(y,m+1,0,12).getDate())/7)*7
  const byDay=new Map<string,Event[]>()
  function dateGroup(event:Event) {
    const same=byDay.get(event.date)??[]
    same.push(event)
    byDay.set(event.date,same)
  }
  ;[...events].sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).forEach(dateGroup)
  const listDay=(ds:string, showFull:boolean)=> (byDay.get(ds)??[]).map(ev=><button type="button" className="pb-cal-event" title={ev.title} key={ev.id} onClick={()=>edit(ev)}><span>{ev.time||'·'}</span><strong>{ev.title}</strong>{showFull&&<small>{ev.kind} · {ev.minutes} min{ev.place?' · '+ev.place:''}</small>}</button>)
  return <section className="panel pb-panel pb-stack">
    <div className="pb-header"><h3>Calendario</h3><button type="button" className="primary" onClick={()=>add(anchor)}>Añadir actividad</button></div>
    <div className="pb-actions" aria-label="Vista de calendario">{(['Semana','Mes','Año','Pretemporada'] as View[]).map(v=><button type="button" key={v} aria-pressed={view===v} onClick={()=>setView(v)}>{v}</button>)}</div>
    {view!=='Pretemporada'&&<div className="pb-header">
      <strong aria-live="polite">{view==='Semana'?pretty(iso(startOfWeek))+' – '+pretty(iso(dateAdd(startOfWeek,6))):view==='Mes'?monthFormatter.format(date):y}</strong>
      <div className="pb-actions"><button type="button" aria-label="Periodo anterior" onClick={()=>move(-1)}>‹</button><button type="button" onClick={()=>setAnchor(today())}>Hoy</button><button type="button" aria-label="Periodo siguiente" onClick={()=>move(1)}>›</button></div>
    </div>}
    {view==='Año' ? <div className="pb-year">
      {Array.from({length:12},(_,i)=>{
        const month=iso(new Date(y,i,1,12)),prefix=month.slice(0,7)
        const count=events.filter(ev=>ev.date.startsWith(prefix)).length
        return <button type="button" key={month} onClick={()=>{setAnchor(month);setView('Mes')}}><strong>{monthFormatter.format(inputDate(month))}</strong><span>{count} {count===1?'actividad':'actividades'}</span></button>
      })}
    </div> : view==='Pretemporada' ? <div className="pb-stack">
      {events.filter(e=>e.kind==='Pretemporada').length?byDate(events.filter(e=>e.kind==='Pretemporada')).map(ev=><button type="button" className="pb-list-item" key={ev.id} onClick={()=>edit(ev)}><strong>{ev.title}</strong><span>{pretty(ev.date)} · {ev.minutes} min</span></button>):<Blank>No hay actividades de pretemporada. Elige ese tipo al añadir una actividad.</Blank>}
    </div> : <div className={view==='Semana'?'pb-calendar pb-week':'pb-calendar pb-month'}>
      {view==='Mes'&&weekDay.map(d=><div key={d} className="pb-day-label">{d}</div>)}
      {Array.from({length:days},(_,n)=>{
        const day=dateAdd(view==='Mes'?startOfMonth:startOfWeek,n)
        const ds=iso(day)
        return <div key={ds} className={'pb-day'+(view==='Mes'&&day.getMonth()!==m?' pb-outside':'')+(ds===today()?' pb-today':'')}>
          <button type="button" className="pb-day-add" aria-label={'Añadir actividad el '+pretty(ds)} onClick={()=>add(ds)}><span>{view==='Semana'?weekDay[n]+' ':''}{day.getDate()}</span><span aria-hidden="true">+</span></button>
          {listDay(ds,view==='Semana')}
        </div>
      })}
    </div>}
  </section>
}

function Planner({data,onChange}:{data:PlannerData;onChange:Change}) {
  const [season,setSeason]=useState('')
  const [tab,setTab]=useState<'Calendario'|'Objetivos'|'Evaluaciones'>('Calendario')
  const [seasonDraft,setSeasonDraft]=useState<Season|null>(null)
  const [event,setEvent]=useState<Event|null>(null)
  const [objective,setObjective]=useState<Objective|null>(null)
  const [evaluation,setEvaluation]=useState<Evaluation|null>(null)
  const [player,setPlayer]=useState('')
  const scope=data.seasons.find(x=>x.id===season)
  const events=data.events.filter(x=>!season||season===x.season)
  const objectives=data.objectives.filter(x=>!season||season===x.season)
  const evaluations=byDate(data.evaluations.filter(x=>!season||season===x.season))
  const uniquePlayers=[...new Set(evaluations.map(x=>x.player))].sort((a,b)=>a.localeCompare(b,'es'))
  const playerRows=player?evaluations.filter(x=>x.player===player):evaluations
  const evalBody=(ev:Evaluation)=> scores.map(([k,label])=>label+': '+ev[k]+'/5').join(' · ')+'\n'+ev.notes
  const first=playerRows[0],last=playerRows.at(-1)
  const delSeason=(id:string)=> {
    const detach=<T extends {season:string}>(xs:T[])=>xs.map(x=>x.season===id?{...x,season:''}:x)
    onChange({...data,seasons:remove(data.seasons,id),events:detach(data.events),objectives:detach(data.objectives),evaluations:detach(data.evaluations)})
    setSeason('');setSeasonDraft(null);setEvent(null);setEvaluation(null);setObjective(null)
  }
  const seasonField=(value:string,set:(next:string)=>void)=><Field label="Temporada"><select value={value} onChange={e=>set(e.target.value)}><option value="">Sin asignar</option>{data.seasons.map(x=><option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
  const dataSections:Section[]=[
    ...(!player&&scope?[['Temporada',pretty(scope.from)+' – '+pretty(scope.to)+'\n'+scope.goals],['Plan de pretemporada',scope.preseason]] as Section[]:[]),
    ...objectives.filter(o=>!player||o.player===player).map((o):Section=>[o.title,o.progress+'% · '+(o.player||'Equipo')+' · '+pretty(o.date)+'\n'+o.measure]),
    ...playerRows.map((ev):Section=>[ev.player+' · '+pretty(ev.date),evalBody(ev)]),
  ]
  return <section className="pb-workspace">
    <div className="pb-header"><div><h2>Planificación deportiva</h2><p>Temporadas, calendario de pista y seguimiento de la evolución.</p></div><button type="button" className="primary" onClick={()=>setSeasonDraft(blankSeason())}>Nueva temporada</button></div>
    <div className="panel pb-panel pb-stack">
      <div className="pb-header"><Field label="Ver temporada"><select value={season} onChange={e=>{setSeason(e.target.value);setEvent(null);setObjective(null);setEvaluation(null);setPlayer('');setSeasonDraft(null)}}><option value="">Todas las temporadas</option>{[...data.seasons].sort((a,b)=>b.from.localeCompare(a.from)).map(x=><option key={x.id} value={x.id}>{x.name}{x.to&&x.to<today()?' · Histórica':''}</option>)}</select></Field>
        <div className="pb-actions">{scope&&<><button type="button" onClick={()=>setSeasonDraft({...scope})}>Editar temporada</button><Delete what={'la temporada '+scope.name+' (sus registros quedarán sin asignar)'} act={()=>delSeason(scope.id)} /></>}
         <ReportButton title={player?'Progreso: '+player:'Progreso deportivo'+(scope?' · '+scope.name:'')} sections={dataSections} /></div></div>
      {scope&&!seasonDraft&&<dl className="pb-fields pb-defs"><div><dt>Periodo</dt><dd>{pretty(scope.from)} – {pretty(scope.to)}</dd></div><div><dt>Objetivos de temporada</dt><dd>{scope.goals||'Sin anotaciones'}</dd></div><div><dt>Pretemporada</dt><dd>{scope.preseason||'Sin anotaciones'}</dd></div></dl>}
      {seasonDraft&&<form className="pb-stack" onSubmit={submit(()=>{
        if(!seasonDraft.name.trim()||seasonDraft.to<seasonDraft.from)return
        onChange({...data,seasons:change(data.seasons,{...seasonDraft,name:seasonDraft.name.trim()})})
        setSeason(seasonDraft.id);setSeasonDraft(null)
      })}>
        <div className="pb-fields"><Text label="Nombre de la temporada" required value={seasonDraft.name} set={name=>setSeasonDraft({...seasonDraft,name})} /><Field label="Desde"><input type="date" required value={seasonDraft.from} onChange={e=>setSeasonDraft({...seasonDraft,from:e.target.value})} /></Field><Field label="Hasta"><input type="date" required min={seasonDraft.from||undefined} value={seasonDraft.to} onChange={e=>setSeasonDraft({...seasonDraft,to:e.target.value})} /></Field></div>
        <div className="pb-fields"><Notes label="Objetivos de temporada" value={seasonDraft.goals} set={goals=>setSeasonDraft({...seasonDraft,goals})} /><Notes label="Plan de pretemporada" value={seasonDraft.preseason} set={preseason=>setSeasonDraft({...seasonDraft,preseason})} /></div>
        <div className="pb-actions"><button className="primary">Guardar temporada</button><button type="button" onClick={()=>setSeasonDraft(null)}>Cancelar</button></div>
      </form>}
    </div>
    <div className="pb-actions" aria-label="Apartados de planificación">{(['Calendario','Objetivos','Evaluaciones'] as const).map(x=><button type="button" key={x} aria-pressed={tab===x} onClick={()=>setTab(x)}>{x}</button>)}</div>
    {tab==='Calendario'&&<>
      {event&&<form className="panel pb-panel pb-stack" onSubmit={submit(()=>{
        if(!event.title.trim())return
        onChange({...data,events:change(data.events,{...event,title:event.title.trim()})});setEvent(null)
      })}>
        <h3>{events.some(x=>x.id===event.id)?'Editar actividad':'Nueva actividad'}</h3>
        <div className="pb-fields"><Text label="Título" required value={event.title} set={title=>setEvent({...event,title})} />{seasonField(event.season,next=>setEvent({...event,season:next}))}
          <Field label="Tipo"><select value={event.kind} onChange={e=>setEvent({...event,kind:e.target.value as EventKind})}>{kinds.map(k=><option key={k}>{k}</option>)}</select></Field>
          <Field label="Fecha"><input type="date" required value={event.date} onChange={e=>setEvent({...event,date:e.target.value})} /></Field>
          <Field label="Hora"><input type="time" value={event.time} onChange={e=>setEvent({...event,time:e.target.value})} /></Field>
          <Field label="Duración en minutos"><input type="number" min={0} max={1440} required value={Number.isFinite(event.minutes)?event.minutes:''} onChange={e=>setEvent({...event,minutes:e.target.valueAsNumber})} /></Field>
          <Text label="Lugar" value={event.place} set={place=>setEvent({...event,place})} /></div>
        <Notes label="Objetivos y contenidos" value={event.goals} set={goals=>setEvent({...event,goals})} />
        <div className="pb-actions"><button className="primary">Guardar actividad</button><button type="button" onClick={()=>setEvent(null)}>Cancelar</button>{data.events.some(x=>x.id===event.id)&&<Delete what="esta actividad" act={()=>{onChange({...data,events:remove(data.events,event.id)});setEvent(null)}} />}</div>
      </form>}
      <Calendar events={events} add={date=>setEvent(blankEvent(season,date))} edit={ev=>setEvent({...ev})} />
    </>}
    {tab==='Objetivos'&&<section className="panel pb-panel pb-stack">
      <div className="pb-header"><h3>Objetivos individuales y colectivos</h3><button type="button" onClick={()=>setObjective(blankObjective(season))} className="primary">Nuevo objetivo</button></div>
      {objective&&<form className="pb-entry pb-form pb-stack" onSubmit={submit(()=>{
        if(!objective.title.trim())return
        onChange({...data,objectives:change(data.objectives,{...objective,title:objective.title.trim(),player:objective.player.trim()})});setObjective(null)
      })}>
        <div className="pb-fields"><Text label="Objetivo" required value={objective.title} set={title=>setObjective({...objective,title})} />{seasonField(objective.season,next=>setObjective({...objective,season:next}))}
          <Text label="Jugador (dejar vacío para el equipo)" value={objective.player} set={player=>setObjective({...objective,player})} />
          <Field label="Fecha objetivo"><input type="date" required value={objective.date} onChange={e=>setObjective({...objective,date:e.target.value})} /></Field>
          <Field label="Progreso (%)"><input type="number" required min={0} max={100} value={Number.isFinite(objective.progress)?objective.progress:''} onChange={e=>setObjective({...objective,progress:e.target.valueAsNumber})} /></Field>
        </div><Notes label="Cómo se medirá" value={objective.measure} set={measure=>setObjective({...objective,measure})} />
        <div className="pb-actions"><button className="primary">Guardar objetivo</button><button type="button" onClick={()=>setObjective(null)}>Cancelar</button></div>
      </form>}
      {!objectives.length&&!objective&&<Blank>Define un objetivo medible para el equipo o un jugador.</Blank>}
      {byDate(objectives).map(o=><article className="pb-entry" key={o.id}><div>
        <h4>{o.title}</h4><p>{o.player||'Equipo'} · {pretty(o.date)}</p><p>{o.measure}</p>
        <progress value={o.progress} max={100} aria-label={'Progreso de '+o.title} /> <span>{o.progress}%</span>
      </div><div className="pb-actions"><button type="button" onClick={()=>setObjective({...o})}>Editar</button><Delete what="este objetivo" act={()=>{onChange({...data,objectives:remove(data.objectives,o.id)});if(objective?.id===o.id)setObjective(null)}} /></div></article>)}
    </section>}
    {tab==='Evaluaciones'&&<section className="panel pb-panel pb-stack">
      <div className="pb-header"><div><h3>Evaluación de jugadores</h3><p className="pb-muted">Los datos quedan en este navegador. Puedes identificar a cada deportista con sus iniciales.</p></div><button type="button" className="primary" onClick={()=>setEvaluation({...blankEvaluation(season),player})}>Nueva evaluación</button></div>
      {evaluation&&<form className="pb-entry pb-form pb-stack" onSubmit={submit(()=>{
        if(!evaluation.player.trim())return
        onChange({...data,evaluations:change(data.evaluations,{...evaluation,player:evaluation.player.trim()})});setEvaluation(null)
      })}>
        <div className="pb-fields"><Text label="Jugador" required value={evaluation.player} set={player=>setEvaluation({...evaluation,player})} />{seasonField(evaluation.season,next=>setEvaluation({...evaluation,season:next}))}
          <Field label="Fecha"><input type="date" required value={evaluation.date} onChange={e=>setEvaluation({...evaluation,date:e.target.value})} /></Field></div>
        <p className="pb-muted">Escala: 1 = en iniciación; 3 = en desarrollo; 5 = consolidado. Usa los mismos criterios en cada revisión.</p>
        <div className="pb-fields">{scores.map(([k,label])=><Field key={k} label={label+' (1–5)'}><select value={evaluation[k]} onChange={e=>setEvaluation({...evaluation,[k]:Number(e.target.value)})}>{[1,2,3,4,5].map(n=><option key={n}>{n}</option>)}</select></Field>)}</div>
        <Notes label="Observaciones, evidencias y próximos pasos" value={evaluation.notes} set={notes=>setEvaluation({...evaluation,notes})} />
        <div className="pb-actions"><button className="primary">Guardar evaluación</button><button type="button" onClick={()=>setEvaluation(null)}>Cancelar</button></div>
      </form>}
      {!!evaluations.length&&<Field label="Filtrar por jugador"><select value={player} onChange={e=>setPlayer(e.target.value)}><option value="">Todos los jugadores</option>{uniquePlayers.map(x=><option key={x}>{x}</option>)}</select></Field>}
      {player&&first&&last&&first.id!==last.id&&<section className="pb-stack"><h4>Evolución de {player}</h4><p className="pb-muted">Comparativa: {pretty(first.date)} – {pretty(last.date)}</p><dl className="pb-fields pb-defs">
        {scores.map(([k,label])=><div key={k}><dt>{label}</dt><dd>{first[k]}/5 → {last[k]}/5 ({last[k]>first[k]?'+':''}{last[k]-first[k]})</dd></div>)}
      </dl></section>}
      {!playerRows.length&&!evaluation&&<Blank>No hay evaluaciones para esta selección.</Blank>}
      {[...playerRows].reverse().map(ev=><article className="pb-entry" key={ev.id}><div><h4>{ev.player}</h4><span className="pb-muted">{pretty(ev.date)}</span><p>{evalBody(ev)}</p></div>
        <div className="pb-actions"><button type="button" onClick={()=>setEvaluation({...ev})}>Editar</button><Delete what="esta evaluación" act={()=>{onChange({...data,evaluations:remove(data.evaluations,ev.id)});if(evaluation?.id===ev.id)setEvaluation(null);if(player===ev.player&&playerRows.length===1)setPlayer('')}} /></div></article>)}
    </section>}
  </section>
}

export function Planning({mode,data,onChange}:{mode:'scouting'|'planning';data:PlannerData;onChange:Change}) {
  return mode==='scouting'?<Scout data={data} onChange={onChange} />:<Planner data={data} onChange={onChange} />
}
