import {roster, stages} from '../src/data.js'

// Entirely local 3:4 match souvenir. Opened only from the results screen.
function picture(key){
  return new Promise((ok,no)=>{
    const i=new Image()
    i.onload=()=>ok(i)
    i.onerror=no
    i.src=window.rrMedia['./media/'+key+'.webp']
  })
}
export async function battleCard(cfg,match){
  const winner=match.f.winner
  const names=match.f.players.map(p=>p.phase===2?'star2':p.def.id)
  const [bg,first,second]=await Promise.all([picture(['court','reef','overtime'][cfg.stage]),picture(names[0]+'-card'),picture(names[1]+'-card')])
  const canvas=document.createElement('canvas')
  canvas.width=900;canvas.height=1200
  const c=canvas.getContext('2d')
  const vertical=(a,b,...colors)=>{
    const g=c.createLinearGradient(0,a,0,b)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  const word=(text,x,y,size,col='#f7e2ab',font='Brush,serif',weight=400)=>{
    c.font=weight+' '+size+'px '+font
    c.textAlign='center';c.fillStyle=col
    c.fillText(text,x,y)
  }
  c.fillStyle='#071216';c.fillRect(0,0,900,1200)
  c.drawImage(bg,-340,0,1600,900)
  c.fillStyle=vertical(0,900,'#030910ed','#09161752','#051316a8','#071216')
  c.fillRect(0,0,900,950)
  const glow=c.createRadialGradient(winner?650:250,479,23,winner?650:250,479,429)
  glow.addColorStop(0,'#ffb25b9d');glow.addColorStop(1,'#ffbd6500')
  c.fillStyle=glow;c.fillRect(0,0,900,900)
  c.lineWidth=2;c.strokeStyle='#ebbe7c'
  for(const i of [1-winner,winner]){
    c.save()
    c.translate(i?660:240,513)
    if(i)c.scale(-1,1)
    if(i!==winner)c.globalAlpha=.74
    const height=i===winner?658:562
    const width=height*552/672
    c.drawImage(i?second:first,-width*.5,310-height,width,height)
    c.restore()
  }
  c.fillStyle=vertical(615,830,'#07121600','#071216ab','#071216')
  c.fillRect(0,615,900,215)
  word('次元擂台',450,99,65)
  word('R I F T   R U M B L E',450,147,24,'#f7daaa','Roman, serif')
  word('VS',450,511,92,'#fff2cc','Roman, serif',700)
  const gold='#f5cf8a'
  word(match.f.players[winner].def.name+' 获胜',450,790,83,gold)
  for(const sign of [-1,1]){
    const i=sign<0?0:1,x=450+sign*247
    const fighter=roster[cfg.chars[i]]
    word(fighter.name,x,fighter.avatar?889:914,52,i===winner?gold:'#c5d8db')
    if(fighter.avatar)word('出战 · '+fighter.avatar,x,937,27,'#c7d9dc','sans-serif')
    word(Math.round(match.totals[i])+' 伤害  ·  '+match.high[i]+' 连击',x,985,29,'#ecddc5','sans-serif')
  }
  word(match.wins.join(' : '),450,931,73,'#fff6d0','Roman, serif',700)
  c.fillStyle='#ae884c';c.fillRect(94,1040,712,1)
  word(stages[cfg.stage].name+'　·　'+(cfg.mode==='pair'?'双人同屏':'单人对战'),450,1119,36)
  c.strokeRect(20,20,860,1160);c.strokeStyle='#f5c16b66';c.strokeRect(28,28,844,1144)
  return canvas.toDataURL('image/jpeg',.92)
}
export async function saveCard(data){
  if(!window.xhs?.miniTool?.saveImageToPhotosAlbum)throw Error('无法调用相册')
  const filePath=window.xhs.miniTool.writeTempFile
    ?(await window.xhs.miniTool.writeTempFile({data})).filePath:data
  if(!filePath)throw Error('图片生成失败')
  await window.xhs.miniTool.saveImageToPhotosAlbum({filePath})
}
