import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export {T}
export const pi=Math.PI,tau=2*pi,sin=Math.sin,cos=Math.cos
export function group(p,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
const mats=new Map,geos=new Map
function get(map,k,fn){if(!map.has(k))map.set(k,fn());return map.get(k)}
export function mat(c){
 if(c.isMaterial)return c
 return get(mats,c,()=>c.startsWith('!')?new T.MeshBasicMaterial({color:c.slice(1)}):new T.MeshStandardMaterial({color:c,roughness:.64}))
}
export function add(p,g,c,x=0,y=0,z=0){const m=new T.Mesh(g,mat(c));m.position.set(x,y,z);p.add(m);return m}
export function box(p,c,x,y,z,w,h,d,r=0){const g=get(geos,[w,h,d,r].join(),()=>r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d));return add(p,g,c,x,y,z)}
export function oval(p,c,x,y,z,w,h=w,d=w){
 const o=add(p,get(geos,'sphere',()=>new T.SphereGeometry(1,18,12)),c,x,y,z);o.scale.set(w,h,d);return o
}
export function cyl(p,c,x,y,z,top,btm,h,n=20){const geo=get(geos,'c'+[top,btm,h,n].join(),()=>new T.CylinderGeometry(top,btm,h,n));return add(p,geo,c,x,y,z)}
export function ring(p,c,x,y,z,r,t=.02,floor=false){
 const m=add(p,get(geos,'r'+r+'_'+t,()=>new T.TorusGeometry(r,t,6,48)),c,x,y,z)
 if(floor)m.rotation.x=pi/2
 return m
}
export function rod(p,c,a,b,r,r2=r,n=8){
 const v=new T.Vector3(...a),u=new T.Vector3(...b),m=v.clone().lerp(u,.5)
 const o=cyl(p,c,...m.toArray(),r2,r,u.distanceTo(v),n)
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),u.sub(v).normalize());return o
}
export function arc(p,c,points,r=.018){
 return add(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a))),points.length*4,r,7,false),c)
}
export function paint(w,h,draw){
 const el=document.createElement('canvas');el.width=w;el.height=h
 draw(el.getContext('2d'),w,h)
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function panel(p,tex,x,y,z,w,h,alpha=true){
 return add(p,get(geos,'plane'+w+'/'+h,()=>new T.PlaneGeometry(w,h)),new T.MeshBasicMaterial({map:tex,transparent:alpha,depthWrite:!alpha,side:T.DoubleSide}),x,y,z)
}
export const soft=paint(128,128,(c)=>{let g=c.createRadialGradient(64,64,2,64,64,63);g.addColorStop(0,'#ffffff');g.addColorStop(.25,'#ffffff88');g.addColorStop(1,'#ffffff00');c.fillStyle=g;c.fillRect(0,0,128,128)})
export function glow(parent,col,x,y,z,r,opacity=.5){
 const s=new T.Sprite(new T.SpriteMaterial({map:soft,color:col,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
 s.scale.set(r,r,1);s.position.set(x,y,z);parent.add(s);return s
}
export function batch(root){
 root.updateWorldMatrix(true,true)
 const inv=root.matrixWorld.clone().invert(),bins=[[],[]],remove=[]
 root.traverse(o=>{
  if(!o.isMesh||o.material.map||o.material.transparent)return
  let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
  g.deleteAttribute('uv');g.applyMatrix4(o.matrixWorld.clone().premultiply(inv))
  const n=g.attributes.position.count,cs=new Float32Array(n*3)
  for(let i=0;i<n;i++)o.material.color.toArray(cs,3*i)
  g.setAttribute('color',new T.BufferAttribute(cs,3));bins[+!!o.material.isMeshBasicMaterial].push(g);remove.push(o)
 })
 remove.forEach(o=>o.removeFromParent())
 bins.forEach((arr,k)=>{if(!arr.length)return
  add(root,mergeGeometries(arr),k?new T.MeshBasicMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.72}))
  arr.forEach(g=>g.dispose())
 })
}
export function seedRandom(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
