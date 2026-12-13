"""Build an editable Blender 4.3 file containing the 1v1 willow scene.

  node tools/bake-actors.cjs /tmp/lin-bake
  python tools/build-studio.py /tmp/lin-bake
  blender -b --python tools/build-studio.py -- /tmp/lin-bake
Supply an optional second path to choose the destination .blend file.
"""
import bpy
from pathlib import Path
from mathutils import Vector, Quaternion
import numpy as np
from collections import defaultdict
from math import pi, tan, radians
import sys
import json
import struct

here = Path(__file__).resolve().parent.parent
args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
cache = Path(args[0] if args else 'bake-cache').resolve()
output = Path(args[1]).resolve() if len(args)>1 else here/'Rift-Studio.blend'
entry = json.loads((cache/'duel.json').read_text())
assert [item['id'] for item in entry['actors']]==['lin','iori']
rate = entry['rate']
move = entry['move']
end=entry['frames']-1
assert end==455 and rate==60
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.name = '黛玉  /  '+move
sc.render.fps = rate
sc.frame_start,sc.frame_end = 0,end
sc.render.resolution_x = 1920
sc.render.resolution_y = 1080
sc.render.resolution_percentage = 100
sc.render.engine = 'CYCLES'
sc.cycles.samples = 48
sc.cycles.use_denoising = True
sc.sync_mode = 'FRAME_DROP'
sc.view_settings.view_transform = 'AgX'
sc.view_settings.exposure = .16
sc.world = bpy.data.worlds.new('Studio / 月色')
sc.world.use_nodes = True
background=sc.world.node_tree.nodes.get('Background')
background.inputs['Color'].default_value = (.042,.042,.098,1)
background.inputs['Strength'].default_value = .46
shot_names=['对峙','拂扇','俯身','抱柳','起根','横扫','命中','腾空','落地','收势','归位']
for frame,i in entry['cuts']:
    sc.timeline_markers.new(f'{i+1:02}  {shot_names[i]}',frame=frame)
sc.timeline_markers.new('撞击',frame=266)
sc.timeline_markers.new('落地反弹',frame=326)
def new_collection(name):
    col = bpy.data.collections.new(name)
    sc.collection.children.link(col)
    return col

def put(obj,collection):
    for col in list(obj.users_collection):
        col.objects.unlink(obj)
    collection.objects.link(obj)
    return obj

def paint_weights(mesh,who):
    raw=(here/'dist/media'/(who+'.glb')).read_bytes()
    length=struct.unpack_from('<I',raw,12)[0]
    info=json.loads(raw[20:20+length])
    attr=info['meshes'][0]['primitives'][0]['attributes']['_GRAVITY_WEIGHT']
    acc=info['accessors'][attr]
    view=info['bufferViews'][acc['bufferView']]
    offset=28+length+view.get('byteOffset',0)+acc.get('byteOffset',0)
    assert acc['count']==len(mesh.data.vertices)
    for j,name in enumerate(('Cloth.Gravity','Cloth.Sleeves','Cloth.Skirt','Cloth.Short')):
        groups=defaultdict(list)
        for index,n in enumerate(raw[offset+j:offset+acc['count']*4:4]):
            if n:
                groups[n].append(index)
        if not groups:
            continue
        vg=mesh.vertex_groups.new(name=name)
        for n,verts in groups.items():
            vg.add(verts,n/255.,'REPLACE')
        print(name,mesh.name,sum(map(len,groups.values())))

def hem_limit(mesh):
    # Post-armature lower bound, editable in the Geometry Nodes workspace.
    tree=bpy.data.node_groups.new('裙摆  /  离地约束','GeometryNodeTree')
    for io in ('INPUT','OUTPUT'):
        tree.interface.new_socket(name='Geometry',in_out=io,socket_type='NodeSocketGeometry')
    def node(kind,x,y):
        it=tree.nodes.new(kind)
        it.location=(x,y)
        return it
    source=node('NodeGroupInput',0,180)
    pos=node('GeometryNodeInputPosition',0,-10)
    xyz=node('ShaderNodeSeparateXYZ',186,-10)
    clamp=node('ShaderNodeMath',380,-180)
    clamp.operation='MAXIMUM'
    clamp.inputs[1].default_value=.002
    merge=node('ShaderNodeCombineXYZ',590,0)
    output=node('GeometryNodeSetPosition',805,180)
    end=node('NodeGroupOutput',1026,180)
    link=tree.links.new
    link(source.outputs['Geometry'],output.inputs['Geometry'])
    link(pos.outputs[0],xyz.inputs[0])
    link(xyz.outputs[0],merge.inputs[0])
    link(xyz.outputs[1],merge.inputs[1])
    link(xyz.outputs[2],clamp.inputs[0])
    link(clamp.outputs[0],merge.inputs[2])
    link(merge.outputs[0],output.inputs['Position'])
    link(output.outputs['Geometry'],end.inputs['Geometry'])
    mesh.modifiers.new('裙摆  /  离地约束','NODES').node_group=tree

def organize(obj,actor):
    if obj.type=='EMPTY':
        obj.empty_display_size=.036
    if obj.type=='ARMATURE':
        obj.data.display_type='STICK'
        obj.show_in_front=False
    data=obj.animation_data
    if not data:
        return
    actions={s.action for tr in data.nla_tracks for s in tr.strips}
    if data.action:
        actions.add(data.action)
    assert len(actions)==1,obj.name
    action=actions.pop()
    action.use_fake_user=True
    action['技能']=move
    action['斗士']=actor['name']
    action['帧率']=rate
    role='骨骼' if obj.type=='ARMATURE' else '根节点' if obj.name.endswith('_Root') else '道具 '+obj.name
    action.name=actor['name']+' / '+role+' / '+move
    data.action=None
    for old in list(data.nla_tracks):
        data.nla_tracks.remove(old)
    track=data.nla_tracks.new()
    track.name=role
    strip=track.strips.new(move,0,action)
    strip.name=move
    strip.extrapolation='HOLD_FORWARD'
    strip.blend_type='REPLACE'
    strip.use_auto_blend=False
    strip.blend_in=strip.blend_out=0
    assert abs(strip.frame_end-end)<.1

def load_glb(name,col):
    prior=set(sc.objects)
    bpy.ops.import_scene.gltf(filepath=str(cache/(name+'.glb')),import_pack_images=True,
                             disable_bone_shape=True,bone_heuristic='BLENDER',merge_vertices=False)
    loaded=[put(o,col) for o in sc.objects if o not in prior]
    return loaded

def finalize(data,name,linear=True):
    action=data.animation_data.action
    action.name=name
    action.use_fake_user=True
    if linear:
        for curve in action.fcurves:
            for key in curve.keyframe_points:
                key.interpolation='LINEAR'

rigs=[]
for i,actor in enumerate(entry['actors']):
    objs=load_glb(actor['id'],new_collection(f"0{i+1}  /  {actor['name']}"))
    for o in objs:
        organize(o,actor)
    skin=max((o for o in objs if o.type=='MESH'),key=lambda o:len(o.data.vertices))
    paint_weights(skin,actor['id'])
    if i==0:
        hem_limit(skin)
    rigs.append(next(o for o in objs if o.type=='ARMATURE'))
# Check that reparenting into Blender NLA keeps the hand, thumb and prop
# aligned, including frames in which the fan appears and disappears.
checks = [dict(actor['checks']) for actor in entry['actors']]
fan_checks = dict(entry['actors'][0].get('fan',[]))
fan = sc.objects.get('PlumSilkFan')
grip_errors=[]
errors=[[] for rig in rigs]
for frame in range(end+1):
    sc.frame_set(frame)
    for rig,samples,distances in zip(rigs,checks,errors):
        for bone,x,y,z in samples.get(frame,[]):
            point=rig.matrix_world@rig.pose.bones[bone].head
            distances.append((point-Vector((x,-z,y))).length)
    if frame in fan_checks:
        for local,(x,y,z) in zip([(0,0,0),(0,0,-.104),(.29,0,.17)],fan_checks[frame]):
            grip_errors.append((fan.matrix_world@Vector(local)-Vector((x,-z,y))).length)
for rig,distances in zip(rigs,errors):
    print(rig.name,len(rig.data.bones),'bones, maximum world-joint error:',max(distances))
    assert len(distances)>=60 and max(distances)<.001
if grip_errors:
    print('Fan pin, grip and outer rib, maximum position error:',max(grip_errors))
    assert max(grip_errors)<.001

def pose_keys(o,rows,cam=False):
    o.rotation_mode='QUATERNION'
    last=None
    to_z=Quaternion((1,0,0),pi/2)
    for t,row in enumerate(rows):
        x,y,z,qx,qy,qz,qw=row[:7]
        rot=to_z@Quaternion((qw,qx,qy,qz))
        if not cam:
            rot=rot@to_z.inverted()
        if last and last.dot(rot)<0:
            rot.negate()
        last=rot
        o.location=(x,-z,y)
        o.rotation_quaternion=rot
        o.keyframe_insert('location',frame=t)
        o.keyframe_insert('rotation_quaternion',frame=t)
    finalize(o,o.name+' / 轨迹')

# Absolute tree transforms are independent of local bends. Animate only two
# neighbouring shape keys at a time. Preserve the imported UVs and vertex tint.
willow=new_collection('03  /  垂杨柳')
tree=load_glb('tree',willow)
root=bpy.data.objects.new('扬柳 / 旋转中心',None)
willow.objects.link(root)
root.empty_display_size=.16
pose_keys(root,entry['tree'])
names={'wood':'根与树干','earth':'泥土','leaves':'柳叶','brush':'柔枝','bloom':'化花'}
for o in tree:
    part=o.name.split(' / ')[1]
    o.parent=root
    o.name='垂杨柳 / '+names[part]
    shapes=entry['shapes'][part]
    o.shape_key_add(name='Basis')
    for i,frame in enumerate(shapes):
        values=np.fromfile(cache/f'{part}-{frame}.bin',dtype=np.float32).reshape((-1,3))
        assert len(values)==len(o.data.vertices) and np.isfinite(values).all()
        vec=np.empty_like(values)
        vec[:,0]=values[:,0]
        vec[:,1]=-values[:,2]
        vec[:,2]=values[:,1]
        block=o.shape_key_add(name=f'{frame:03}  /  {names[part]}',from_mix=False)
        block.data.foreach_set('co',vec.ravel())
        if i:
            block.value=0
            block.keyframe_insert('value',frame=shapes[i-1])
        block.value=1
        block.keyframe_insert('value',frame=frame)
        if i<len(shapes)-1:
            block.value=0
            block.keyframe_insert('value',frame=shapes[i+1])
    finalize(o.data.shape_keys,'形态 / '+names[part])
    # Shader alpha varies across individual vertices. Use per-part timing in
    # Blender, retaining the unfurl and branch movement in editable shape keys.
    appear,disappear={'wood':(125,292),'brush':(145,289),'leaves':(153,288),
                      'earth':(134,296),'bloom':(277,311)}[part]
    for frame,hidden in ((0,True),(appear,False),(disappear,True),(end,True)):
        o.hide_render=o.hide_viewport=hidden
        o.keyframe_insert('hide_render',frame=frame)
        o.keyframe_insert('hide_viewport',frame=frame)
    finalize(o,'显隐 / '+names[part],linear=False)
    nodes=o.active_material.node_tree
    bsdf=nodes.nodes.get('Principled BSDF')
    if bsdf and not bsdf.inputs['Alpha'].is_linked:
        alpha=bsdf.inputs['Alpha']
        for frame,value in ((appear,0),(appear+5,1),(disappear-11,1),(disappear,0)):
            alpha.default_value=value
            alpha.keyframe_insert('default_value',frame=frame)
        finalize(nodes,'渐隐 / '+names[part])

deck=new_collection('04  /  潇湘月庭')
load_glb('court',deck)
for mat in bpy.data.materials:
    if mat.use_nodes:
        shader=mat.node_tree.nodes.get('Principled BSDF')
        if shader:
            mat.diffuse_color=shader.inputs['Base Color'].default_value
lights=new_collection('05  /  镜头与灯光')
def face(obj,point):
    obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
def light(name,pos,color,power,size):
    data=bpy.data.lights.new(name,'AREA')
    data.energy=power
    data.color=color
    data.shape='DISK'
    data.size=size
    obj=bpy.data.objects.new(name,data)
    lights.objects.link(obj)
    obj.location=pos
    face(obj,(0,0,.91))
light('主光',(2.6,-3.1,4.3),(1,.83,.74),253,3)
light('补光',(-2.5,-2.4,2.3),(.45,.68,1),102,3)
light('轮廓',(-1.5,2.4,2.8),(.35,.63,1),258,1.7)
light('发丝',(1.8,1.1,3.7),(.46,.74,1),270,1.9)
def pulse(name,position,color,power,frames):
    data=bpy.data.lights.new(name,'POINT')
    data.color=color
    data.shadow_soft_size=.34
    obj=bpy.data.objects.new(name,data)
    lights.objects.link(obj)
    obj.location=position
    for frame,level in frames:
        data.energy=power*level
        data.keyframe_insert('energy',frame=frame)
    finalize(data,name+' / 亮度')

pulse('拔柳 / 地光',(-.82,-.32,.31),(1,.23,.14),38,[(117,0),(145,.9),(166,1),(192,0)])
pulse('撞击 / 闪光',(1.1,-.5,1.16),(1,.55,.28),107,[(263,0),(266,1),(269,.67),(279,0)])
cam=bpy.data.cameras.new('月庭 / '+move)
cam.sensor_fit='VERTICAL'
cam.sensor_height=24
cam.lens=12/tan(radians(entry['camera'][0][8])*.5)
cam.dof.use_dof=True
cam.dof.aperture_fstop=5.6
camera=bpy.data.objects.new(cam.name,cam)
lights.objects.link(camera)
sc.camera=camera
pose_keys(camera,entry['camera'],True)
for frame,row in enumerate(entry['camera']):
    cam.dof.focus_distance=row[7]
    cam.keyframe_insert('dof.focus_distance',frame=frame)
finalize(cam,'摄影机 / 对焦')

# A moving, packed background plate affects camera rays only.
world=sc.world.node_tree
def world_node(kind,x,y):
    node=world.nodes.new(kind)
    node.location=(x,y)
    return node
coord=world_node('ShaderNodeTexCoord',-1050,100)
scale=world_node('ShaderNodeVectorMath',-850,100)
scale.operation='MULTIPLY'
offset=world_node('ShaderNodeVectorMath',-647,100)
offset.operation='ADD'
texture=world_node('ShaderNodeTexImage',-443,100)
texture.image=bpy.data.images.load(str(here/'dist/media/court.jpg'))
texture.image.pack()
env=world_node('ShaderNodeBackground',-142,100)
env.inputs[1].default_value=.84
path=world_node('ShaderNodeLightPath',-130,370)
mix=world_node('ShaderNodeMixShader',129,96)
background.location=(-130,-132)
out=world.nodes.get('World Output')
out.location=(348,96)
link=world.links.new
link(coord.outputs['Window'],scale.inputs[0])
link(scale.outputs[0],offset.inputs[0])
link(offset.outputs[0],texture.inputs[0])
link(texture.outputs[0],env.inputs[0])
link(path.outputs['Is Camera Ray'],mix.inputs[0])
link(background.outputs[0],mix.inputs[1])
link(env.outputs[0],mix.inputs[2])
link(mix.outputs[0],out.inputs[0])
for frame,row in enumerate(entry['camera']):
    u,v,sw,sh=row[9:]
    scale.inputs[1].default_value=(sw,sh,1)
    offset.inputs[1].default_value=(u-sw*.5,v-sh*.5,0)
    scale.inputs[1].keyframe_insert('default_value',frame=frame)
    offset.inputs[1].keyframe_insert('default_value',frame=frame)
finalize(world,'月庭 / 背景视差')

guide=bpy.data.texts.new('00  使用说明')
guide.write(f'''林黛玉　/　{move}　　{rate} fps
0 至 {end} 帧，时长 7.6 秒。空格播放，小键盘 0 切换摄影机视图。
第 125 帧柳树初现，第 184 帧拔起，第 266 帧击中，第 326 帧着地。
时间线上保留 11 个镜位的切换标记。摄影机使用逐帧位置、四元数和对焦距离。
在非线性动画编辑器中选中角色骨架的条带，按 Tab 进入编辑。
根节点、道具与骨架分别采样。改动节奏时，请同时移动这些条带。
握扇可看第 58 与 383 帧。扇子名为 PlumSilkFan，跟随右手，五指各有抓握动画。
受击可看第 266 至 424 帧。八神庵屈膝落地后翻身，以左掌撑地，再回到防御架势。
点击视图右上方的叠加按钮查看骨架。
角色网格的 Cloth.Gravity 等顶点组保存了重力及衣袖、裙摆和衣带权重。
衣物辅助骨链跟随动作，裙摆含离地约束。网页着色器中的局部碰撞与细微摆动未重建。
柳树中心轨迹逐帧烘焙，柔枝、树根、柳叶等按关键时间抽帧生成形态键。
各部位分别切换可见性。花瓣和泥土显隐已简化，未包含飞尘、光晕、音效与命中判定。
摄影机渲染包含月庭背景。实体预览只显示网格，灯光、地面与材质和网页存在差异。
修改工程不会自动写回网页。''')
bpy.ops.object.select_all(action='DESELECT')
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.shading.type='SOLID'
            view.shading.color_type='TEXTURE'
            view.shading.show_cavity=True
            view.shading.light='STUDIO'
            view.region_3d.view_perspective='CAMERA'
            view.region_3d.view_camera_zoom=15
        elif area.type=='TEXT_EDITOR':
            area.spaces.active.text=guide
sc.frame_set(0)
bpy.context.view_layer.update()
assert len([o for o in sc.objects if o.type=='ARMATURE'])==2
assert all(img.packed_file for img in bpy.data.images if img.source=='FILE')
assert all(a.use_fake_user for a in bpy.data.actions)
print('Validated',move,len(bpy.data.actions),'editable actions,',len(sc.objects),'objects,',len(bpy.data.images),'images')
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
