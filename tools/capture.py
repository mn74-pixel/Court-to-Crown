# Blender -b --factory-startup -P tools/capture.py -- /path/to/bvh
import bpy,sys,json,pathlib
from mathutils import Vector
folder=pathlib.Path(sys.argv[-1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
for name in ['09','08','06_02']:
    path=folder/(name+'.bvh')
    bpy.ops.import_anim.bvh(filepath=str(path),global_scale=.0254,axis_forward='-Z',axis_up='Y')
    obj=bpy.context.object
    frames=[]
    for i in range(1,len(path.read_text().split('Frame Time:')[1].strip().splitlines())):
        sc.frame_set(i)
        def joint(n):return obj.matrix_world @ obj.pose.bones[n].head
        hip=joint('Hips')
        x=joint('LeftUpLeg')-joint('RightUpLeg')+joint('LeftArm')-joint('RightArm')
        x.z=0
        x.normalize()
        z=x.cross(Vector((0,0,1)))
        def loc(n):
            d=joint(n)-hip
            return [round(v,5) for v in (x.dot(d),d.z,z.dot(d))]
        frames.append({k:loc(k) for k in ['LeftFoot','RightFoot','LeftHand','RightHand','LeftArm','LeftUpLeg','Neck']}|{'h':hip.z})
    (folder/(name+'.json')).write_text(json.dumps(frames))
    bpy.data.objects.remove(obj,do_unlink=True)
# Retarget to the game's joint landmarks. The runtime solves the knees and elbows.
J=json.loads(pathlib.Path('body-data.js').read_text().split('"joints":')[1].split('}')[0]+'}')
rig=bpy.data.armatures.new('Court')
body=bpy.data.objects.new('Court to Crown',rig)
sc.collection.objects.link(body)
bpy.context.view_layer.objects.active=body
body.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
def axis(v):return (v[0],-v[2],v[1])
def bone(n,a,b,parent=None):
    e=rig.edit_bones.new(n)
    e.head=axis(a)
    e.tail=axis(b)
    if parent:e.parent=rig.edit_bones[parent]
bone('root',[0,.95,0],J['neck'])
bone('head',J['neck'],J['skull'],'root')
for s in 'LR':
    for a,b,c in [('thigh','shin','foot'),('uarm','farm','hand')]:
        bone(a+s,J[a+s],J[b+s],'root')
        bone(b+s,J[b+s],J[c+s],a+s)
        bone(c+s,J[c+s],[J[c+s][0],J[c+s][1],J[c+s][2]+.12])
bpy.ops.object.mode_set(mode='POSE')
for s in 'LR':
    for n,target in [('shin','foot'),('farm','hand')]:
        ik=body.pose.bones[n+s].constraints.new('IK')
        ik.target=body
        ik.subtarget=target+s
        ik.chain_count=2
        ik.use_stretch=False
bpy.ops.object.mode_set(mode='OBJECT')
def read(name):return json.loads((folder/(name+'.json')).read_text())
clips={}
for name,source,start,length,base in [('walk','08',62,124,1),('run','09',62,87,41)]:
    data=read(source)
    rows=[]
    for i in range(33):
        p=data[round(start+length*(i%32)/32)]
        scale=2 if source=='09' else 2.3
        foot=p['LeftFoot']
        hand=p['LeftHand']
        rows.append([max(0,(p['h']+foot[1]-.055)*scale),foot[2]*scale,hand[1]*scale,hand[2]*scale,p['LeftArm'][2]*scale])
    clips[name]=rows[:-1]
    for i in range(33):
        for s,sign,r in [('L',1,rows[i]),('R',-1,rows[(i+16)%32])]:
            for n,v in [('foot',[sign*.16,.10+r[0],r[1]]),('hand',[sign*.31,1.12+r[2],.22+r[3]])]:
                b=body.pose.bones[n+s]
                b.location=b.bone.matrix_local.to_3x3().inverted()@(Vector(axis(v))-b.bone.head_local)
                b.keyframe_insert('location',frame=base+i)
    sc.timeline_markers.new(name,frame=base)
# Additional additive pose channels: knee bend, lean, lateral tilt, shoulder yaw, trailing heel.
tracks={
 'board':[(0,0,0,0,0),(.012,.036,.014,-.04,.025),(0,-.045,.055,.092,.07),(0,-.07,.062,.105,.087),(0,-.04,.042,.08,.046),(.012,.023,-.01,-.018,0),(.035,.075,-.04,-.083,0),(.01,.038,-.014,-.025,0),(0,0,0,0,0)],
 'dish':[(0,0,0,0,0),(.034,.024,-.042,-.16,0),(.009,.077,.034,.14,.026),(0,.049,.043,.19,.057),(.015,.021,.012,.075,.025),(0,0,0,0,0)],
 'receive':[(0,0,0,0,0),(.012,.077,.016,.093,.027),(.052,-.026,.03,-.078,0),(.024,.014,0,-.042,0),(0,0,0,0,0)],
 'finish':[(0,0,0,0,0),(.055,.105,.05,-.09,0),(0,-.045,.085,.12,.17),(0,-.065,.04,.16,.23),(0,.045,-.025,.06,.10),(.072,.12,0,0,0),(0,0,0,0,0)],
 'cut':[(0,0,0,0,0),(.042,.035,-.09,-.13,.018),(.064,.07,-.12,-.055,.03),(.021,.055,.05,.11,.08),(0,0,0,0,0)],
 'guard':[(0,0,0,0,0),(.032,.015,-.04,.08,.025),(.045,.04,-.055,.11,.045),(.014,.02,-.023,.055,.02),(0,0,0,0,0)],
 'shot':[(0,0,0,0,0),(0,-.035,.035,.075,.045),(0,-.04,.028,.065,.065),(0,-.018,.02,.055,.028),(.034,.06,0,.03,0),(0,0,0,0,0)]}
for name,keys in tracks.items():
    ctrl=bpy.data.objects.new(name,None)
    sc.collection.objects.link(ctrl)
    for i,row in enumerate(keys):
        ctrl.location=row[:3]
        ctrl.rotation_euler=(row[3],row[4],0)
        for k in ['location','rotation_euler']:ctrl.keyframe_insert(k,frame=1+i*32/(len(keys)-1))
    clips[name]=[]
    for i in range(33):
        sc.frame_set(i+1)
        clips[name].append([*ctrl.location,*ctrl.rotation_euler[:2]])
dr=read('06_02')
clips['bounce']=[[dr[round(225+109*i/32)]['RightHand'][1]] for i in range(32)]
sc.frame_start=1
sc.frame_end=73
sc.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Court.blend'))
out=pathlib.Path('motion.js')
mark=' // Blender bake: CMU 08_01, 09_01, 06_02 + Court controls'
code=out.read_text()
data=json.dumps({n:[[round(v*1000) for v in row] for row in rows] for n,rows in clips.items()},separators=(',',':'))
out.write_text(code.split(mark)[0].split(' function sample(')[0]+mark+'\n const clips='+data+';\n'+code[code.index(' function sample('):])
