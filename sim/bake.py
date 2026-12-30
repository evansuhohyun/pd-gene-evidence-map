# SPDX-License-Identifier: GPL-3.0-or-later
# 집단별 평균 걸음을 action으로 구운 .blend와 .glb
import bpy,json,numpy as np
from mathutils import Matrix,Vector
bpy.ops.wm.open_mainfile(filepath='/home/user/sim/body0.blend');S=bpy.context.scene
B=json.load(open('/home/user/sim/body.json'));M=json.load(open('/home/user/sim/mats.json'));H=B['heads'];n=len(B['bones'])
C=Matrix(((1,0,0,0),(0,0,-1,0),(0,1,0,0),(0,0,0,1)));v=lambda k:C@Vector(H[k])
end={'Pelvis':'Spine','Spine':'Chest','Chest':'Neck','Neck':'Head','Head':'HeadTop'}
for s in'LR':end.update({s+a:s+b for a,b in(('UArm','FArm'),('FArm','Hand'),('Hand','HandEnd'),('Thigh','Shank'),('Shank','Foot'),('Foot','Toe'),('Toe','ToeEnd'))})
col={'Skin_head':(.6,.45,.37),'Skin_body':(.6,.45,.37),'Shirt':(.15,.1,.5),'Trousers':(.04,.035,.08),'Eyes':(.45,.35,.3)}
meshes=list(S.objects)
ar=bpy.data.armatures.new('Walker');ao=bpy.data.objects.new('Walker',ar);S.collection.objects.link(ao);bpy.context.view_layer.objects.active=ao
bpy.ops.object.mode_set(mode='EDIT')
for b in B['bones']:
    e=ar.edit_bones.new(b);e.head=v(b);e.tail=v(end[b])
bpy.ops.object.mode_set(mode='POSE')
for o in meshes:
    o.parent=ao;o.modifiers.new('Armature','ARMATURE').object=ao;m=bpy.data.materials.new(o.name);m.use_nodes=True;m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*col[o.name],1);m.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.85;m.use_backface_culling=False;o.data.materials.append(m)
S.render.fps=50;ao.animation_data_create();worst=0;name={'HC':'건강고령_실측평균','ON':'PD_ON_실측평균','OFF':'PD_OFF_실측평균','FOG':'PD_OFF_FOG있음_실측평균','NOFOG':'PD_OFF_FOG없음_실측평균'}
R0={b:ar.bones[b].matrix_local.copy() for b in B['bones']}
for g in M:
    a=bpy.data.actions.new(name[g]);a.use_fake_user=True;ao.animation_data.action=a;T=M[g]['T'];a['stride_length_m']=M[g]['stride'];a['stride_time_s']=T
    for f in range(51):
        X=np.array(M[g]['m'][f]).reshape(n,4,4)
        for i,b in enumerate(B['bones']):
            W=C@Matrix(X[i].T.tolist())@C.inverted()@R0[b];pb=ao.pose.bones[b];pb.rotation_mode='QUATERNION';loc,rot,sc=(R0[b].inverted()@W).decompose()
            if f and rot.dot(pb.rotation_quaternion)<0:rot.negate()
            pb.location=loc;pb.rotation_quaternion=rot;pb.scale=sc
            Z=R0[b]@Matrix.LocRotScale(loc,rot,sc);worst=max(worst,(Z@Vector((0,ar.bones[b].length,0))-W@Vector((0,ar.bones[b].length,0))).length)
            for p in('location','rotation_quaternion','scale'):pb.keyframe_insert(p,frame=1+f*T)
print('굽기 최대 오차(m)',worst);S.frame_start=1;S.frame_end=60
bpy.ops.object.mode_set(mode='OBJECT')
ao.animation_data.action=bpy.data.actions[name['HC']]
bpy.ops.wm.save_as_mainfile(filepath='/home/user/sim/pd_gait_walker.blend',compress=True)
bpy.ops.export_scene.gltf(filepath='/home/user/sim/pd_gait_walker.glb',export_animation_mode='ACTIONS')
