import {T,group,add,oval,rod,batch,cos,sin,pi} from './art.js'
let master
// A cambered eleven-feather fan with dark tips, brass ribs and a jade boss.
// The pin and shaft stay in local hand space for the entire action.
export function plume(hand){
 if(master){const copy=master.clone();hand.add(copy);return copy}
 const root=group(hand),frame=group(root)
 root.name='JadeFeatherFan'
 const gold='#e3b472',wood='#522e22'
 rod(frame,wood,[0,-.12,0],[0,.105,0],.0106,.009,12)
 for(const y of [-.115,-.096,.055,.076])rod(frame,gold,[0,y-.004,0],[0,y+.004,0],.012,.012,12)
 oval(frame,'#43a89b',0,-.122,0,.012,.016,.012)
 const pos=[],color=[],index=[]
 for(let n=-5;n<=5;n++){
  const a=n*.097,L=.37-.00345*n*n,b=.02*(1-Math.abs(n)/5)
  const vane=(t,s)=>{
   const w=Math.pow(Math.max(sin(pi*t),0),.61)*(.026+.009*t)*s
   return [sin(a)*t*L+cos(a)*w,.084+cos(a)*t*L-sin(a)*w,b+.024*t*t-.009*Math.abs(s)]
  }
  for(let j=0;j<=32;j++){
   const t=j/32
   for(let m=-2;m<=2;m++){
    const u=m*.5,o=pos.length/3
    const v=vane(t,u*(j%7===3&&m===-2?.8:1))
    pos.push(...v)
    const c=new T.Color(t>.88?'#453734':t>.812?'#847469':t>.78?'#cda75f':t>.72?'#c7b297':n%2?'#fff4d8':'#f3e5c9')
    color.push(...c.multiplyScalar((1-.15*Math.abs(u))*(j%2?.94:1)).toArray())
    if(m>-2&&j>0)index.push(o-6,o-5,o,o-6,o,o-1)
   }
  }
  const rib=t=>{const v=vane(t,0);v[2]+=.0005;return v}
  for(let j=0;j<6;j++)rod(frame,gold,rib(j*.153),rib((j+1)*.153),.0019-.00022*j,.00168-.00022*j,5)
 }
 for(const sign of [-1,1]){
  oval(frame,gold,0,.087,.024*sign,.044,.043,.014)
  oval(frame,wood,0,.087,.034*sign,.035,.034,.01)
  oval(frame,'#42cba8',0,.087,.044*sign,.017,.017,.008)
  for(let j=0;j<8;j++)oval(frame,gold,.025*cos(pi*j/4),.087+.025*sin(pi*j/4),.041*sign,.0043)
 }
 batch(frame)
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setIndex(index);g.computeVertexNormals()
 add(root,g,new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.83}))
 master=root
 return root
}
