// WebViews can have Canvas 2D but no WebGL 2. Use the same live skeletons,
// camera, motion, props and collision simulation in a small CPU rasterizer.
// All textures come from the local package. No off-thread code or binary module.
import {Matrix4,Vector3,Color} from 'three'
import {items} from '../src/data.js'

const {abs,round,sin,cos,min,max,floor,PI}=Math,TAU=2*PI
const textures=new WeakMap(),buffers=new WeakMap()
const clamp=(n,a,b)=>max(a,min(n,b))
function texture(map){
  if(!map?.image?.width)return null
  const src=map.image
  if(map.isDataTexture&&src.data?.length===src.width*src.height*4){
    return {w:src.width,h:src.height,flip:map.flipY,data:src.data}
  }
  if(!textures.has(src)){
    const canvas=document.createElement('canvas')
    const w=canvas.width=min(src.width,832),h=canvas.height=round(w*src.height/src.width)
    const ctx=canvas.getContext('2d')
    ctx.drawImage(src,0,0,w,h)
    textures.set(src,{w,h,flip:map.flipY,data:ctx.getImageData(0,0,w,h).data})
  }
  return textures.get(src)
}

// Group vertices in object space. A second, separate UV index keeps islands
// on both sides of a seam sampling their own material. The high detail mesh
// and original weights used by WebGL and the cloth solver stay untouched.
function surface(geo){
  if(buffers.has(geo))return buffers.get(geo)
  const {position,uv,color,skinIndex}=geo.attributes,idx=geo.index?.array
  const count=position.count,src=[],tri=[],coord=[],groups=new Map()
  let grid=0,top=0
  if(skinIndex||count>3400){
    if(!geo.boundingBox)geo.computeBoundingBox()
    const size=geo.boundingBox.getSize(new Vector3())
    grid=(skinIndex?47:32)/max(.001,size.x,size.y,size.z)
    top=geo.boundingBox.max.y-.23*size.y
  }
  const keys=new Int32Array(count),links=new Int32Array(count)
  for(let i=0;i<count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i)
    const n=skinIndex&&y>top?grid*1.67:grid
    const X=round(x*n),Y=round(y*n),Z=round(z*n)
    const key=grid?X+Y*4096+Z*16777216+(n>grid?1e11:0):i
    const distance=(X-x*n)**2+(Y-y*n)**2+(Z-z*n)**2
    let cell=groups.get(key)
    if(!cell){
      cell={best:i,error:distance,index:groups.size,maps:[]}
      groups.set(key,cell)
    }else if(distance<cell.error){cell.best=i;cell.error=distance}
    keys[i]=cell.index
    const u=uv?.getX(i)??0,v=uv?.getY(i)??0
    let island=cell.maps.find(m=>abs(m.u-u)+abs(m.v-v)<.072)
    if(!island){
      island={i:src.length,u,v}
      cell.maps.push(island)
      src.push(i);coord.push(u,v)
    }
    links[i]=island.i
  }
  for(const cell of groups.values()){
    const u=uv?.getX(cell.best)??0,v=uv?.getY(cell.best)??0
    for(const vtx of cell.maps){
      src[vtx.i]=cell.best
      if(abs(vtx.u-u)+abs(vtx.v-v)<.072){coord[2*vtx.i]=u;coord[2*vtx.i+1]=v}
    }
  }
  const length=idx?idx.length:count
  for(let i=0;i+2<length;i+=3){
    const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2
    if(keys[a]!==keys[b]&&keys[a]!==keys[c]&&keys[b]!==keys[c])tri.push(links[a],links[b],links[c])
  }
  const data={src:Uint32Array.from(src),tri:Uint32Array.from(tri),uv:Float32Array.from(coord),color,
    projected:new Float32Array(src.length*4)}
  buffers.set(geo,data)
  return data
}

const pv=new Matrix4(),mvp=new Matrix4(),v3=new Vector3(),paint=new Color()
function project(mesh,geo,view){
  const {position,normal,skinIndex,skinWeight}=mesh.geometry.attributes
  const bones=mesh.skeleton
  if(bones)bones.update()
  const mv=bones?view.elements:mvp.multiplyMatrices(view,mesh.matrixWorld).elements
  const {src,projected:out}=geo,p=position.array
  const joints=skinIndex?.array,weights=skinWeight?.array,mats=bones?.boneMatrices
  for(let k=0;k<src.length;k++){
    const i=src[k],j=i*3
    let x=p[j],y=p[j+1],z=p[j+2],light=1
    if(bones){
      const offset=i*4
      let sx=0,sy=0,sz=0
      for(let b=offset;b<offset+4;b++){
        const w=weights[b]
        if(!w)continue
        const q=joints[b]*16
        sx+=w*(mats[q]*x+mats[q+4]*y+mats[q+8]*z+mats[q+12])
        sy+=w*(mats[q+1]*x+mats[q+5]*y+mats[q+9]*z+mats[q+13])
        sz+=w*(mats[q+2]*x+mats[q+6]*y+mats[q+10]*z+mats[q+14])
      }
      x=sx;y=sy;z=sz
      const q=joints[offset]*16,a=normal.getX(i),b=normal.getY(i),c=normal.getZ(i)
      const nx=a*mats[q]+b*mats[q+4]+c*mats[q+8]
      const ny=a*mats[q+1]+b*mats[q+5]+c*mats[q+9]
      const nz=a*mats[q+2]+b*mats[q+6]+c*mats[q+10]
      light=.77+.35*max(0,-.49*nx+.54*ny+.69*nz)+.23*max(0,.68*nx+.36*ny-.71*nz)
    }else if(mesh.morphTargetInfluences?.length){
      mesh.getVertexPosition(i,v3)
      x=v3.x;y=v3.y;z=v3.z
    }else if(normal&&!mesh.material.isMeshBasicMaterial){
      light=.88+.18*max(-.57,-.36*normal.getX(i)+.74*normal.getY(i)+.61*normal.getZ(i))
    }
    const d=mv[3]*x+mv[7]*y+mv[11]*z+mv[15],ptr=k*4
    // The viewport transform has been included in the matrix.
    out[ptr]=(mv[0]*x+mv[4]*y+mv[8]*z+mv[12])/d
    out[ptr+1]=(mv[1]*x+mv[5]*y+mv[9]*z+mv[13])/d
    out[ptr+2]=d
    out[ptr+3]=light
  }
}

function drawMesh(r,mesh){
  const mat=mesh.material
  if(!mesh.isMesh||mesh.isInstancedMesh||!mat?.color||mat.opacity<.46||mat.transparent&&!mat.depthWrite)return
  const geo=surface(mesh.geometry)
  const {src,tri,uv,projected:p,color}=geo,tex=texture(mat.map)
  const {w,h,z,data}=r
  paint.copy(mat.color).convertLinearToSRGB()
  let R=paint.r*255,G=paint.g*255,B=paint.b*255
  project(mesh,geo,pv)
  for(let i=0;i<tri.length;i+=3){
    const a=tri[i]*4,b=tri[i+1]*4,c=tri[i+2]*4
    if(p[a+2]<.09||p[b+2]<.09||p[c+2]<.09)continue
    const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],cx=p[c],cy=p[c+1]
    const l=max(0,Math.ceil(min(ax,bx,cx))),t=max(0,Math.ceil(min(ay,by,cy)))
    const right=min(w-1,floor(max(ax,bx,cx))),bottom=min(h-1,floor(max(ay,by,cy)))
    if(l>right||t>bottom)continue
    const area=(bx-ax)*(cy-ay)-(by-ay)*(cx-ax)
    if(abs(area)<.001)continue
    const inv=1/area,dx1=(cy-ay)*inv,dx2=(ay-by)*inv,dy1=(ax-cx)*inv,dy2=(bx-ax)*inv
    let v1=(l-ax)*dx1+(t-ay)*dy1,v2=(l-ax)*dx2+(t-ay)*dy2
    if(color&&mat.vertexColors){
      const k=src[tri[i]]
      paint.setRGB(color.getX(k),color.getY(k),color.getZ(k)).convertLinearToSRGB()
      R=paint.r*255;G=paint.g*255;B=paint.b*255
    }
    for(let y=t;y<=bottom;y++,v1+=dy1,v2+=dy2){
      let u=v1,v=v2,j=y*w+l
      for(let x=l;x<=right;x++,u+=dx1,v+=dx2,j++){
        const s=1-u-v
        if(u<-.00001||v<-.00001||s<-.00001)continue
        const d=p[a+2]*s+p[b+2]*u+p[c+2]*v
        if(d>=z[j])continue
        const k=j*4,light=p[a+3]*s+p[b+3]*u+p[c+3]*v
        if(tex){
          const tx=uv[a>>1]*s+uv[b>>1]*u+uv[c>>1]*v
          const ty=uv[(a>>1)+1]*s+uv[(b>>1)+1]*u+uv[(c>>1)+1]*v
          const from=(round(clamp(tx,0,1)*(tex.w-1))+round(clamp(tex.flip?1-ty:ty,0,1)*(tex.h-1))*tex.w)*4
          if(tex.data[from+3]<96)continue
          data[k]=tex.data[from]*light*(R/255)
          data[k+1]=tex.data[from+1]*light*(G/255)
          data[k+2]=tex.data[from+2]*light*(B/255)
        }else{
          data[k]=R*light;data[k+1]=G*light;data[k+2]=B*light
        }
        data[k+3]=255
        z[j]=d
      }
    }
  }
}

const sky=['court','reef','overtime']
const colors=['#f278ff','#ff9c79','#ffbdc5','#65ffcf','#ffa633','#81ddff']
const floors=[['#1b3041','#566777','#ffe1b5'],['#07232f','#266976','#8fece2'],['#100e2b','#453050','#ff87ba']]
function floorPlane(ctx,w,h,at,k){
  const [dark,light,edge]=floors[k]
  const from=at(-1,0,0),to=at(1,0,0)
  const slope=clamp((to[1]-from[1])/(to[0]-from[0]||1),-.4,.4)
  const line=x=>from[1]+(x-from[0])*slope
  const thickness=max(h*.14,abs(to[0]-from[0])*.21)
  if(line(w*.5)-thickness>h+abs(slope)*w)return
  ctx.save()
  ctx.transform(1,slope,0,1,0,line(0))
  const grad=ctx.createLinearGradient(0,-thickness,0,thickness)
  grad.addColorStop(0,dark);grad.addColorStop(.69,light);grad.addColorStop(1,dark)
  ctx.fillStyle=grad
  ctx.fillRect(0,-thickness,w,thickness*2)
  ctx.fillStyle=dark;ctx.fillRect(0,thickness,w,h+thickness)
  ctx.lineWidth=1
  ctx.strokeStyle=edge+'40'
  ctx.beginPath()
  for(let i=0;i<=8;i++){
    const y=thickness*(i*i/32-1)
    ctx.moveTo(0,y);ctx.lineTo(w,y)
  }
  for(let i=-9;i<=9;i++){
    ctx.moveTo(w*(.5+i*.063),-thickness);ctx.lineTo(w*(.5+i*.155),thickness)
  }
  ctx.stroke()
  ctx.fillStyle=edge
  ctx.fillRect(0,thickness,w,1.6)
  ctx.fillRect(0,-thickness,w,1)
  ctx.fillStyle=light
  ctx.fillRect(0,thickness+5,w,2)
  ctx.restore()
}
function disc(c,x,y,w,h,ink){
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,max(.01,w),max(.01,h),0,0,TAU);c.fill()
}
function halo(c,x,y,r,ink,width){
  c.strokeStyle=ink;c.lineWidth=width;c.beginPath();c.arc(x,y,max(.01,r),0,TAU);c.stroke()
}
function gleam(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,'#fff5ce');g.addColorStop(.23,ink+'cd');g.addColorStop(1,ink+'00')
  disc(c,x,y,r,r,g)
}
function layer(c,at,f,scale){
  for(const p of f.players){
    const [x,y]=at(p.x,0)
    disc(c,x,y,.58*scale,.081*scale,'#00061177')
    disc(c,x,y,.39*scale,.045*scale,'#00061177')
  }
  const hz=f.hazard
  if(hz){
    const [x,y]=at(hz.x,0)
    const size=scale*(hz.type===1?1.07:.78)
    disc(c,x,y,size,size*.18,'#fbe57988')
    c.fillStyle='#f6ca7029'
    if(f.time>hz.start)c.fillRect(x-size,0,size*2,y)
  }
  c.textAlign='center'
  for(const d of f.drops){
    const [x,y]=at(d.x,d.y)
    gleam(c,x,y,scale*.5,'#ffb13a')
    c.font='bold 13px sans-serif';c.fillStyle='#fff'
    c.fillText(items[d.kind],x,y-20)
  }
}

// Project the original in-flight particles and energy ribbons. The light
// source, scale, tint and timing are shared with the shader implementation.
function drawBrush(c,at,brush,scale){
  c.save()
  for(const [name,pool] of Object.entries(brush.pools)){
    if(!pool.visible||!pool.count)continue
    const t=pool.geometry.attributes.tint.array,m=pool.instanceMatrix.array
    const luminous=name==='glow'||name==='flash'
    const small=luminous||['bubble','foam','leaf','shard','flame','star','lotus'].includes(name)
    if(!small)continue
    c.globalCompositeOperation=luminous?'lighter':'source-over'
    for(let j=0;j<pool.count;j+=Math.ceil(pool.count/(luminous?30:70))){
      const i=j*16,k=j*4
      const [x,y]=at(m[i+12],m[i+13],m[i+14])
      const ink='#'+paint.setRGB(t[k],t[k+1],t[k+2]).getHexString()
      const w=clamp(Math.hypot(m[i],m[i+1],m[i+2])*scale,.36,scale*1.7)
      const h=clamp(Math.hypot(m[i+4],m[i+5],m[i+6])*scale,.36,scale*1.7)
      c.globalAlpha=clamp(t[k+3]*(luminous?.45:.77),0,1)
      if(luminous)gleam(c,x,y,max(w,h)*.74,ink)
      else if(name==='bubble'||name==='foam')halo(c,x,y,w,ink,max(.54,w*.07))
      else if(name==='flame')gleam(c,x,y,max(w,h)*.49,ink)
      else if(name==='lotus'||name==='star'){
        const r=min(.18*scale,w)
        c.fillStyle=ink
        c.beginPath()
        for(let n=0;n<=10;n++){
          const theta=n*.2*PI-PI/2,rr=n%2?r*.42:r
          c.lineTo(x+cos(theta)*rr,y+sin(theta)*rr)
        }
        c.fill()
      }else{
        c.beginPath()
        c.ellipse(x,y,w*.57,h*.62,Math.atan2(m[i+1],m[i]),0,TAU)
        c.fillStyle=ink;c.fill()
      }
    }
  }
  const {used,p,c:tint}=brush.filaments
  let on=false
  c.globalCompositeOperation='lighter'
  c.lineJoin='round'
  for(let i=0;i<used;i+=2){
    if(!tint.getW(i)){
      if(on)c.stroke()
      on=false
      continue
    }
    const [x,y]=at((p.getX(i)+p.getX(i+1))*.5,(p.getY(i)+p.getY(i+1))*.5,p.getZ(i))
    if(!on){
      c.lineWidth=max(.9,.015*scale)
      c.globalAlpha=clamp(tint.getW(i),0,.74)
      c.strokeStyle='#'+paint.setRGB(tint.getX(i),tint.getY(i),tint.getZ(i)).getHexString()
      c.beginPath();c.moveTo(x,y);on=true
    }else c.lineTo(x,y)
  }
  if(on)c.stroke()
  c.restore()
}
function paintAction(c,at,f,scale,rig){
  const now=f.poseTime??f.time
  for(const p of f.players){
    const [x,y]=at(p.x,p.y+p.def.h*.52),ink=colors[p.c]
    if(p.guard||p.buff||p.inv>.35&&p.move?.k!==6){
      const r=scale*p.def.h*.58
      halo(c,x,y,r,'#8affffad',1.7)
      disc(c,x,y,r,r,'#47daf31b')
    }
    if(p.transformTime!=null||p.introTime!=null||p.charge>0){
      for(let i=0;i<14;i++){
        const a=(i/14+now*.57)*TAU
        const dx=cos(a)*scale*.85,dy=sin(a)*scale*.85
        gleam(c,x+dx,y+dy,.13*scale,ink)
      }
    }
    if(p.move?.started&&p.t>p.move.wind&&p.t<p.move.wind+.34){
      const progress=(p.t-p.move.wind)/.34,length=p.move.k===6?1.41:.7
      c.save()
      c.translate(x,y)
      c.scale(p.dir,1)
      c.globalAlpha=sin(progress*PI)**.5
      c.strokeStyle=ink
      c.lineWidth=scale*.041
      c.shadowColor=ink;c.shadowBlur=8
      c.beginPath();c.arc(0,0,scale*length,-1.87+progress,1.13+progress);c.stroke()
      c.restore()
    }
  }
  for(const obj of f.pulses){
    const [x,y]=at(obj.x,obj.y)
    const r=scale*obj.r
    const ink=colors[obj.owner.c]
    if(obj.kind==='rock'){
      disc(c,x,y,r,r*.85,'#6f422b')
      for(let j=0;j<9;j++)disc(c,x+r*.62*cos(j*2.4),y+r*.6*sin(j*2.4),r*.17,r*.14,'#a46740')
      halo(c,x,y,r,'#ffaf60',2)
    }else if(obj.kind==='petals'){
      disc(c,x,y,r,r*.22,'#ff6d956a')
      for(let j=0;j<33;j++){
        const angle=now*2+j*2.4
        disc(c,x+cos(angle)*r,y+sin(angle)*r*.24-(j*39%9)*2.3,3,2,'#ffafde')
      }
    }else{
      gleam(c,x,y,r*1.46,ink)
      halo(c,x,y,r*.83,'#fff1da',1.2)
    }
  }
  const cut=f.cut
  if(cut){
    const q=f.players[cut.j],ink=colors[f.players[cut.i].c]
    const [x,y]=at(q.x,q.y+.84)
    for(let i=0;i<14;i++){
      const a=i*2.4+now*1.35
      const r=scale*(.59+.53*sin(i*2.21+now*3.1)**2)
      gleam(c,x+r*cos(a),y+r*sin(a),max(2,scale*.049),ink)
    }
  }
  if(rig.flash>.06){
    const [x,y]=at(rig.origin.x,rig.origin.y)
    c.save()
    c.globalAlpha=min(.6,rig.flash*.74)
    gleam(c,x,y,scale*.94,'#'+rig.color.getHexString())
    c.restore()
  }
}

class SoftwareDisplay{
  constructor(canvas){
    this.canvas=canvas
    this.ctx=canvas.getContext('2d',{alpha:false})
    this.software=true
    this.shadowMap={}
    this.buffer=document.createElement('canvas')
    this.buf=this.buffer.getContext('2d')
    this.draw=m=>drawMesh(this,m)
    this.pos=new Vector3()
    this.at=(x,y,z=0)=>{
      this.pos.set(x,y,z).applyMatrix4(pv)
      return [this.pos.x,this.pos.y]
    }
  }
  setPixelRatio(p){this.dpr=p}
  setSize(w,h){
    const ratio=min(this.dpr,1.35,Math.sqrt(180000/(w*h)))
    this.w=this.buffer.width=this.canvas.width=max(1,round(w*ratio))
    this.h=this.buffer.height=this.canvas.height=max(1,round(h*ratio))
    this.z=new Float32Array(this.w*this.h)
    this.image=this.buf.createImageData(this.w,this.h)
    this.data=this.image.data
    this.screen=new Matrix4().set(this.w*.5,0,0,this.w*.5,0,-this.h*.5,0,this.h*.5,0,0,1,0,0,0,0,1)
  }
  resize(){}
  async environment(k){
    const image=new Image()
    await new Promise((resolve,reject)=>{
      image.onload=resolve;image.onerror=reject
      image.src=window.rrMedia['./media/'+sky[k]+'.webp']
    })
    return {image,root:{visible:true},update(){}}
  }
  render(scene,cam,rig,quality,f,stage){
    const {w,h,ctx:c,at}=this
    cam.updateMatrixWorld()
    scene.updateMatrixWorld()
    pv.copy(this.screen).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)
    const img=stage.zone.image,ratio=max(w/img.width,h/img.height)
    const bgW=img.width*ratio,bgH=img.height*ratio
    c.drawImage(img,(w-bgW)*(.5+.065*sin(cam.position.x*.69)),(h-bgH)/2,bgW,bgH)
    c.fillStyle='#06172742';c.fillRect(0,0,w,h)
    const scale=clamp(h/(.65*max(1,abs(cam.position.z))),13,h*.78)
    floorPlane(c,w,h,at,stage.k)
    layer(c,at,f,scale)
    this.z.fill(1e6);this.data.fill(0)
    for(const actor of stage.actors){
      if(actor.root.visible){
        for(const child of actor.root.children)if(child.isGroup)child.traverseVisible(this.draw)
      }
    }
    if(f.cut){
      stage.feature.set.root.traverseVisible(this.draw)
      stage.feature.echoRoot.traverseVisible(this.draw)
    }
    if(f.movie){
      const {tree,flower}=stage.cine
      const {treeGrowth,treeFade}=tree.uniforms
      const amount=treeGrowth.value*treeFade.value
      if(amount>.015){
        tree.art.scale.setScalar(amount)
        tree.art.updateWorldMatrix(true,true)
        tree.art.traverseVisible(this.draw)
      }
      if(flower.scale.x>.02)flower.traverseVisible(this.draw)
    }
    this.buf.putImageData(this.image,0,0)
    c.drawImage(this.buffer,0,0)
    if(!f.movie)drawBrush(c,at,stage.powers.brush,scale)
    paintAction(c,at,f,scale,rig)
  }
}

export function makeRenderer(canvas,WebGLRenderer){
  const options={alpha:true,antialias:true,powerPreference:'default'}
  let context
  try{context=canvas.getContext('webgl2',options)}catch{}
  return context?new WebGLRenderer({canvas,context,...options}):new SoftwareDisplay(canvas)
}
