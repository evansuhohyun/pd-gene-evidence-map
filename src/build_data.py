# Master Map 공개 웹 자료용 data.js 생성. 실행: python3 -I build_data.py [입력 폴더] [출력 파일]
import csv,json,re,sys
SRC=sys.argv[1].rstrip('/');OUT=sys.argv[2]
R=lambda f:list(csv.DictReader(open(f'{SRC}/{f}',encoding='utf-8-sig')))
m=R('pd-mechanism-map/master_map_genes.csv');ev=R('pd-mechanism-map/evidence_table.csv')
p=R('pd-fulltext-evidence/paper_level.csv');gj={x['유전자']:x for x in R('pd-fulltext-evidence/gene_evidence_54.csv')}
ds=R('pd-omics-ptm-survey/dataset_inventory.csv')
G={'사람 연관':'H','소규모·상충':'M','찾지 못함':'N','확립·실험 인과':'C','가설':'Y'}
T={'확립, 전형 PD':'P','강한 위험인자':'R','확립, atypical·복합형':'X','다른 질환 유전자':'O','재현 필요':'D'}
L={'원문 전체 확인':'full','원문의 방법·결과·한계 발췌 확인':'part','원문 자동 요약으로 확인':'auto','학회 초록만':'abs'}
key=lambda d:d.split('doi.org/')[-1].lower().strip()
idx={key(x['DOI']):i for i,x in enumerate(p)};assert len(idx)==len(p)==180
dois=lambda t:list(dict.fromkeys(idx[key(d)] for d in re.findall(r'https://doi\.org/(\S+)',t)))
# 기기로 잰 연구가 하나라도 있는가. paper_level.csv의 설계와 Pretegiani 2017 본문의 설계 설명을 읽고 정한 목록이다(자동 판정 아님).
EYE=set('SNCA GBA1 LRRK2 PRKN PINK1 ATP13A2 GCH1 SLC30A10 TAF1 ATXN3 C9orf72 FMR1'.split())
GAIT=set('GBA1 LRRK2 PRKN PINK1 GCH1 TAF1 ATXN3 FMR1'.split())
# 작업용 표현을 처음 보는 사람이 읽을 문장으로 바꾼다.
FIX={('UQCRC1','next'):'사람 보유자의 눈·보행 자료(지금은 마우스뿐)',('TH','next'):'파킨슨병 유전자로 볼 근거의 재검토',('SPR','next'):'파킨슨병 유전자로 볼 근거의 재검토'}
def om(t):
    out=[]
    for s in re.split(r' / (?=[A-Z][^\[\]]*\[)',t) if t else []:
        a=re.match(r'(.+?) \[(.+?)\]: (.*)',s,re.S);assert a,s
        out.append([a[1],a[2],a[3].replace('문서 안에서 불일치','논문 안에서 서로 다름')])
    return out
genes=[]
for x in m:
    s=x['gene'];y=gj[s]
    d=dict(s=s,a=x['alias'],inh=x['inheritance'],t=T[x['tier']],grp=x['mechanism_group'],mech=x['mechanism'],ph=x['phenotype'],
      eye=[G[x['eye_evidence']],x['eye_finding'],dois(x['eye_sources']),int(s in EYE)],
      gait=[G[x['gait_evidence']],x['gait_finding'],dois(x['gait_sources']),int(s in GAIT)],
      src=dois(x['gene_sources']),om=om(x['omics_ptm']),osrc=dois(x['omics_ptm_sources']),
      sum=y['원문을 읽고 내린 판단'].replace('지도가 인용한','함께 인용한'),gap=y['남은 공백'],next=y['다음에 필요한 것'])
    for (g,k),v in FIX.items():
        if g==s:d[k]=v
    for k in('eye','gait'):
        assert (d[k][0]=='N')<=(d[k][3]==0);
        if d[k][0]!='N' and not d[k][2]:print('DOI 없는 근거:',s,k)
    genes.append(d)
papers=[dict(n=x['논문'],doi=x['DOI'].split('doi.org/')[-1],lv=L[x['확인 수준']],g=x['관련 유전자'],s=x['표본'],d=x['설계·변이 정의'],r=x['원문 핵심 결과'],lim=x['보정·한계'],c='' if x['철회·정정']=='철회·정정 없음' else x['철회·정정']) for x in p]
links={}
for x in ev:
    if x['id'].isdigit():
        k=links.setdefault(int(x['id']),dict(id=int(x['id']),t=x['link'].replace('\u2011','-'),g=G[x['grade']],e=x['evidence_type'],f=x['finding'].replace('\u2011','-'),src=[]))
        k['src'].append(idx[key(x['doi'])])
data=[dict(n=x['name'],l=x['layer'],size=x['n'],eye=x['eye'],gait=x['gait'],same=x['same_person'],acc=x['access'],u=x['link']) for x in ds if re.match('있음|그림만|손목',x['eye']) or re.match('있음|손목',x['gait'])]
J=lambda a:'[\n'+',\n'.join(json.dumps(r,ensure_ascii=False) for r in a)+'\n]'
open(OUT,'w',encoding='utf-8').write('// build_data.py가 만든 파일. 직접 고치지 말고 다시 만든다.\nconst GENES='+J(genes)+';\nconst PAPERS='+J(papers)+';\nconst LINKS='+J(list(links.values()))+';\nconst DATASETS='+J(data)+';\n')
print(len(genes),len(papers),len(links),len(data))
