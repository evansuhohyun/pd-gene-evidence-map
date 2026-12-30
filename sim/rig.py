# SPDX-License-Identifier: GPL-3.0-or-later
# MakeHuman(CC0) 인체에 T셔츠·바지를 입히고 20개 뼈대로 묶는다 → body.blend, body.bin(웹용)
import sys;sys.path.insert(0,'/home/user/sim')
from body import *
import bpy,json,base64
OUT=['Pelvis','Spine','Chest','Neck','Head']+[a+b for a in'LR'for b in('UArm','FArm','Hand','Thigh','Shank','Foot','Toe')]
def simp(n):
    b,_,s=n.partition('.')
    par={x['name']:x['parent'] for x in base['bones']}
    if b in('root','pelvis','spine05'):return'Pelvis'
    if b in('spine04','spine03'):return'Spine'
    if b in('spine02','spine01','clavicle','shoulder01','breast'):return'Chest'
    if b.startswith('neck'):return'Neck'
    for k,v in(('upperarm','UArm'),('lowerarm','FArm'),('wrist','Hand'),('metacarpal','Hand'),('finger','Hand'),('upperleg','Thigh'),('lowerleg','Shank'),('foot','Foot'),('toe','Toe')):
        if b.startswith(k):return s+v
    return'Head'
bn=[OUT.index(simp(x['name'])) for x in base['bones']]
BEND=.3;NV=len(V);WB=np.zeros((NV,len(OUT)))
o=B['wOff'].astype(int)
for i in range(NV):
    for q in range(o[i],o[i+1]):WB[i,bn[B['wBone'][q]]]+=B['wVal'][q]
WB/=np.maximum(WB.sum(1,keepdims=True),1e-9)
JT={k:v.copy() for k,v in JT.items()}
bix={x['name']:i for i,x in enumerate(base['bones'])}
def rotv(p,c,ax,an):
    ax=ax/np.linalg.norm(ax);q=p-c;return c+q*np.cos(an)+np.cross(ax,q)*np.sin(an)+np.outer(q@ax,ax)*(1-np.cos(an))
own=[[(B['wBone'][q],B['wVal'][q]) for q in range(o[i],o[i+1])] for i in range(NV)]
for s_ in'LR':
    pal=np.cross(JT[f'finger2-1.{s_}____head']-JT[f'wrist.{s_}____head'],JT[f'finger5-1.{s_}____head']-JT[f'wrist.{s_}____head'])*(1 if s_=='L' else -1)
    for fi in(1,2,3,4,5):
        for j in(1,2,3):
            c=JT[f'finger{fi}-{j}.{s_}____head'].copy();dr=JT[f'finger{fi}-{j}.{s_}____tail']-c;ax=np.cross(dr,-pal)
            kids={bix[f'finger{fi}-{t}.{s_}'] for t in range(j,4)}
            w_=np.array([sum(v for b_,v in own[i] if b_ in kids) for i in range(NV)]);ix=np.where(w_>0)[0]
            an=BEND*(.45 if fi==1 else 1);V[ix]+=(rotv(V[ix],c,ax,an)-V[ix])*w_[ix][:,None]
            for t in range(j,4):
                for e_ in('head','tail'):
                    k=f'finger{fi}-{t}.{s_}____{e_}'
                    if not(t==j and e_=='head'):JT[k]=rotv(JT[k][None],c,ax,an)[0]
# 페이지 좌표: x 앞, y 위, z 오른쪽 (m)
pg=lambda a:np.stack([a[...,2],a[...,1],-a[...,0]],-1)/10
vo,R,W,m,a=fit('outfit_male_casualsuit04')
ve,Re,We,_,ae=fit('eyes_low-poly')
d=np.zeros(NV,bool);d[a['deleteVerts'].astype(int)]=1
NK=OUT.index('Neck');CH=OUT.index('Chest')
Fb=[q for q in faces(B) if max(q)<13380 and (not d[q].all() or (WB[q,NK]+WB[q,OUT.index('Head')]).mean()>.02)]
wo=(WB[R]*W[...,None]).sum(1);wo/=wo.sum(1,keepdims=True)
floor=V[:13380,1].min()
def P(v): p=pg(v);p[:,1]-=floor/10;return p
bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene
def mk(n,v,f,w,ratio):
    used=sorted({i for q in f for i in q});ix={u:i for i,u in enumerate(used)}
    p=P(v)[used];me=bpy.data.meshes.new(n);me.from_pydata([(x,-z,y) for x,y,z in p],[],[[ix[i] for i in q] for q in f])
    o=bpy.data.objects.new(n,me);S.collection.objects.link(o)
    for b,k in enumerate(OUT):
        g=o.vertex_groups.new(name=k)
        for i,u in enumerate(used):
            if w[u,b]>.004:g.add([i],float(w[u,b]),'REPLACE')
    bpy.context.view_layer.objects.active=o;o.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT')
    if ratio<1:
        q=o.modifiers.new('d','DECIMATE');q.ratio=ratio;bpy.ops.object.modifier_apply(modifier='d')
    for p_ in me.polygons:p_.use_smooth=True
    o.select_set(False);return o
FO=faces(a);yo=P(vo)
# 셔츠와 바지 나누기: 연결 덩어리
par=list(range(len(vo)))
def fd(x):
    while par[x]!=x:par[x]=par[par[x]];x=par[x]
    return x
for q in FO:
    for i in q[1:]:par[fd(i)]=fd(q[0])
cc={}
for i in range(len(vo)):cc.setdefault(fd(i),[]).append(i)
print('덩어리',[(len(c),yo[c,1].min().round(2),yo[c,1].max().round(2)) for c in cc.values()])
top=[q for q in FO if yo[cc[fd(q[0])],1].max()>1.1];bot=[q for q in FO if yo[cc[fd(q[0])],1].max()<=1.1]
headf=[q for q in Fb if WB[q,OUT.index('Head')].mean()>.5];rest=[q for q in Fb if WB[q,OUT.index('Head')].mean()<=.5]
objs=[mk('Skin_head',V,headf,WB,.45),mk('Skin_body',V,rest,WB,.55),mk('Shirt',vo,top,wo,1),mk('Trousers',vo,bot,wo,1)]
we=(WB[Re]*We[...,None]).sum(1);we[:]=0;we[:,OUT.index('Head')]=1
objs.append(mk('Eyes',ve,faces(ae),we,1))
J={k:P(v[None])[0] for k,v in JT.items()}
g=lambda n:J[n].tolist()
mid=lambda a,b:((J[a]+J[b])/2).tolist()
heads={'Pelvis':mid('upperleg01.L____head','upperleg01.R____head'),'Spine':g('spine04____head'),'Chest':g('spine02____head'),'Neck':g('neck01____head'),'Head':g('head____head')}
for s in'LR':
    for k,n in(('UArm','upperarm01'),('FArm','lowerarm01'),('Hand','wrist'),('Thigh','upperleg01'),('Shank','lowerleg01'),('Foot','foot'),('Toe','toe1-1')):heads[s+k]=g(f'{n}.{s}____head')
    heads[s+'Toe']=(np.mean([J[f'toe{i}-1.{s}____head'] for i in(1,3,5)],0)).tolist()
heads['HeadTop']=[heads['Head'][0],float(P(V[:13380])[:,1].max()),0]
for s in'LR':
    heads[s+'HandEnd']=J[f'finger3-3.{s}____tail'].tolist();heads[s+'ToeEnd']=J[f'toe2-3.{s}____tail'].tolist()
print({k:np.round(v,3).tolist() for k,v in heads.items()})
json.dump(heads,open('heads.json','w'))
# 웹용 압축: 위치 int16, 뼈 4개 uint8, 무게 4개 uint8
pos=[];bi=[];bw=[];idx=[];grp=[];base_=0
for o in objs:
    me=o.data;me.calc_loop_triangles();s=len(idx)*3
    for v in me.vertices:
        x,y,z=v.co;pos.append((x,z,-y))
        w=sorted(((q.weight,q.group) for q in v.groups),reverse=True)[:4];t=sum(q[0] for q in w);w+= [(0,0)]*(4-len(w))
        u=[int(round(q[0]/t*255)) for q in w];u[0]+=255-sum(u);bi.append([q[1] for q in w]);bw.append(u)
    for t in me.loop_triangles:idx.append([i+base_ for i in t.vertices])
    base_+=len(me.vertices);grp.append([o.name,s,len(idx)*3-s])
pos=np.array(pos);lo=pos.min(0);sc=(pos.max(0)-lo).max()/65535
b64=lambda a:base64.b64encode(a.tobytes()).decode()
json.dump(dict(bones=OUT,heads={k:[round(x,4) for x in v] for k,v in heads.items()},o=lo.tolist(),s=sc,p=b64(np.round((pos-lo)/sc).astype('<u2')),b=b64(np.array(bi,'u1')),w=b64(np.array(bw,'u1')),i=b64(np.array(idx,'<u2')),g=grp),open('body.json','w'),separators=(',',':'))
print(len(pos),len(idx),grp)
import os;print(os.path.getsize('body.json'))
bpy.ops.wm.save_as_mainfile(filepath='/home/user/sim/body0.blend',compress=True)
