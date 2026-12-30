// 3D와 지도가 함께 쓰는 것: 색 읽기, 화면 모드 바뀜, 끌어서 돌리기, 필요할 때 불러오기
const probe=document.createElement('i');probe.style.display='none';document.body.append(probe);
window.cssColor=v=>{probe.style.color=`var(${v})`;const c=document.createElement('canvas');c.width=c.height=1;const x=c.getContext('2d');x.fillStyle=getComputedStyle(probe).color;x.fillRect(0,0,1,1);const[r,g,b]=x.getImageData(0,0,1,1).data;return new THREE.Color().setRGB(r/255,g/255,b/255,THREE.SRGBColorSpace)};
window.onTheme=f=>{new MutationObserver(f).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});on(matchMedia('(prefers-color-scheme: dark)'),'change',f)};
window.dragTurn=(c,f)=>{let p=null;on(c,'pointerdown',e=>{p=e;c.setPointerCapture(e.pointerId)});on(c,'pointermove',e=>{if(p&&p.pointerId==e.pointerId){f(e.clientX-p.clientX,e.clientY-p.clientY);p=e}});for(const t of['pointerup','pointercancel'])on(c,t,()=>{p=null});on(c,'keydown',e=>{const k={ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,14],ArrowDown:[0,-14]}[e.key];if(k){e.preventDefault();f(...k)}})};
const hasModel=window.hasModel=s=>['LRRK2','GBA1','PRKN','PINK1'].includes(s);
const got={},js=u=>got[u]||(got[u]=new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>{delete got[u];s.remove();no(Error(u))};document.head.append(s)}));
const three=()=>js('three.min.js').catch(()=>{});
const sync=()=>{$('cg').value=cur;if(window.CIRCUIT)CIRCUIT.pick(cur,by[cur])};
const loadC=()=>three().then(()=>js('circuit.js')).then(()=>js('brain.js')).then(sync).catch(()=>{$('rsay').innerHTML='<p>회로 그림을 불러오지 못했다. 페이지를 새로 고쳐 보세요.</p>'});
const loadW=()=>three().then(()=>js('walk.js')).catch(()=>{$('wsay').textContent='걸음 모형을 불러오지 못했다. 페이지를 새로 고쳐 보세요.'});
for(const[i,f]of[['circuit',loadC],['walk',loadW]])new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();f()}},{rootMargin:'900px'}).observe($(i));
window.pickGene=s=>{cur=s;history.replaceState(null,'','#gene-'+s);gene()};
$('cg').innerHTML=Object.entries(TI).map(([k,t])=>`<optgroup label="${t[0]}">${GENES.filter(g=>g.t==k).map(g=>`<option>${g.s}</option>`).join('')}</optgroup>`).join('');
on($('cg'),'change',e=>pickGene(e.target.value));on($('cre'),'click',sync);on($('call'),'click',()=>window.CIRCUIT&&CIRCUIT.all());
on($('stage'),'click',e=>{const b=e.target.closest('[data-b]');if(b&&window.CIRCUIT)CIRCUIT.view(b.dataset.b)});
on(document,'click',e=>{const b=e.target.closest('[data-go]');if(!b)return;const k=b.dataset.go;if(k=='gene'){$('genes').scrollIntoView();return}if(k=='walk')loadW().then(()=>window.WALK&&WALK.gene(cur));else loadC().then(sync);$(k).scrollIntoView()});
