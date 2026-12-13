"""Rig the muscular Meshy T-pose in glTF coordinates. Run with numpy and scipy."""
from pathlib import Path
DEST=Path(__file__).resolve().parents[2]/'派大星_Meshy'/'肌肉形态'
stem='StarPower'
H=1.4

import numpy as np, struct,json
from scipy.spatial.transform import Rotation as R
from scipy import sparse
p=DEST/(stem+'_Meshy.glb')
with p.open('rb') as f:
 h=struct.unpack('<4sIIII',f.read(20))
 d=json.loads(f.read(h[3]));f.read(8);buff=bytearray(f.read())
def attr(i):
 a=d['accessors'][i];b=d['bufferViews'][a['bufferView']];n={'SCALAR':1,'VEC3':3,'VEC2':2,'VEC4':4}[a['type']]
 return np.frombuffer(buff,offset=b.get('byteOffset',0)+a.get('byteOffset',0),count=n*a['count'],dtype={5121:'u1',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]).reshape(-1,n)
prim=d['meshes'][0]['primitives'][0];vId=prim['attributes']['POSITION']
verts=attr(vId);faces=attr(prim['indices']).reshape(-1,3).astype(int)
lo=verts.min(0);hi=verts.max(0);origin=(hi+lo)*.5;origin[1]=lo[1]
verts[:]=(verts-origin)*(H/(hi-lo)[1])
x,y,z=verts.T;u=abs(x)
d['accessors'][vId].update(min=verts.min(0).tolist(),max=verts.max(0).tolist())
assert p.suffix=='.glb' and h[2]==p.stat().st_size
def smooth(lo,hi,x):
 v=np.clip((x-lo)/(hi-lo),0,1);return v*v*(3-2*v)
# Preserve the source mesh, materials and T-pose, build symmetric chains from its joint layout
positions={}; parents={}; mat={}
def bone(name,parent,pos,end):
 p=np.array(pos);q=np.array(end)-p;q=q/np.linalg.norm(q)
 ref=np.array([0,0,1]) if abs(q[2])<.92 else np.array([0,1,0])
 a=np.cross(q,ref);a/=np.linalg.norm(a)
 m=np.eye(4);m[:3,:3]=np.stack([a,q,np.cross(a,q)],axis=1);m[:3,3]=p
 mat[name]=m;parents[name]=parent;positions[name]=p
def chain(prefix,parent,names,points):
 for i,name in enumerate(names):
  bone(prefix+name,parent,points[i],points[i+1]);parent=prefix+name

chain('',None,['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTip','Cap','Cap_End'],[(0,.381,-.018),(0,.492,-.018),(0,.635,-.02),(0,.76,-.02),(0,.887,-.02),(0,.936,-.02),(0,1.146,-.021),(0,1.267,-.026),(.018,1.381,-.109),(.019,1.399,-.119)])
for s,sgn in [('Left',1),('Right',-1)]:
 def mir(pts):return np.array(pts)*[sgn,1,1]
 chain(s,'Spine2',['Shoulder','Arm','ForeArm','Hand','Hand_End'],mir([(.071,.841,-.023),(.304,.859,-.024),(.552,.821,-.028),(.692,.828,-.028),(.873,.835,-.026),(.89,.835,-.026)]))
 chain(s,s+'Hand',['HandThumb1','HandThumb_End'],mir([(.717,.813,.007),(.782,.761,.046),(.788,.748,.051)]))
 chain(s,'Hips',['UpLeg','Leg','Foot','Foot_End'],mir([(.128,.378,-.011),(.138,.210,-.020),(.138,.098,-.019),(.14,.018,.112),(.14,.012,.136)]))
names=list(positions)
weights=np.zeros((len(verts),len(names)),np.float32)
def add(name,amt): weights[:,names.index(name)]+=amt
def vertical(names,levels,base):
 left=base
 for n,(a,b) in zip(names,levels):
  f=smooth(a,b,y)
  add(n,left*(1-f));left=left*f
 add(names[-1],left)

# Select the lower axilla independent of the chest and the shorts.
arm=smooth(.183,.322,u)*smooth(.645,.762,y)
arm=np.maximum(arm,smooth(.26,.33,u)*smooth(.64,.699,y))
low=(1-arm)*smooth(.452,.259,y)
vertical(['Hips','Spine','Spine1','Spine2','Neck','Head','HeadTip','Cap'],[(.406,.56),(.558,.695),(.691,.813),(.83,.939),(.87,.944),(1.12,1.212),(1.245,1.291)],1-arm-low)
for side,sgn in [('Left',1),('Right',-1)]:
 chunk=arm*(sgn*x>0)
 palm=chunk*smooth(.656,.72,u)
 tip=smooth(-.006,.037,z)*smooth(.83,.774,y)*smooth(.68,.752,u)
 add(side+'HandThumb1',palm*tip)
 add(side+'Hand',palm*(1-tip))
 forearm=(chunk-palm)*smooth(.481,.609,u)
 add(side+'ForeArm',forearm)
 shoulder=(chunk-palm-forearm)*smooth(.363,.23,u)
 add(side+'Shoulder',shoulder)
 add(side+'Arm',chunk-palm-forearm-shoulder)
 width=.009+.119*smooth(.28,.42,y)
 vertical([side+'Foot',side+'Leg',side+'UpLeg'],[(.067,.123),(.131,.271)],low*smooth(-width,width,x*sgn))
assert np.max(abs(weights.sum(1)-1))<1e-4
# Smooth along surface neighbors and weld UV seam weights. Nearby detached surfaces must remain independent.
un,ix,rev=np.unique(verts,return_index=True,return_inverse=True,axis=0)
rev=rev.reshape(-1)
fc=rev[faces];r=fc.ravel();c=fc[:,[1,2,0]].ravel()
A=sparse.csr_matrix((np.ones(len(r),np.float32),(r,c)),shape=(len(un),len(un)))
A=A+A.T
A=sparse.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
orig=weights[ix];work=orig.copy()
for it in range(6):
 blend=(.095+.42*smooth(.87,.65,abs(un[:,0])))[:,None]
 work=(1-blend)*work+blend*(A@work)
 work/=work.sum(1,keepdims=True)
weights=work[rev]
ii=np.argsort(-weights,axis=1)[:,:4]
ww=np.take_along_axis(weights,ii,axis=1);ww[ww<.0001]=0;ww/=ww.sum(1,keepdims=True)
assert np.isfinite(ww).all() and np.max(abs(ww.sum(1)-1))<1e-5
buff=bytearray(buff)
def ins(a,typ,ctype,vertex=False):
 global buff
 buff+=b'\x00'*(-len(buff)%4);b=a.tobytes()
 v={'buffer':0,'byteOffset':len(buff),'byteLength':len(b)}
 if vertex:v['target']=34962
 d['bufferViews'].append(v);buff+=b
 d['accessors'].append({'bufferView':len(d['bufferViews'])-1,'count':len(a),'componentType':ctype,'type':typ})
 return len(d['accessors'])-1
prim['attributes']['JOINTS_0']=ins(ii.astype('u1'),'VEC4',5121,True)
prim['attributes']['WEIGHTS_0']=ins(ww.astype('<f4'),'VEC4',5126,True)
print('joints',len(names),'bound',len(np.unique(ii[ww>0])), 'max weight error',abs(ww.sum(1)-1).max())
nodes=[{'name':stem,'children':[1,2]},{'mesh':0,'name':stem+'_Body','skin':0}]
def display(n):return ('Custom:' if n.endswith(('Strap','Shirt','HeadTip','Cap','Cap_End')) else 'mixamorig:')+n
ibm=[]
for name in names:
 parent=parents[name];m=mat[name]
 local=np.linalg.inv(mat[parent])@m if parent else m
 node={'name':display(name),'translation':local[:3,3].tolist(),'rotation':R.from_matrix(local[:3,:3]).as_quat().tolist()}
 children=[i+2 for i,n in enumerate(names) if parents[n]==name]
 if children:node['children']=children
 nodes.append(node);ibm.append(np.linalg.inv(m).T)
d['nodes']=nodes;d['scenes'][0]['nodes']=[0]
d['skins']=[{'inverseBindMatrices':ins(np.asarray(ibm,dtype='<f4'),'MAT4',5126),'name':stem+'_Skin','joints':list(range(2,len(nodes))),'skeleton':2}]
d['buffers'][0]['byteLength']=len(buff)
d['asset']['generator']='Meshy 7.5 / '+stem+' custom rig'
def pack(d,buff):
 b=json.dumps(d,ensure_ascii=True,separators=(',',':')).encode()
 b+=b' '*(-len(b)%4);buff=buff+b'\0'*(-len(buff)%4)
 return struct.pack('<4sIIII',b'glTF',2,len(b)+len(buff)+28,len(b),0x4e4f534a)+b+struct.pack('<II',len(buff),0x004e4942)+buff
(DEST/(stem+'_Rigged.glb')).write_bytes(pack(d,buff))
