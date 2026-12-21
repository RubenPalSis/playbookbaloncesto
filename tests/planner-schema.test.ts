import { describe, expect, it } from 'vitest'
import { plannerSchema } from '../src/planner-schema'

const empty = {rivals:[],seasons:[],events:[],objectives:[],evaluations:[]}
const season = {id:'pre',name:'2026/27',from:'2026-08-01',to:'2027-06-30',goals:'',preseason:''}
const event = {id:'e1',season:'pre',title:'Pretemporada',date:'2026-08-15',time:'19:30',minutes:90,kind:'Pretemporada',place:'',goals:''}
const rival = {id:'r1',name:'Rival',category:'Junior',strengths:'',weaknesses:'',players:'',offense:'',defense:'',strategy:'',games:[]}
const game = {id:'g1',date:'2026-08-15',phase:'Posterior',home:true,pointsFor:50,pointsAgainst:46,turnovers:null,offensiveRebounds:5,defensiveRebounds:15,threeMade:1,threeAttempted:4,notes:''}

describe('Validación de planificación y scouting',()=>{
  it('admite una copia vacía y datos relacionados coherentes',()=>{
    expect(plannerSchema.safeParse(empty).success).toBe(true)
    expect(plannerSchema.safeParse({...empty,seasons:[season],events:[event],rivals:[{...rival,games:[game]}]}).success).toBe(true)
  })
  it('rechaza estructuras parciales, fechas y estadísticas inválidas',()=>{
    expect(plannerSchema.safeParse({}).success).toBe(false)
    expect(plannerSchema.safeParse({...empty,seasons:[{...season,to:'2026-07-12'}]}).success).toBe(false)
    expect(plannerSchema.safeParse({...empty,rivals:[{...rival,games:[{...game,threeMade:5}]}]}).success).toBe(false)
  })
  it('rechaza IDs duplicados y actividades en una temporada inexistente',()=>{
    expect(plannerSchema.safeParse({...empty,seasons:[season],events:[event,event]}).success).toBe(false)
    expect(plannerSchema.safeParse({...empty,events:[event]}).success).toBe(false)
  })
})
