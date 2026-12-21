import { z } from 'zod'
import type { PlannerData } from './Planning'

const id = z.string().min(1).max(128)
const title = z.string().trim().min(1).max(140)
const seasonId = z.string().max(128)
const short = z.string().max(140)
const note = z.string().max(5000)
const date = z.iso.date()
const statistic = z.number().int().min(0).max(999).nullable()
const rating = z.number().int().min(1).max(5)
const game = z.object({
  id, date, phase:z.enum(['Previo','Posterior']), home:z.boolean(),
  pointsFor:statistic, pointsAgainst:statistic, turnovers:statistic, offensiveRebounds:statistic,
  defensiveRebounds:statistic, threeMade:statistic, threeAttempted:statistic, notes:note,
}).refine(g => g.threeMade === null || g.threeAttempted === null || g.threeMade <= g.threeAttempted, {message:'Triples incoherentes'})
const rival = z.object({
  id, name:title, category:z.enum(['Prebenjamín','Benjamín','Alevín','Infantil','Cadete','Junior','Sub-22','Sénior']),
  strengths:note, weaknesses:note, players:note, offense:note, defense:note, strategy:note, games:z.array(game).max(1000),
})
const season = z.object({ id,name:title,from:date,to:date,goals:note,preseason:note }).refine(x=>x.from<=x.to, {message:'Fechas de temporada incoherentes'})
const event = z.object({id,season:seasonId,title,date,time:z.union([z.literal(''),z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/)]),
  minutes:z.number().int().min(0).max(1440),kind:z.enum(['Entrenamiento','Partido','Pretemporada','Evaluación','Descanso']),place:short,goals:note})
const objective = z.object({id,season:seasonId,title,player:short,date,measure:note,progress:z.number().int().min(0).max(100)})
const evaluation = z.object({id,season:seasonId,player:title,date,technique:rating,tactics:rating,physical:rating,attitude:rating,notes:note})
const unique = <T extends {id:string}>(xs:T[]) => new Set(xs.map(x=>x.id)).size===xs.length
export const plannerSchema:z.ZodType<PlannerData> = z.object({
  rivals:z.array(rival).max(1000), seasons:z.array(season).max(200), events:z.array(event).max(15000),
  objectives:z.array(objective).max(5000), evaluations:z.array(evaluation).max(15000),
}).superRefine((all,ctx)=>{
  const seasons=new Set(all.seasons.map(x=>x.id))
  const validSeason=(items:{season:string}[])=>items.every(x=>!x.season||seasons.has(x.season))
  if (!unique(all.rivals)||!unique(all.seasons)||!unique(all.events)||!unique(all.objectives)||!unique(all.evaluations)||all.rivals.some(r=>!unique(r.games))) ctx.addIssue({code:'custom',message:'Identificadores duplicados en planificación'})
  if(!validSeason(all.events)||!validSeason(all.objectives)||!validSeason(all.evaluations)) ctx.addIssue({code:'custom',message:'Referencia a temporada inexistente'})
})

export const emptyPlanner: PlannerData = {rivals:[],seasons:[],events:[],objectives:[],evaluations:[]};
