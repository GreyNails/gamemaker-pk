import assert from 'node:assert/strict'
import {Fight} from '../src/fight.js'
const cfg={slots:[{char:0},{char:1}],lives:3,stage:0,time:100,items:true,hazards:true,seed:88}
const run=(f,n,a,b)=>{for(let i=0;i<n;i++)f.update([a,b])}
for(let c=0;c<6;c++){
 for(let k=0;k<7;k++){
  const f=new Fight({...cfg,slots:[{char:c},{char:1}]}),[p,q]=f.players
  p.x=-.5;q.x=.5;p.energy=100
  const seq=[{light:1},{heavy:1},{skill:1},{skill:1,right:1},{skill:1,up:1},{skill:1,down:1},{ult:1}]
  run(f,1,seq[k]);if(k===1)run(f,1)
  assert.equal(p.move.k,k)
  run(f,55)
  assert.ok(q.damage||q.falls,'No hit '+c+' move '+k)
 }
}
let f=new Fight(cfg)
run(f,1,{jump:1});run(f,14);const y=f.players[0].y
run(f,1,{jump:1});run(f,10);assert.ok(f.players[0].y>y+.6)
f=new Fight(cfg);f.players[1].x=-2.25;run(f,8,{light:1},{guard:1})
assert.equal(f.players[1].damage,0)
f=new Fight(cfg);f.players[0].x=11;run(f,2);assert.equal(f.players[0].lives,2)
for(let stage=0;stage<3;stage++)for(let count=2;count<=4;count++){
 f=new Fight({...cfg,stage,slots:Array.from({length:count},(_,i)=>({cpu:true,char:(stage+i)%6})),teams:count===4})
 for(let n=0;n<9400&&!f.done;n++)f.update()
 assert(f.done)
 console.log(stage,count,f.winner,f.players.map(x=>[x.ko,Math.round(x.total)]))
 for(const p of f.players)assert(Number.isFinite(p.damage+p.x+p.y+p.total))
}
// Specific inputs and passive effects are tested independently of AI choices.
function pair(c){
 const g=new Fight({...cfg,slots:[{char:c},{char:1}]}),[p,q]=g.players
 p.x=-.6;q.x=.6
 return [g,p,q]
}
{
 const [g,p,q]=pair(0)
 g.hit(q,p,{k:2,dmg:12,power:6,angle:.3},1);assert.equal(q.mark,4)
 q.inv=0;g.hit(q,p,{k:0,dmg:4,power:4,angle:.3},1);assert.equal(q.damage,22);assert.equal(q.mark,0)
}
{
 const [g,p]=pair(1);p.damage=15;run(g,150);assert(p.damage>12.9&&p.damage<13.1)
}
{
 const [g,p]=pair(2);p.y=4;p.vy=-8;p.ground=-1;p.last={jump:true};run(g,1,{jump:true});assert.equal(p.vy,-3.8)
}
{
 const [g,p,q]=pair(3);g.hit(q,p,{k:0,dmg:4,power:3,angle:.31},1);assert.equal(q.damage,8)
}
{
 const [g,p,q]=pair(4);run(g,15,{guard:true});g.hit(p,q,{k:0,dmg:4,power:3,angle:.31},-1);assert.equal(p.energy,6)
}
for(let kind=0;kind<3;kind++){
 const [g,p]=pair(0);p.damage=40
 g.drops.push({kind,x:p.x,y:.53,ttl:12});g.world()
 assert.equal(g.drops.length,0)
 assert.equal([p.damage,p.energy,p.buff][kind],[14,40,9][kind])
 const f=new Fight({...cfg,stage:kind})
 f.time=10;f.world();assert.equal(f.hazard.type,kind)
 f.time=f.hazard.start+.01;f.update()
 if(kind===0)assert(f.players[0].vx>0)
 if(kind===1){f.players[0].x=f.hazard.x;f.update();assert(f.players[0].vy>10)}
 if(kind===2)assert.equal(f.pulses[0].kind,'court')
}
console.log('Passive effects, item pickups, hazards passed')
{
 const [f,p,q]=pair(5)
 p.state='dodge';p.inv=.22;p.t=.03
 f.hit(p,q,{k:0,dmg:6,power:5,angle:.4},1)
 assert.equal(p.hair,1);assert.equal(p.damage,0)
 f.begin(p,5);p.t=.14;f.active(p)
 assert.equal(f.pulses.length,2)
 assert.equal(p.hair,0)
 assert(f.pulses.every(b=>b.kind==='echo'))
 assert.equal(f.pulses[1].delay,.5)
 console.log('Wukong dodge reward and extra echo passed')
}
