import {describe,expect,it} from 'vitest';
import {drills,manuals,sessions,systems} from '../src/content';
import {ages,categories,total} from '../src/model';
import type {Play} from '../src/model';
import {drill as drillSchema,model,empty,play as playSchema,session as sessionSchema} from '../src/storage';

function validGeometry(board:Play){
 expect(playSchema.safeParse(board).success).toBe(true);
 expect(board.frames.length).toBeGreaterThanOrEqual(2);
 expect(board.tokens.length).toBeGreaterThan(0);
 for(const [i,f] of board.frames.entries()){
  expect(f.note.trim().length).toBeGreaterThan(0);
  for(const m of f.moves??[]){
   expect(f.positions[m.token]).toBeDefined();
   expect(board.frames[i+1]?.positions[m.token]).toEqual(m.to);
  }
  expect(new Set((f.moves??[]).map(x=>x.token)).size).toBe(f.moves?.length??0);
 }
}
describe('Contenido original y validación',()=>{
 it('incluye al menos 200 ejercicios distintos, con fichas válidas para las 15 familias',()=>{
  expect(drills.length).toBeGreaterThanOrEqual(200);
  expect(new Set(drills.map(x=>x.title)).size).toBe(drills.length);
  for(const c of categories)expect(drills.filter(d=>d.category===c).length).toBeGreaterThanOrEqual(12);
  for(const a of ages)expect(drills.some(d=>d.ages.includes(a))).toBe(true);
  for(const x of drills){expect(drillSchema.safeParse(x).success,x.title).toBe(true);expect(x.variants.length&&x.corrections.length&&x.objectives.length).toBeTruthy();validGeometry(x.board);}
 });
 it('las sesiones tienen objetivo distinto, seis bloques, recursos válidos y 90 minutos',()=>{
  expect(sessions.length).toBeGreaterThanOrEqual(100);
  expect(new Set(sessions.map(s=>s.title)).size).toBe(sessions.length);
  expect(new Set(sessions.map(s=>s.objective)).size).toBe(sessions.length);
  expect(new Set(sessions.map(s=>s.blocks.map(b=>b.drill).join('|'))).size).toBe(sessions.length);
  const known=new Set(drills.map(x=>x.id));
  for(const s of sessions){expect(sessionSchema.safeParse(s).success,s.title).toBe(true);expect(total(s.blocks)).toBe(90);expect(s.blocks.length).toBe(6);expect(s.blocks.filter(b=>b.drill).length).toBe(5);expect(s.blocks.every(b=>!b.drill||known.has(b.drill))).toBe(true);}
 });
 it('cada ejercicio de una sesión cubre todas sus categorías de edad anunciadas',()=>{
  const byId=new Map(drills.map(d=>[d.id,d]));
  const conflicts=sessions.flatMap(s=>s.blocks.flatMap(b=>b.drill?s.ages.filter(a=>!byId.get(b.drill!)?.ages.includes(a)).map(a=>s.id+' / '+b.drill+' / '+a):[]));
  expect(conflicts).toEqual([]);
  expect(new Set(sessions.flatMap(s=>s.ages))).toEqual(new Set(ages));
  expect(sessions.find(s=>s.id==='ses-3-2')?.ages).toContain('Junior');
 });
 it('valida los diagramas tácticos, IDs globales y referencias a manuales',()=>{
  expect(systems.length).toBeGreaterThanOrEqual(13);
  expect(manuals.length).toBe(13);
  const all=[...drills,...sessions,...systems,...manuals];
  expect(new Set(all.map(x=>x.id)).size).toBe(all.length);
  for(const s of systems)validGeometry(s.board);
  for(const m of manuals){expect(m.sections.length).toBeGreaterThanOrEqual(4);expect(m.sources.every(s=>s.url.startsWith('https://'))).toBe(true);}
 });
 it('rechaza copias con tipo inválido e importaciones con coordenadas fuera de pista',()=>{
  expect(model.safeParse(empty).success).toBe(true);
  expect(model.safeParse({...empty,planner:{garbage:[]}}).success).toBe(false);
  expect(playSchema.safeParse({court:'half',tokens:[{id:'p',kind:'attack',label:'1'}],frames:[{note:'Fuera',positions:{p:[10,185]}}]}).success).toBe(false);
 });
});
