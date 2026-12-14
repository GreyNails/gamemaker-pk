// A fixed starting distance lets the player learn the direction and timing.
// Only the partner is scripted. Hits, parries, rewards and rhythm are live.
import {stageAct} from './demonstration.js'
import {cutName} from './repertoire.js'

export function trial(act,emit,alternate=false,mirror=false){
 const {f}=stageAct(act,emit,alternate,mirror)
 f.cfg.showcase=false
 f.cfg.practice=true
 const [p]=f.players,id=act.extra.id
 let age=-1,used=null,result=null
 const command=(input={})=>{
  if(result)return
  if(age===-1&&input.trick)age=0
  // Keep both fighters on their starting marks while waiting for an input.
  // Still animate idle and the stage, without a time limit.
  if(age<0)f.left=99
  const partner={}
  if(['salon','bag','solo','desk'].includes(id)&&age>=0)partner.guard=true
  if(age===9&&id==='screen')partner.light=true
  if(age===1&&['luna','jelly','flood','lanterns','rocket','tipoff'].includes(id))partner.jump=true
  const old=f.cut
  if(f.cut?.quiz){partner.left=input.left;partner.right=input.right}
  f.update([age===0?input:{trick:!!input.trick,jump:act.k===13&&age<0&&input.jump},partner])
  if(age===0)used=p.prep?.a
  if(old&&!f.cut){
   const success=old.i===0&&old.a.id===id
   const rhythm=id==='riff'&&success?'踩中 '+old.bonus/2+' / 3 拍':''
   result={success,damage:old.dmg,used,bonus:old.bonus,
    effect:rhythm||old.result||({pot:'连盆端走',wind:'卷出风眼',screen:'换位反击',luna:'对空追加 5 点',
     flood:'水牢压落',jelly:old.powered?'双重弹地':'空中捕获',phone:'拉到面前'})[id]}
  }
  if(age>=0&&++age>140&&!f.cut&&!result)result={success:false,used,damage:0}
  if(result&&!result.success)result.effect=used&&used.id!==id?'刚才用的是「'+cutName(p.c,used.k,p.phase===2)+'」':'没能命中，重试一次'
 }
 return {f,command,get started(){return age>=0},get result(){return result}}
}
