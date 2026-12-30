// 시각화 자료 묶음: node build_vis.js <pd-mechanism-map/source/src 경로>
const fs=require('fs'),p=require('path'),src=p.resolve(process.argv[2]||'/mnt/project-files/pd-mechanism-map/source/src'),out=p.join(__dirname,'../site');
const m=require(p.join(src,'master.js')),D=require(p.join(src,'data.js'));const {G,GRP,NODES,PATHWAYS,LAB,E,MARK}=m.pub,R=m.REFS;
const FAR={ATP13A2:['bst'],DCTN1:['bst'],SYNJ1:['bst']};
const START={};G.forEach(g=>{START[g.s]=[...new Set([...(['ATP13A2','PRKN'].includes(g.s)?['snc']:GRP[g.grp][1]),...(FAR[g.s]||[])])]});
const ref=l=>l.map(r=>[R[r][0],R[r][1]]),card=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,k in MARK&&o===MARK?[v[1],v[2],v[3],ref(v[4])]:v]));
const nodes={};for(const k in NODES){const n=NODES[k];nodes[k]=[n[0],n[1],n[3],ref(n[2])]}
const paths={};for(const k in PATHWAYS){const q=PATHWAYS[k];paths[k]=[q[0],q[1],q[2],ref(q[3])]}
const J=JSON.stringify,w=(f,s)=>{fs.writeFileSync(p.join(out,f),s);console.log(f,s.length)};
w('circuit.js',`// build_vis.js가 만든 파일\nconst MAP=${J({svg:m.svg.replace(/<\//g,'<\\/').replace(/<\\\//g,'</'),E,GRP,START,GG:Object.fromEntries(G.map(g=>[g.s,g.grp])),LAB,NODES:nodes,PATHS:paths,MARK:card(MARK),MPATH:m.MPATH})};\nconst MESH=${fs.readFileSync(p.join(__dirname,'mesh.json'),'utf8')};\n`);
w('walk.js',`// build_vis.js가 만든 파일\nconst GAIT=${fs.readFileSync(p.join(__dirname,'gait.json'),'utf8')};\nconst BODY=${fs.readFileSync(p.join(__dirname,'body.json'),'utf8')};\n${fs.readFileSync(p.join(__dirname,'pose.js'),'utf8').replace(/if \(typeof module.*\n?/,'')}${fs.readFileSync(p.join(__dirname,'gaitlib.js'),'utf8').replace(/if \(typeof module.*\n?/,'')}${fs.readFileSync(p.join(__dirname,'walkui.js'),'utf8')}`);
w('brain.js',fs.readFileSync(p.join(__dirname,'brain.js'),'utf8'));
