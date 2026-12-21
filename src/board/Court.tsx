import { useId, type PointerEventHandler, type Ref } from 'react';
import { type Play, type Token, type Move } from '../model';
import { heightOf, midpoint, movesText, pathFrom, positionAt } from './geometry';

interface Props {
  board: Play;
  frame?: number;
  progress?: number;
  selected?: string;
  curve?: boolean;
  onPointerDown?: PointerEventHandler<SVGSVGElement>;
  onPointerMove?: PointerEventHandler<SVGSVGElement>;
  onPointerUp?: PointerEventHandler<SVGSVGElement>;
  onPointerCancel?: PointerEventHandler<SVGSVGElement>;
  svgRef?: Ref<SVGSVGElement>;
}

const ATTACK = '#a32714', DEFENSE = '#183e99', BALL = '#ab5007';
const line: Record<Move['kind'], {color: string; dash?: string}> = {
  move: {color:'#27384a'}, dribble: {color:'#97370b',dash:'2 .8 .6 .8'},
  pass: {color:'#164e74',dash:'1.4 1'}, shot: {color:'#a32714',dash:'3.4 1'},
  screen: {color:'#673295'}, cut: {color:'#006151',dash:'4 1.1'},
};

function HalfLines({offset = 0, flip = false}: {offset?: number; flip?:boolean}) {
  return <g transform={flip ? `translate(0 ${offset}) scale(1 -1)` : undefined}
      fill="none" stroke="#743c20" strokeWidth=".55" opacity=".8">
    <path d="M 4 2 V 15 A 46 46 0 0 0 96 15 V 2M 33.65 2 V 40.55 H 66.35 V 2M 44 6.8 H 56M 42 13 A 8 8 0 0 0 58 13"/>
    <circle cx="50" cy="40.55" r="11.6" />
    <circle cx="50" cy="10" r="1.55" stroke="#8d331c" strokeWidth=".8" />
  </g>;
}

function Piece({token}: {token:Token}) {
  const color = /^#[\da-f]{6}$/i.test(token.color ?? '') ? token.color : token.kind === 'attack' ? ATTACK : token.kind === 'defense' ? DEFENSE : token.kind === 'ball' ? BALL : token.kind === 'equipment' ? '#465e3c' : '#975700';
  const label = token.label.slice(0, 4);
  if (token.kind === 'cone') return <>
    <path d="M -2.7 2 L 0 -3 2.7 2 Z M -3.2 2.4 H 3.2" stroke="#fff" strokeWidth=".85" strokeLinejoin="round" fill={color}/>
    <path d="M -1.7 .4 H 1.7" stroke="#fff" strokeWidth=".55"/>
    {label !== '' && <text x="0" y="5" textAnchor="middle" fill="#573421" fontSize="2.1" fontWeight="700">{label}</text>}
  </>;
  if (token.kind === 'equipment') return <>
    <path d="M -4 1.5 V -1.5 H 4 V 1.5 M -4 1.5 H -2.7 M 2.7 1.5 H 4" stroke={color} strokeWidth="1.25" fill="none" strokeLinecap="round"/>
    {label && <text x="0" y="5" textAnchor="middle" fill="#573421" fontSize="2.1" fontWeight="700">{label}</text>}
  </>;
  if (token.kind === 'ball') return <>
    <circle r="2.55" fill={color} stroke="#fff" strokeWidth=".6"/>
    <path d="M -2.4 0 H 2.4 M 0 -2.4 V 2.4 M -1.7 -1.7 Q 0 0 -1.7 1.7 M 1.7 -1.7 Q 0 0 1.7 1.7" stroke="#fff" strokeWidth=".32" fill="none"/>
  </>;
  return <>
    {token.kind === 'defense'
      ? <rect x="-3.35" y="-3.35" width="6.7" height="6.7" rx="1.25" fill={color} stroke="#fff" strokeWidth=".69"/>
      : <circle r="3.7" fill={color} stroke="#fff" strokeWidth=".69"/>}
    <text x="0" y=".23" dominantBaseline="central" textAnchor="middle" fill="#fff" fontSize={label.length > 2 ? '2.2' : '3.2'} fontWeight="750">{label}</text>
  </>;
}

export function Court({board, frame = 0, progress = 0, selected, curve, svgRef, onPointerDown, onPointerMove, onPointerUp, onPointerCancel}:Props) {
  const id = 'arrow' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const height = heightOf(board.court);
  const curr = board.frames[frame];
  const selectedPosition = selected && curr?.positions[selected];
  const selectedMove = curr?.moves?.find(move => move.token === selected);
  const handle = curve && selectedPosition && selectedMove
    ? selectedMove.via ?? midpoint(selectedPosition, selectedMove.to) : null;
  return <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg"
     className={onPointerDown ? 'pb-court pb-court-edit' : 'pb-court'}
     data-court={board.court} viewBox={`0 0 100 ${height}`} fontFamily="system-ui, sans-serif" role="img"
     aria-label={`Diagrama de ${board.court === 'half' ? 'media pista' : 'pista completa'}, paso ${frame + 1}`}
     onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerCancel}>
    <defs>
      {(Object.keys(line) as Move['kind'][]).map(kind => <marker key={kind} id={id + kind} markerWidth="4"
        markerHeight="4" refX={kind === 'screen' ? '1' : '3.6'} refY="2" orient="auto" markerUnits="userSpaceOnUse">
        {kind === 'screen' ? <path d="M 1 0 V 4" stroke={line[kind].color} strokeWidth=".9"/>
          : <path d="M .2 .3 L 3.8 2 .2 3.7 Z" fill={line[kind].color}/>}
      </marker>)}
    </defs>
    <title>{curr?.note || 'Pista táctica'}</title>
    <rect width="100" height={height} rx="2.2" fill="#f3cf9c"/>
    {Array.from({length: 10}, (_, i) => <rect key={i} x={i * 10} width="5" y="1" height={height - 2}
      fill="#fce2b9" opacity=".55" />)}
    <rect x="1.4" y="1.4" width="97.2" height={height - 2.8} rx=".7" fill="none" stroke="#743c20" strokeWidth=".65"/>
    <HalfLines />
    {board.court === 'full' && <>
      <HalfLines offset={height} flip />
      <path d="M 1.4 94 H 98.6" stroke="#743c20" strokeWidth=".65"/>
      <circle cx="50" cy="94" r="11.6" fill="none" stroke="#743c20" strokeWidth=".55"/>
    </>}
    {board.court === 'half' && <path d="M 38.4 92.6 A 11.6 11.6 0 0 1 61.6 92.6" fill="none" stroke="#743c20" strokeWidth=".55"/>}
    <g data-board-traces>
      {curr?.moves?.map((move, i) => {
        const a = curr.positions[move.token];
        if (!a) return null;
        return <path key={i} d={pathFrom(a, move.to, move.via)} fill="none"
          stroke={line[move.kind].color} strokeWidth={move.token === selected ? '1.27' : '.95'}
          strokeDasharray={move.dashed===undefined?line[move.kind].dash:move.dashed?'2 1':undefined} strokeLinecap="round" markerEnd={`url(#${id + move.kind})`}>
          <title>{movesText[move.kind]}</title>
        </path>;
      })}
    </g>
    {board.tokens.map(token => {
      const point = positionAt(board, frame, token.id, progress);
      if (!point) return null;
      return <g key={token.id} data-board-token={token.id} data-board-kind={token.kind}
          transform={`translate(${point[0]} ${point[1]})`}>
        <title>{token.kind === 'attack' ? 'Atacante' : token.kind === 'defense' ? 'Defensor' : token.kind === 'ball' ? 'Balón' : token.kind === 'equipment' ? 'Material' : 'Cono'} {token.label}</title>
        {selected === token.id && <circle data-board-ui r="5.25" stroke="#152025" strokeWidth=".72" fill="none" strokeDasharray="1 .55"/>}
        <Piece token={token}/>
        {onPointerDown && <circle data-board-ui r="4.65" fill="transparent"/>}
      </g>;
    })}
    {handle && selectedMove && <g data-board-ui>
      <path d={`M ${handle[0]} ${handle[1]} l 0 0`} fill="none"/>
      <g data-board-handle="curve">
        <circle cx={handle[0]} cy={handle[1]} r="2.16" fill="#2361d6" stroke="#fff" strokeWidth=".66"/>
        <circle cx={handle[0]} cy={handle[1]} r="4.7" fill="transparent"/>
        <title>Arrastra este punto para curvar la trayectoria</title>
      </g>
      <g data-board-handle="end">
        <circle cx={selectedMove.to[0]} cy={selectedMove.to[1]} r="1.6" fill="#27384a" stroke="#fff" strokeWidth=".5"/>
        <circle cx={selectedMove.to[0]} cy={selectedMove.to[1]} r="3" fill="transparent"/>
        <title>Arrastra el destino de la trayectoria</title>
      </g>
    </g>}
  </svg>;
}
