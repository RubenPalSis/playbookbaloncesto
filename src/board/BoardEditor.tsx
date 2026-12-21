import { useEffect, useRef, useReducer, useState, type PointerEvent } from 'react';
import { flushSync } from 'react-dom';
import type { Frame, Move, Play, Token } from '../model';
import { Court } from './Court';
import { Player } from './Player';
import { clampPoint, heightOf, movesText, type Point } from './geometry';
import { exportAnimation, exportDiagram, exportPDF } from './exports';

type Tool = 'select' | Token['kind'] | Move['kind'];
const pieceNames: Record<Token['kind'], string> = {attack:'Atacante',defense:'Defensor',ball:'Balón',cone:'Cono',equipment:'Material'};
const colors: Record<Token['kind'], string> = {attack:'#a32714',defense:'#183e99',ball:'#ab5007',cone:'#975700',equipment:'#465e3c'};
const fresh = (): Play => ({court:'half',tokens:[],frames:[{note:'',positions:{}}]});
type History = {past:Play[]; current:Play; future:Play[]};
type Event = {action:'edit'; fn:(board:Play) => Play} | {action:'undo' | 'redo'} | {action:'reset'; board:Play};
function history(h:History, event:Event):History {
  if (event.action === 'reset') return {current:event.board,past:[],future:[]};
  if (event.action === 'undo' && h.past.length) {
    return {current:h.past[h.past.length - 1],past:h.past.slice(0,-1),future:[h.current,...h.future]};
  }
  if (event.action === 'redo' && h.future.length) {
    return {current:h.future[0],past:[...h.past,h.current],future:h.future.slice(1)};
  }
  if (event.action === 'edit') {
    const current = event.fn(h.current);
    if (current !== h.current) return {current,past:[...h.past.slice(-63),h.current],future:[]};
  }
  return h;
}

function patchFrame(play:Play, frame:number, update:(f:Frame)=>Frame):Play {
  if (!play.frames[frame]) return play;
  return {...play,frames:play.frames.map((f,i)=>i === frame ? update(f) : f)};
}

function position(play:Play, frame:number, id:string, to:Point) {
  const withPosition = patchFrame(play,frame,f=>({...f,positions:{...f.positions,[id]:to}}));
  return frame < 1 ? withPosition : patchFrame(withPosition,frame - 1,f=>({...f,moves:f.moves?.map(m=>m.token === id ? {...m,to} : m)}));
}

function patchTrace(play:Play, frame:number, id:string, patch:Partial<Move>) {
  const trace = play.frames[frame]?.moves?.find(m=>m.token === id);
  if (!trace) return play;
  const withTrace = patchFrame(play,frame,f=>({...f,moves:f.moves?.map(m=>m.token === id ? {...m,...patch} : m)}));
  return patch.to && play.frames[frame + 1] ? position(withTrace,frame + 1,id,patch.to) : withTrace;
}

interface Props {
  initial?: Play;
  initialTitle?: string;
  onSave: (title:string, board:Play) => void | Promise<void>;
  onDuplicate?: (title:string, board:Play) => void | Promise<void>;
}
type Drag = {type:'token'|'curve'|'end'; start:Point; id:string; pointer:number};

export function BoardEditor({initial, initialTitle, onSave, onDuplicate}:Props) {
  const [h,dispatch] = useReducer(history,initial,board=>({current:board?.frames.length ? board : fresh(),past:[],future:[]}));
  const [title,setTitle] = useState(initialTitle ?? '');
  const [index,setIndex] = useState(0);
  const [selection,setSelection] = useState('');
  const [tool,setTool] = useState<Tool>('select');
  const [showPlay,setShowPlay] = useState(false);
  const [exporting,setExporting] = useState(false);
  const [renderExports,setRenderExports] = useState(false);
  const [status,setStatus] = useState('');
  const [saving,setSaving] = useState(false);
  const [draft,setDraft] = useState<Play>();
  const [targetX,setTargetX] = useState('50');
  const [targetY,setTargetY] = useState('40');
  const drag = useRef<Drag | undefined>(undefined);
  const svgRef = useRef<SVGSVGElement>(null);
  const exportRefs = useRef<Array<SVGSVGElement | null>>([]);
  const titleRef = useRef<HTMLInputElement>(null);
  const board = h.current;
  const i = Math.min(index, board.frames.length - 1);
  const current = board.frames[i];
  const selected = board.tokens.find(t => t.id === selection);
  const trace = current.moves?.find(m=>m.token === selected?.id);
  const edit = (fn:(b:Play)=>Play) => dispatch({action:'edit',fn});

  useEffect(()=>{
    dispatch({action:'reset',board:initial?.frames.length ? initial : fresh()});
    setTitle(initialTitle ?? '');
    setIndex(0);
    setSelection('');
    setTool('select');
    setStatus('');
  },[initial, initialTitle]);

  const choose = (next:Tool) => {
    setTool(next);
    setStatus('');
  };

  function addToken(kind:Token['kind'], to:Point) {
    if (board.tokens.length >= 40) {setStatus('La pizarra admite hasta 40 elementos.');return;}
    const used = new Set(board.tokens.filter(t=>t.kind === kind).map(t=>t.label));
    let n=1;
    while (used.has(String(n))) n++;
    const token:Token = {kind,id:crypto.randomUUID(),label:kind === 'attack' || kind === 'defense' ? String(n) : kind === 'equipment' ? 'PICA' : ''};
    edit(b=>({...b,tokens:[...b.tokens,token],frames:b.frames.map(f=>({...f,positions:{...f.positions,[token.id]:to}}))}));
    setSelection(token.id);
    setTool('select');
    setStatus(`${pieceNames[kind]} añadido.`);
  }

  function addTrace(kind:Move['kind'], to:Point) {
    if (!selected || !current.positions[selected.id]) {setStatus('Selecciona el elemento que inicia la trayectoria.');return;}
    if ((kind === 'pass' || kind === 'shot') && selected.kind !== 'ball') {
      setStatus('Para un pase o tiro, añade y selecciona el balón como origen.');return;
    }
    const token = selected.id;
    if (board.frames.length >= 96 && i === board.frames.length - 1) {setStatus('La jugada admite hasta 96 pasos.');return;}
    edit(b=>{
      const frame = patchFrame(b,i,f=>({...f,moves:[...(f.moves ?? []).filter(m=>m.token !== token),{kind,token,to}]}));
      if (frame.frames[i + 1]) return position(frame,i + 1,token,to);
      return {...frame,frames:[...frame.frames,{note:'',positions:{...frame.frames[i].positions,[token]:to}}]};
    });
    setTool('select');
    setStatus('Trayectoria añadida. Arrastra el punto azul para curvarla.');
  }

  function addFrame() {
    if (board.frames.length >= 96) {setStatus('La jugada admite hasta 96 pasos.');return;}
    edit(b=>({...b,frames:[...b.frames,{note:'',positions:{...b.frames[b.frames.length - 1].positions}}]}));
    setIndex(board.frames.length);
    setTool('select');
  }
  function removeFrame() {
    if (board.frames.length === 1) return;
    edit(b=>{
      const frames = b.frames.filter((_, n)=>n !== i);
      if (i > 0) frames[i - 1] = {...frames[i - 1],moves:undefined};
      return {...b,frames};
    });
    setIndex(Math.max(0,i - 1));
  }

  const getPoint = (event:PointerEvent<SVGSVGElement>) : Point => {
    const transform = event.currentTarget.getScreenCTM()?.inverse();
    if (!transform) return [50,40];
    const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(transform);
    return clampPoint([Math.round(p.x * 10) / 10,Math.round(p.y * 10) / 10],board.court);
  };

  function pointerDown(event:PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const target = event.target as Element;
    const point = getPoint(event);
    const handle = target.closest<SVGGElement>('[data-board-handle]')?.dataset.boardHandle;
    const token = target.closest<SVGGElement>('[data-board-token]')?.dataset.boardToken;
    if (tool in pieceNames) {addToken(tool as Token['kind'],point);return;}
    if (tool in movesText) {
      if (!selected && token) {setSelection(token);return;}
      addTrace(tool as Move['kind'],point);return;
    }
    if (!handle && !token) {setSelection('');return;}
    if (token) setSelection(token);
    const id = token ?? selection;
    if (!id) return;
    drag.current = {type:handle === 'curve' ? 'curve' : handle === 'end' ? 'end' : 'token',start:point,id,pointer:event.pointerId};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function applyDrag(b:Play, ref:Drag, point:Point) {
    return ref.type === 'token' ? position(b,i,ref.id,point)
      : patchTrace(b,i,ref.id,ref.type === 'curve' ? {via:point} : {to:point});
  }
  function pointerMove(event:PointerEvent<SVGSVGElement>) {
    const ref = drag.current;
    if (!ref || ref.pointer !== event.pointerId) return;
    const point = getPoint(event);
    if (Math.hypot(point[0] - ref.start[0],point[1] - ref.start[1]) > .6 || draft) setDraft(applyDrag(board,ref,point));
  }
  function pointerEnd(event:PointerEvent<SVGSVGElement>,cancel = false) {
    const ref = drag.current;
    if (!ref || ref.pointer !== event.pointerId) return;
    const p = getPoint(event);
    if (!cancel && Math.hypot(p[0] - ref.start[0],p[1] - ref.start[1]) > .6) edit(b=>applyDrag(b,ref,p));
    drag.current = undefined;
    setDraft(undefined);
  }
  function switchCourt(court:Play['court']) {
    edit(b=>{
      if (court === b.court) return b;
      if (court === 'full') return {...b,court};
      const needsScale = b.frames.some(f=>Object.values(f.positions).some(p=>p[1] > 92)
        || f.moves?.some(m=>m.to[1] > 92 || (m.via?.[1] ?? 0) > 92));
      const scale = ([x,y]:Point):Point => clampPoint([x,needsScale ? y / 2 : y],court);
      return {...b,court,frames:b.frames.map(f=>({...f,
        positions:Object.fromEntries(Object.entries(f.positions).map(([k,p])=>[k,scale(p)])),
        moves:f.moves?.map(m=>({...m,to:scale(m.to),via:m.via ? scale(m.via) : undefined})),
      }))};
    });
  }

  async function save(duplicate = false) {
    const name = title.trim();
    if (!name) {setStatus('Ponle un título a la jugada.');titleRef.current?.focus();return;}
    if (board.tokens.length === 0) {setStatus('Añade al menos un elemento a la pista.');return;}
    setSaving(true);
    try {
      if (duplicate) await (onDuplicate ?? onSave)(`${name} (copia)`,board);
      else await onSave(name,board);
      setStatus(duplicate ? 'Copia guardada.' : 'Jugada guardada.');
    } catch {setStatus('No se pudo guardar la jugada. Inténtalo otra vez.');}
    finally {setSaving(false);}
  }

  function getExportFrames(): SVGSVGElement[] {
    flushSync(()=>setRenderExports(true));
    const diagrams = board.frames.map((_, n) => exportRefs.current[n]);
    if (diagrams.some(svg => !svg)) throw new Error('incomplete frames');
    return diagrams as SVGSVGElement[];
  }

  async function downloadPDF() {
    setExporting(true);
    try {
      await exportPDF(getExportFrames(),board,title.trim() || 'Jugada táctica');
      setStatus('PDF generado.');
    } catch {setStatus('No se pudo generar el PDF de la jugada.');}
    finally {setRenderExports(false);setExporting(false);}
  }

  function downloadAnimation() {
    try {
      const diagrams = getExportFrames();
      exportAnimation(diagrams[0],board,title,1,diagrams);
    } catch {setStatus('No se pudo generar el SVG animado.');}
    finally {setRenderExports(false);}
  }

  function coordinates(action:'token'|'destination'|'curve') {
    const x = Number(targetX), y = Number(targetY);
    if (targetX.trim() === '' || targetY.trim() === '' || !Number.isFinite(x) || !Number.isFinite(y)) {
      setStatus('Introduce las dos coordenadas.');return;
    }
    const point = clampPoint([x,y],board.court);
    if (action === 'token') {
      if (tool in pieceNames) addToken(tool as Token['kind'],point);
      else if (selected) edit(b=>position(b,i,selected.id,point));
    } else if (action === 'destination') {
      if (tool in movesText) addTrace(tool as Move['kind'],point);
      else if (selected && trace) edit(b=>patchTrace(b,i,selected.id,{to:point}));
    } else if (selected && trace) edit(b=>patchTrace(b,i,selected.id,{via:point}));
  }

  return <section className="pb-board-editor" aria-label="Editor de pizarra táctica">
    <div className="pb-edit-header">
      <label>Título de la jugada<input ref={titleRef} value={title} onChange={event=>setTitle(event.target.value)} maxLength={100} placeholder="Ej. Salida contra presión"/></label>
      <label>Tipo de pista<select value={board.court} onChange={event=>switchCourt(event.target.value as Play['court'])}><option value="half">Media pista</option><option value="full">Pista completa</option></select></label>
    </div>
    <div className="pb-toolbar" aria-label="Herramientas de edición">
      <button type="button" className="pb-active-tool" aria-pressed={tool === 'select'} onClick={()=>choose('select')}>Seleccionar</button>
      {Object.entries(pieceNames).map(([key,label])=><button type="button" key={key} aria-pressed={tool === key}
        onClick={()=>choose(key as Tool)}>+ {label}</button>)}
      <button type="button" onClick={()=>dispatch({action:'undo'})} disabled={!h.past.length}>Deshacer</button>
      <button type="button" onClick={()=>dispatch({action:'redo'})} disabled={!h.future.length}>Rehacer</button>
    </div>
    <div className="pb-editor-body">
      <div className="pb-editor-canvas">
        <Court svgRef={svgRef} board={draft ?? board} frame={i} selected={selected?.id} curve
          onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerEnd}
          onPointerCancel={event=>pointerEnd(event,true)}/>
        <small>{tool === 'select' ? 'Arrastra las fichas para colocarlas. Para curvar un movimiento, selecciona su ficha y arrastra el punto azul.'
          : tool in pieceNames ? 'Toca la pista para colocar el elemento.' : 'Toca el destino para dibujar la trayectoria.'}</small>
      </div>
      <div className="pb-editor-aside">
        <label>Elemento<select value={selected?.id ?? ''} onChange={event=>setSelection(event.target.value)}>
          <option value="">Ninguno</option>
          {board.tokens.map(t=><option key={t.id} value={t.id}>{pieceNames[t.kind]} {t.label}</option>)}
        </select></label>
        {selected && <div className="pb-piece-details">
          <label>Número o texto<input value={selected.label} onChange={e=>{
            const label=e.target.value;
            edit(b=>({...b,tokens:b.tokens.map(t=>t.id === selected.id ? {...t,label} : t)}));
          }} maxLength={4}/></label>
          <label>Color<input type="color" value={selected.color ?? colors[selected.kind]} onChange={e=>{
            const color=e.target.value;
            edit(b=>({...b,tokens:b.tokens.map(t=>t.id === selected.id ? {...t,color} : t)}));
          }}/></label>
          <button type="button" onClick={()=>{
            edit(b=>({...b,tokens:b.tokens.filter(t=>t.id !== selected.id),frames:b.frames.map(f=>({
              ...f,positions:Object.fromEntries(Object.entries(f.positions).filter(([id])=>id !== selected.id)),
              moves:f.moves?.filter(m=>m.token !== selected.id),
            }))}));
            setSelection('');setTool('select');
          }}>Eliminar elemento</button>
        </div>}
        <fieldset className="pb-moves">
          <legend>Trayectoria</legend>
          <div className="pb-toolbar">{Object.entries(movesText).map(([key,label])=><button type="button" key={key} aria-pressed={tool === key}
            onClick={()=>choose(key as Tool)}>{label}</button>)}</div>
          {trace && selected && <div className="pb-toolbar">
            <label>Tipo de línea<select aria-label="Tipo de línea" value={trace.dashed===undefined?'auto':trace.dashed?'dash':'solid'} onChange={e=>edit(b=>patchTrace(b,i,selected.id,{dashed:e.target.value==='auto'?undefined:e.target.value==='dash'}))}>
              <option value="auto">Según movimiento</option><option value="solid">Continua</option><option value="dash">Discontinua</option>
            </select></label>
            <button type="button" disabled={!trace.via} onClick={()=>edit(b=>patchTrace(b,i,selected.id,{via:undefined}))}>Enderezar</button>
            <button type="button" onClick={()=>{
              const point=current.positions[selected.id];
              edit(b=>{
                const next=patchFrame(b,i,f=>({...f,moves:f.moves?.filter(m=>m.token !== selected.id)}));
                return point && next.frames[i+1] ? position(next,i+1,selected.id,point) : next;
              });
            }}>Quitar trayectoria</button>
          </div>}
        </fieldset>
        <details className="pb-coordinate-editor">
          <summary>Editar por coordenadas</summary>
          <p>La posición 0, 0 corresponde a la esquina superior izquierda.</p>
          <div className="pb-coordinate-grid">
            <label>X<input type="number" min="2" max="98" step=".1" value={targetX} onChange={e=>setTargetX(e.target.value)}/></label>
            <label>Y<input type="number" min="2" max={heightOf(board.court) - 2} step=".1" value={targetY} onChange={e=>setTargetY(e.target.value)}/></label>
          </div>
          <div className="pb-toolbar">
            <button type="button" disabled={!selected && !(tool in pieceNames)} onClick={()=>coordinates('token')}>Colocar elemento</button>
            <button type="button" disabled={!trace && !(tool in movesText)} onClick={()=>coordinates('destination')}>Fijar destino</button>
            <button type="button" disabled={!trace} onClick={()=>coordinates('curve')}>Curvar por este punto</button>
          </div>
        </details>
      </div>
    </div>
    <div className="pb-timeline">
      <div className="pb-toolbar" aria-label="Fotogramas">
        {board.frames.map((_,n)=><button type="button" key={n} aria-label={`Paso ${n + 1}`} aria-pressed={i === n}
          onClick={()=>{setIndex(n);setTool('select');}}>{n+1}</button>)}
        <button type="button" onClick={addFrame}>+ Paso</button>
        <button type="button" onClick={removeFrame} disabled={board.frames.length === 1}>Eliminar paso {i+1}</button>
      </div>
      <label>Nota del paso {i+1}<textarea value={current.note} maxLength={500}
        onChange={e=>{const note=e.target.value;edit(b=>patchFrame(b,i,f=>({...f,note})));}} placeholder="Qué hace el equipo en este paso…"/></label>
    </div>
    <div className="pb-toolbar pb-export">
      <button type="button" disabled={saving} onClick={()=>void save()}>Guardar jugada</button>
      {onDuplicate && <button type="button" disabled={saving} onClick={()=>void save(true)}>Guardar una copia</button>}
      <button type="button" disabled={!board.tokens.length} aria-expanded={showPlay} onClick={()=>setShowPlay(b=>!b)}>{showPlay ? 'Cerrar vista previa' : 'Vista previa'}</button>
      <button type="button" disabled={!board.tokens.length} onClick={()=>{if(svgRef.current)exportDiagram(svgRef.current,board,`${title || 'Jugada'} - paso ${i+1}`);}}>Descargar SVG</button>
      <button type="button" disabled={board.frames.length < 2 || !board.tokens.length} onClick={downloadAnimation}>Descargar SVG animado</button>
      <button type="button" disabled={exporting || !board.tokens.length} onClick={()=>void downloadPDF()}>{exporting ? 'Generando PDF…' : 'Descargar PDF'}</button>
    </div>
    {status && <p className="pb-status" role="status">{status}</p>}
    {renderExports && <div hidden>{board.frames.map((_,n)=><Court key={n} svgRef={svg=>{exportRefs.current[n]=svg;}} board={board} frame={n}/>)}</div>}
    {showPlay && <Player board={board}/>}
  </section>;
}
