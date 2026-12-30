# SPDX-License-Identifier: GPL-3.0-or-later
import sys;sys.path.insert(0,'/home/user/sim')
from mhp import *
base,B=load('base.pack');tm,T=load('targets.pack')
V=B['positions'].reshape(-1,3).astype(float).copy()
def tgt(n,w):
    o,c,s=tm['targets']['macrodetails/'+n];sl=slice(o,o+c)
    if not c: return 0
    idx=T['idx'][sl].astype(int)
    idx=np.cumsum(idx)
    d=np.stack([((T[a+'lo'][sl].astype(np.uint16)|(T[a+'hi'][sl].astype(np.uint16)<<8)).cumsum(dtype=np.uint16).astype(np.int16))*s for a in'xyz'],1)
    np.add.at(V,idx,d*w); return np.abs(d).max(),idx.max()
for sx in('male','female'):
    for ag,wa in(('young',.45),('old',.55)):
        print(tgt(f'universal-{sx}-{ag}-averagemuscle-averageweight',.5*wa))
        for r in('asian','caucasian','african'): tgt(f'{r}-{sx}-{ag}',.5*wa/3)
def fit(f):
    m,a=load(f'proxies/{f}.pack');R=a['refs'].reshape(-1,3).astype(int);W=a['weights'].reshape(-1,3);O=a['offsets'].reshape(-1,3)
    s=np.array([abs(V[int(p),k]-V[int(q),k])/d for k,(p,q,d) in enumerate(m['scale'])])
    return (V[R]*W[...,None]).sum(1)+O*s,R,W,m,a
def faces(a):
    fs=a['faceSizes'].astype(int) if len(a.get('faceSizes',())) else np.full(len(a['faceVerts'])//4,4)
    o=np.concatenate([[0],np.cumsum(fs)]).astype(int)
    fv=a['faceVerts'];return [fv[o[i]:o[i+1]].tolist() for i in range(len(o)-1)]
JT={k:V[v].mean(0) for k,v in base['joints'].items()}
