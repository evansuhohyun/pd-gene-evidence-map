# SPDX-License-Identifier: GPL-3.0-or-later
import bpy,json,math,sys,numpy as np
from mathutils import Matrix
bpy.ops.wm.open_mainfile(filepath='/home/user/sim/body0.blend');S=bpy.context.scene
B=json.load(open('/home/user/sim/body.json'));M=json.load(open('/home/user/sim/mats.json'))
C={'Skin_head':(.62,.45,.36),'Skin_body':(.62,.45,.36),'Shirt':(.75,.33,.08),'Trousers':(.09,.08,.13),'Eyes':(.8,.8,.8)}
src=[o for o in S.objects];n=len(B['bones']);ymin=[]
jobs=[(g,f) for g in sys.argv[1].split(',') for f in map(int,sys.argv[2].split(','))]
for i,(g,f) in enumerate(jobs):
    m=np.array(M[g]['m'][f]).reshape(n,4,4).transpose(0,2,1);mn=9
    for o in src:
        me=o.data.copy();q=bpy.data.objects.new(o.name+str(i),me);S.collection.objects.link(q)
        for v in me.vertices:
            x,y,z=v.co;p=np.array([x,z,-y,1.]);w=[(e.group,e.weight) for e in v.groups];t=sum(a[1] for a in w);r=sum(m[a]@p*b for a,b in w)/t
            mn=min(mn,r[1]);v.co=(r[0]+i*float(sys.argv[3]),-r[2],r[1])
        mt=bpy.data.materials.new('m');mt.use_nodes=True;mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(*C[o.name],1);mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.75;me.materials.append(mt)
    ymin.append(round(mn,3))
for o in src:o.hide_render=True
print('바닥 최저점',ymin)
W=len(jobs)*float(sys.argv[3]);c=bpy.data.cameras.new('c');c.type='ORTHO';c.ortho_scale=W;co=bpy.data.objects.new('c',c);S.collection.objects.link(co);cx=W/2-float(sys.argv[3])/2
az=float(sys.argv[4]);ZZ=float(sys.argv[6]) if len(sys.argv)>6 else .85;HH=float(sys.argv[7]) if len(sys.argv)>7 else 1.9;co.location=(cx+10*math.sin(az),-10*math.cos(az),ZZ);co.rotation_euler=(math.pi/2,0,az);S.camera=co
bpy.ops.mesh.primitive_plane_add(size=40,location=(0,0,0))
l=bpy.data.lights.new('l','SUN');l.energy=3;l.angle=.2;lo=bpy.data.objects.new('l',l);lo.rotation_euler=(.7,.3,.4);S.collection.objects.link(lo)
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.8,.8,.85,1)
S.render.engine='CYCLES';S.cycles.samples=12;S.render.resolution_x=1600;S.render.resolution_y=int(1600*HH/W);S.render.filepath=sys.argv[5];bpy.ops.render.render(write_still=True)
