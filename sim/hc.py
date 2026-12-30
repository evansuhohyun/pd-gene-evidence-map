# SPDX-License-Identifier: GPL-3.0-or-later
import sys,re,json,zipfile,tempfile,os,pickle,collections,warnings
import numpy as np, ezc3d
warnings.filterwarnings('ignore')
k,n=int(sys.argv[1]),int(sys.argv[2]); N=51
ages=json.load(open('hc/ages.json')); z=zipfile.ZipFile('hc/hc.zip')
sub=lambda s:int(re.search(r'/SUBJ(\d+)/',s).group(1))
names=[s for s in z.namelist() if re.search(r'SUBJ\d+ \((\d+)\)\.c3d$',s) and not s.endswith('(0).c3d') and 55<=ages[sub(s)-1]['Age']<=75]
subs=sorted({sub(s) for s in names}); mine=set(subs[k::n]); S={}; why=collections.Counter()
def fill(a):
    a=a.copy(); t=np.arange(a.shape[1])
    for i in range(3):
        g=np.isfinite(a[i]); 
        if g.sum()>5: a[i]=np.interp(t,t[g],a[i][g],left=np.nan,right=np.nan)
    return a
ang=lambda v:np.degrees(np.arctan2(v[0],-v[1]))
for s in names:
    if sub(s) not in mine: continue
    p=tempfile.mktemp('.c3d'); open(p,'wb').write(z.read(s))
    try: c=ezc3d.c3d(p)
    except Exception as e: why['read']+=1; continue
    finally: os.remove(p)
    X=c['data']['points'][:3].astype(float)/1000; X[:,np.abs(X).sum(0)==0]=np.nan
    L=c['parameters']['POINT']['LABELS']['value']; fr=c['parameters']['POINT']['RATE']['value'][0]
    f0=c['header']['points']['first_frame']
    M={l.split(':')[-1]:X[:,i] for i,l in enumerate(L)}
    def g(q): # z up -> y up ; x fwd, y=up, z=right (= -Y when walking +x)
        a=fill(M[q]); return np.array([a[0],a[2],-a[1]])
    try:
        J={}
        for d in 'RL':
            J[d+'Knee']=g(d+'KNE');J[d+'Ankle']=g(d+'ANK');J[d+'Heel']=g(d+'HEE');J[d+'Toe']=g(d+'TOE')
            J[d+'ASI']=g(d+'ASI')
            J[d+'Sho']=g(d+'SHO');J[d+'Elb']=g(d+'ELB')
            J[d+'Wri']=(g(d+'WRA')+g(d+'WRB'))/2
            J[d+'KneeC']=g(d+'FEO') if d+'FEO' in M else None   # knee joint centre
            J[d+'HipC']=g(d+'FEP') if d+'FEP' in M else None    # hip joint centre
            J[d+'AnkC']=g(d+'TIO') if d+'TIO' in M else None
        for q in('C7','CLAV','T10','STRN'):J[q]=g(q)
        J['Sac']=g('SACR') if 'SACR' in M else (g('LPSI')+g('RPSI'))/2
        J={a:b for a,b in J.items() if b is not None}
        if 'RHipC' not in J: why['nohip']+=1; continue
    except KeyError as e: why[str(e)]+=1; continue
    J['Pel']=(J['RASI']+J['LASI'])/4+J['Sac']/2
    P=J['Pel']; ok=np.where(np.isfinite(P[0]))[0]
    if len(ok)<30: why['short']+=1; continue
    if P[0][ok[-1]]<P[0][ok[0]]:
        for q in J: J[q]=J[q]*np.array([[-1],[1],[-1]])
        P=J['Pel']
    E=c['parameters'].get('EVENT',{}); ev=collections.defaultdict(list)
    if 'TIMES' not in E: why['noev']+=1; continue
    T=np.array(E['TIMES']['value'])[1]
    for l,x,t in zip(E['LABELS']['value'],E['CONTEXTS']['value'],T):
        ev[x[:1]+('HS' if 'Strike' in l else 'TO' if 'Off' in l else '?')].append(t-f0/fr)
    R=sorted(ev['RHS'])
    for a,b in zip(R[:-1],R[1:]):
        def w(q):
            v=[t for t in ev[q] if a<t<b]; return v[0] if len(v)==1 else None
        lto,lhs,rto=w('LTO'),w('LHS'),w('RTO')
        if None in(lto,lhs,rto) or not a<lto<lhs<rto<b: why['order']+=1; continue
        T=b-a
        if not .5<T<3: why['T']+=1; continue
        i0,i1=a*fr,b*fr
        if i0<0 or i1>P.shape[1]-1: why['edge']+=1; continue
        q=np.linspace(i0,i1,N);x=np.arange(P.shape[1])
        K={j:np.array([np.interp(q,x,v[d]) for d in range(3)]) for j,v in J.items()}
        if not all(np.isfinite(K[j]).all() for j in K): why['gap']+=1; continue
        rh=K['RHeel']; il=lhs*fr; lh=[np.interp(il,x,J['LHeel'][d]) for d in range(3)]
        r=dict(file=s.split('/')[-1],T=T,stride=rh[0,-1]-rh[0,0],speed=(K['Pel'][0,-1]-K['Pel'][0,0])/T,cad=120/T,
          ds=((lto-a)+(rto-lhs))/T*100,swing=((b-rto)+(lhs-lto))/T*50,width=abs((rh[2,0]+rh[2,-1])/2-lh[2]),
          lto=(lto-a)/T,lhs=(lhs-a)/T,rto=(rto-a)/T)
        for d in 'RL':
            th=ang(K[d+'KneeC']-K[d+'HipC']);sh=ang(K[d+'AnkC']-K[d+'KneeC'])
            r['hip'+d]=np.ptp(th);r['knee'+d]=np.ptp(th-sh);r['arm'+d]=np.ptp(ang(K[d+'Wri']-K[d+'Sho']))
        r['K']=K;S.setdefault(sub(s),[]).append(r)
pickle.dump(S,open(f'hc/s{k}.pkl','wb'));print(k,len(S),sum(map(len,S.values())),dict(why),len(subs),flush=True);os._exit(0)
