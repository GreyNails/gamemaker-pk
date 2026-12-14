// Run from arena with node tests/balance.mjs [seeds per arena and difficulty].
// Match each seed in both directions to remove player-order bias. Report wins
// separately from the checks for livelocks, invalid numbers and scoring.
import assert from 'node:assert/strict'
import {Contest} from '../src/contest.js'
import {roster,stages} from '../src/data.js'

const seeds=Number(process.argv[2]??24)
assert(Number.isSafeInteger(seeds)&&seeds>0,'Choose a positive number of seeds')
const rows=[],totals=new Map()
const commands=[{},{}]
const idle=()=>commands
function simulate(cast,stage,level,seed){
 const cfg={best:1,time:90,items:false,hazards:false,level,stage,seed,
  slots:cast.map(char=>({char,cpu:true}))}
 const c=new Contest(cfg,false,e=>totals.set(e.type,(totals.get(e.type)||0)+1))
 const signals=[]
 const observe=phase=>{if(phase!=='tick'&&phase!=='clear')signals.push(phase)}
 const label=`seed ${seed}, stage ${stage}, level ${level}, ${cast.join(' vs ')}`
 let n=0
 while(c.phase!=='end'&&++n<2400){
  c.advance(.1,idle,observe)
  for(const p of c.f.players){
   if(!Number.isFinite(p.x+p.y+p.vx+p.vy+p.energy+p.damage+p.stun+p.shield)||
      p.y<-.001||p.damage<0||p.damage>100.01||p.energy<0||p.energy>100.01)assert.fail(label+' invalid player state')
  }
 }
 assert.equal(c.phase,'end',label)
 assert.equal(c.wins[0]+c.wins[1],1,label)
 assert.equal(c.wins[c.f.winner],1,label)
 assert.equal(signals.at(-1),'results',label)
 assert.equal(signals.filter(x=>x==='stop').length,signals.filter(x=>x==='fight').length,label)
 assert(signals.includes('score'),label)
 return {winner:cast[c.f.winner],seconds:n/10}
}
for(let a=0;a<roster.length;a++)for(let b=a+1;b<roster.length;b++){
 for(let level=0;level<3;level++){
  let first=0,bouts=0,elapsed=0
  for(let stage=0;stage<stages.length;stage++){
   for(let k=0;k<seeds;k++){
    const seed=(k*131+stage*719+level*17401+73)>>>0
    for(const cast of [[a,b],[b,a]]){
     const {winner,seconds}=simulate(cast,stage,level,seed)
     bouts++;first+=+(winner===a);elapsed+=seconds
    }
   }
  }
  rows.push({pair:roster[a].name+' vs '+roster[b].name,level,bouts,wins:first,
   firstWinPct:+(100*first/bouts).toFixed(1),meanSeconds:+(elapsed/bouts).toFixed(1)})
 }
}
console.table(rows)
console.log(rows.reduce((n,row)=>n+row.bouts,0),'decided bouts')
console.log(Object.fromEntries(['hit','parry','split','catch','tech','impactCut','transform'].map(key=>[key,totals.get(key)||0])))
