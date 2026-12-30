# SPDX-License-Identifier: GPL-3.0-or-later
import pickle,json,numpy as np
from scipy import stats
S={}
for i in range(4): S.update(pickle.load(open(f'hc/s{i}.pkl','rb')))
A=json.load(open('hc/ages.json'))
S={k:v for k,v in S.items() if len(v)>=3}
print(len(S),sorted(len(v) for v in S.values()))
J=['Pel','RHip','RKnee','RAnkle','RHeel','RToe','LHip','LKnee','LAnkle','LHeel','LToe','C7','CLAV','T10','STRN','RSho','RElb','RWri','LSho','LElb','LWri']
mp={'RHip':'RHipC','LHip':'LHipC','RKnee':'RKneeC','LKnee':'LKneeC','RAnkle':'RAnkC','LAnkle':'LAnkC'}
ph=np.linspace(0,1,51)
def tread(s):
    d=s['stride'];o={};pel=s['K']['Pel'];x0=(pel[0]-d*ph)[:-1].mean();z0=pel[2][:-1].mean()
    for j in J:
        a=np.array(s['K'][mp.get(j,j)]).copy();a[0]=a[0]-d*ph-x0;a[2]-=z0
        o[j]=(a-(a[:,-1]-a[:,0])[:,None]*(ph-.5))[:,:-1]
    return o
def mirror(o,lhs):
    sh=int(round(lhs*50));m={}
    for j in o:
        k={'R':'L','L':'R'}[j[0]]+j[1:] if j[0] in 'RL' else j
        b=np.roll(o[k],-sh,axis=1).copy();b[2]*=-1;m[j]=b
    return m
P=[];E=[];rows=[]
for k,v in S.items():
    o={j:np.mean([tread(s)[j] for s in v],0) for j in J};mean=lambda q:float(np.mean([s[q] for s in v]))
    lto,lhs,rto=map(mean,('lto','lhs','rto'));e=[lto,lhs,rto]
    if mean('armL')<mean('armR'): o=mirror(o,lhs);e=[rto-lhs,1-lhs,lto+1-lhs]
    P.append(o);E.append(e);T=np.array([s['T'] for s in v]);d=np.array([s['stride'] for s in v])
    r={q:mean(q) for q in('speed','stride','cad','ds','swing','width','T')}
    r.update(cv=T.std(ddof=1)/T.mean()*100,slcv=d.std(ddof=1)/d.mean()*100,hip=(mean('hipR')+mean('hipL'))/2,knee=(mean('kneeR')+mean('kneeL'))/2,arm=(mean('armR')+mean('armL'))/2,armasym=abs(mean('armR')-mean('armL'))/max(mean('armR'),mean('armL'))*100,age=A[k-1]['Age'],h=A[k-1]['Height']/1000)
    rows.append(r)
def ci(x):
    x=np.array(x);h=stats.t.ppf(.975,len(x)-1)*x.std(ddof=1)/len(x)**.5;return [round(float(q),4) for q in(x.mean(),x.mean()-h,x.mean()+h)]
M={j:np.mean([o[j] for o in P],0) for j in J}
m={c:ci([r[c] for r in rows]) for c in['speed','stride','cad','ds','swing','width','cv','slcv','hip','knee','arm','armasym']}
f=lambda c:float(np.mean([r[c] for r in rows]))
out=dict(n=len(rows),T=round(f('T'),4),ev=[round(float(x),3) for x in np.mean(E,0)],m=m,J=J,P=[int(round(v*1000)) for j in J for v in M[j].T.ravel()],h=round(f('h'),3),age=round(f('age'),1),strides=sum(map(len,S.values())))
json.dump(out,open('hc.json','w'),separators=(',',':'));print({a:b for a,b in out.items() if a not in('P','J')})
print({j:M[j].mean(1).round(3).tolist() for j in J}); print('age',min(r['age'] for r in rows),max(r['age'] for r in rows),'height range',min(r['h'] for r in rows),max(r['h'] for r in rows))
