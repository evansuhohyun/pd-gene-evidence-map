// 뇌 회로 3D와 Master Map. window.CIRCUIT.pick(유전자)로 고른다.
{
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const GRN = { C: "확립·실험 인과", A: "사람 연관", M: "소규모·상충", H: "가설", N: "찾지 못함" }, STEP = .42, still = matchMedia("(prefers-reduced-motion: reduce)");
// 시작점에서 몇 번째에 닿는지(BFS)
const spread = s => { const d = {}, par = {}, q = [...s]; s.forEach(k => { d[k] = 0; }); while (q.length) { const f = q.shift(); MAP.E.forEach(([a, b]) => { if (a === f && !(b in d)) { d[b] = d[f] + 1; par[b] = a; q.push(b); } }); } return { d, par }; };
const chain = (r, ends) => { const e = ends.filter(k => k in r.d).sort((a, b) => r.d[a] - r.d[b])[0]; if (!e) return null; const c = [e]; while (r.par[c[0]]) c.unshift(r.par[c[0]]); return c; };

// ---------- Master Map ----------
$("msvg").innerHTML = MAP.svg; const m = $("msvg").querySelector("svg"), q1 = s => m.querySelector(s);
const wipe = () => { m.classList.remove("pick"); m.querySelectorAll(".on,.hit,.far,.nodata").forEach(e => { e.classList.remove("on", "hit", "far", "nodata"); e.style.transitionDelay = ""; }); };
const hit = (el, k) => { if (!el) return; el.style.transitionDelay = still.matches ? "" : k * STEP + "s"; el.classList.add("hit"); };
const lit = (r, g, s) => {
  wipe(); m.classList.add("pick");
  for (const k in r.d) hit(q1(`[data-n="${k}"]`), r.d[k]);
  MAP.E.forEach(([f, t], i) => { if (f in r.d) hit(q1(`[data-e="${i}"]`), r.d[f] + .5); else if (f === "G:" + MAP.GG[s] && MAP.START[s].includes(t)) hit(q1(`[data-e="${i}"]`), 0); });
  m.querySelectorAll(".pw").forEach(p => p.classList.add("hit")); q1(`[data-grp="${MAP.GG[s]}"]`).classList.add("hit");
  m.querySelectorAll(".mg .gene").forEach(x => x.classList.toggle("far", x.dataset.g !== s)); q1(`.mg [data-g="${s}"]`).classList.add("on");
  for (const [k, ids] of [["gait", ["speed", "arm", "vary", "fog"]], ["eye", ["anti", "sac", "purs", "vgp"]]]) if (g[k][0] === "N") ids.forEach(i => q1(`[data-n="${i}"]`).classList.add("nodata"));
};
const note = c => { $("mnote").innerHTML = `<h3>${esc(c[0])}</h3><p class="small">${GRN[c[2]]}</p><p>${esc(c[1])}</p>${c[3].length ? `<p class="small">${c[3].map(r => `<a href="https://doi.org/${encodeURI(r[1])}" target="_blank" rel="noopener">${esc(r[0])}</a>`).join(", ")}</p>` : ""}`; };
const press = el => {
  if (el.dataset.g) return window.pickGene(el.dataset.g);
  wipe(); el.classList.add("on"); m.classList.add("pick");
  const E = i => q1(`[data-e="${i}"]`).classList.add("hit"), N = k => (k[1] === ":" ? q1(`[data-grp="${k.slice(2)}"]`) : q1(`[data-n="${k}"]`))?.classList.add("hit");
  if (el.dataset.m) { const k = "G:" + el.dataset.m; N(k); MAP.E.forEach(([f, t], i) => { if (f === k) { E(i); N(t); } }); return note(MAP.MARK[el.dataset.m]); }
  if (el.dataset.p) { MAP.MPATH[el.dataset.p].forEach(i => { E(i); MAP.E[i].forEach(N); }); return note(MAP.PATHS[el.dataset.p]); }
  const k = el.dataset.n; MAP.E.forEach(([f, t], i) => { if (f === k || t === k) { E(i); N(f); N(t); } }); note(MAP.NODES[k]);
};
m.querySelectorAll('[role="button"]').forEach(el => { el.addEventListener("click", () => press(el)); el.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(el); } }); });

// ---------- 3D ----------
let brain = { show() {}, view() {} };
const start = () => {
  const stage = $("stage"), canvas = document.createElement("canvas"), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "투명한 뇌 안의 SN, striatum, STN, GPi, SC, PPN과 연결 경로. 화살표 키로 돌린다.");
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 10, 2000); scene.add(new THREE.HemisphereLight(0xffffff, 0x8f8aa5, 1.9)); const sun = new THREE.DirectionalLight(0xffffff, 1.7); scene.add(sun);
  const css = window.cssColor, bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const geometry = n => { const M = MESH[n], q = new Uint16Array(bytes(M.p).buffer), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] * M.s + M.o[i % 3]; const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(M.i).buffer), 1)); g.computeVertexNormals(); return g; };
  const shells = {}; const shell = (n, base, rim, node) => { const u = { c: { value: new THREE.Color() }, base: { value: base }, rim: { value: rim } }; const o = new THREE.Mesh(geometry(n), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: "varying float f;void main(){vec4 p=modelViewMatrix*vec4(position,1.);f=1.-abs(dot(normalize(normalMatrix*normal),normalize(-p.xyz)));gl_Position=projectionMatrix*p;}", fragmentShader: "uniform vec3 c;uniform float base,rim;varying float f;void main(){gl_FragColor=vec4(c,base+rim*f*f);\n#include <colorspace_fragment>\n}" })); o.renderOrder = 5; scene.add(o); shells[n] = { u, node, base, rim }; };
  shell("cortexL", .015, .22, "ctx"); shell("cortexR", .015, .22, "ctx"); shell("brainstem", .06, .34, "bst"); shell("thalamusL", .03, .22, "tha"); shell("thalamusR", .03, .22, "tha");
  // 핵: [이름, 색, Master Map 노드]
  const NUC = { sn: ["SN", "da", ["snc", "snr"]], caudate: ["caudate", "eye", ["cau"]], putamen: ["putamen", "gait", ["put"]], gpe: ["", "n", ["gpe"]], stn: ["STN", "n", ["stn"]], gpi: ["GPi", "n", ["gpi"]], sc: ["SC", "eye", ["sc"]], ppn: ["PPN", "gait", ["mlr"]], nbm: ["basal forebrain", "gait", ["lc"]] };
  const VAR = { da: "--plum", eye: "--eye", gait: "--gait", n: "--ink2", white: "--line" }, parts = [], V = (x, y, z) => new THREE.Vector3(x, y, z), at = k => V(...MESH[k + "L"].c);
  const solid = (g, key, grp, nodes, side) => { const mt = new THREE.MeshStandardMaterial({ roughness: .75, transparent: true }), o = new THREE.Mesh(g, mt); scene.add(o); parts.push({ o, m: mt, key, grp, nodes, side, a: 1 }); return o; };
  for (const [k, [, grp, nodes]] of Object.entries(NUC)) for (const s of "LR") solid(geometry(k + s), k, grp, nodes, s);
  const ball = (p, r, key, grp, nodes) => solid(new THREE.SphereGeometry(r, 24, 18), key, grp, nodes, "L").position.copy(p);
  const P = { fef: V(-29, 53, 5), lc: V(-5, -28, 37), eye: V(-32, -34, -66), spine: V(-3, -92, 50) };
  ball(P.fef, 5, "fef", "eye", ["fef"]); ball(P.lc, 2.2, "lc", "gait", ["lc"]); for (const x of [-32, 32]) { ball(V(x, -34, -66), 12, "eye", "white", ["sbg"]); ball(V(x, -34, -72.5), 6.3, "eye", "eye", ["sbg"]); }
  const snc = at("sn").add(V(-1, 3, 2)), snr = at("sn").add(V(0, -2, -2));
  // [시작 노드, 끝 노드, 점, 색, PD에서의 굵기, 억제, 점선(등급)]
  const T = [["da", "put", [snc, V(-17, 6, 14), V(-24, 8, 8), at("putamen").add(V(0, 0, 6))], "da", .7, 0, "C"], ["da", "cau", [snc, V(-13, 6, 12), V(-17, 16, 2), at("caudate")], "da", .9, 0, "C"],
    ["put", "gpi", [at("putamen"), at("gpe"), V(-17, -10, 9), at("stn"), V(-13, -11, 8), at("gpi")], "gait", 1.6, 0, "C"], ["cau", "snr", [at("caudate"), V(-9, 4, 2), V(-7, -6, 10), snr], "eye", 1.4, 0, "C"],
    ["snr", "sc", [snr, V(-11, -16, 25), V(-9, -8, 32), at("sc")], "eye", 1.7, 1, "C"], ["sc", "sbg", [at("sc"), V(-6, -22, 30), V(-14, -36, 8), V(-26, -36, -30), P.eye.clone().add(V(1, 0, 12))], "eye", .8, 0, "C"],
    ["fef", "sc", [P.fef, V(-26, 36, 22), V(-14, 14, 38), at("sc").add(V(0, 3, 1))], "eye", .8, 0, "C"], ["gpi", "mlr", [at("gpi"), V(-16, -14, 14), V(-12, -20, 24), at("ppn")], "gait", 1.7, 1, "C"],
    ["mlr", "cpg", [at("ppn"), V(-7, -38, 36), V(-4, -62, 38), P.spine], "gait", .8, 0, "C"], ["lc", "mlr", [P.lc, V(-8, -40, 41), V(-7, -60, 42), P.spine.clone().add(V(-3, 4, 2))], "gait", .6, 0, "A"], ["lc", "mlr", [at("nbm"), V(-24, -4, -22), V(-38, 18, -26), V(-40, 34, -14)], "gait", .8, 0, "A"]];
  const VS = "uniform float r;varying vec2 u;varying vec3 n;void main(){u=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position+normal*r,1.);}";
  const FS = "uniform vec3 c,hi;uniform float t,len,on,off,a,g;varying vec2 u;varying vec3 n;void main(){float s=u.x*len;if(off>0.&&mod(s,on+off)>on)discard;if(u.x>g)discard;float l=.62+.38*max(0.,n.z);float w=fract(s/16.-t);float p=smoothstep(.0,.12,w)*smoothstep(.34,.12,w);gl_FragColor=vec4(mix(c*l,hi,p*.9),a);\n#include <colorspace_fragment>\n}";
  const tubes = T.map(([f, t, pts, grp, r, inh, gr]) => {
    const curve = new THREE.CatmullRomCurve3(pts, false, "centripetal"), len = curve.getLength(), mat = new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, transparent: true, uniforms: { r: { value: r * 1.15 }, t: { value: 0 }, len: { value: len }, on: { value: gr === "A" ? 5 : 1 }, off: { value: gr === "A" ? 2 : 0 }, a: { value: 1 }, g: { value: 1 }, c: { value: new THREE.Color() }, hi: { value: new THREE.Color() } } });
    const o = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.ceil(len * 1.6), .02, 10), mat); o.renderOrder = 3; scene.add(o);
    const tipM = new THREE.MeshStandardMaterial({ roughness: .8, transparent: true }), tip = new THREE.Mesh(inh ? new THREE.CylinderGeometry(3.1, 3.1, 1, 24) : new THREE.ConeGeometry(2.3, 5, 20), tipM);
    tip.position.copy(curve.getPointAt(Math.max(.8, 1 - 5 / len))); tip.quaternion.setFromUnitVectors(V(0, 1, 0), curve.getTangentAt(.97)); tip.scale.setScalar(.6 + r * .42); scene.add(tip); return { f, t, grp, r, mat, tip, tipM };
  });
  const NS = "http://www.w3.org/2000/svg", tags = [...Object.entries(NUC).filter(([, v]) => v[0]).map(([k, v]) => [v[0], v[1], v[2], at(k)]), ["FEF", "eye", ["fef"], P.fef], ["LC", "gait", ["lc"], P.lc], ["눈", "eye", ["sbg"], P.eye], ["spinal cord", "gait", ["cpg"], P.spine]].map(([text, grp, nodes, p]) => { const el = document.createElement("span"); el.textContent = text; el.className = grp; $("tags").append(el); const line = document.createElementNS(NS, "line"); $("leads").append(line); return { nodes, p, el, line, w: 0 }; });
  let W = 1, H = 1, dirty = true, route = null, born = 0, col = {}, seen = true, last = 0, th = -1.12, ph = 1.36, goal = null; const tmp = V(0, 0, 0), target = V(0, -7, 0);
  const paint = () => { for (const k of ["--plum", "--eye", "--gait", "--ink2", "--bg", "--line"]) col[k] = css(k); for (const k in shells) shells[k].u.c.value.copy(col["--ink2"]); parts.forEach(p => p.m.color.copy(col[VAR[p.grp]])); tubes.forEach(t => { const c = col[VAR[t.grp]]; t.mat.uniforms.c.value.copy(c); t.mat.uniforms.hi.value.copy(c).lerp(col["--bg"], .5); t.tipM.color.copy(c); }); dirty = true; };
  // 시간에 따라 시작점에서 바깥으로 켠다
  const when = nodes => { if (!route) return 0; const d = nodes.filter(n => n in route.d).map(n => route.d[n]); return d.length ? Math.min(...d) : null; };
  const apply = now => {
    const el = route && !still.matches ? (now - born) / 1000 / STEP : 99; let run = false;
    parts.forEach(p => { const k = when(p.nodes), on = k !== null && el >= k; if (k !== null && !on) run = true; const x = on ? (p.side === "R" ? .5 : /putamen|caudate|gpe/.test(p.key) ? .42 : .95) : .09; p.m.opacity = x; p.m.depthWrite = x > .9; p.m.emissive.copy(col[VAR[p.grp]]).multiplyScalar(route && k === 0 ? .55 : on ? .2 : .04); });
    tubes.forEach(t => { const live = !route || (t.f in route.d && t.t in route.d), k = route ? route.d[t.f] : 0, g = live ? Math.min(1, Math.max(0, el - k)) : 1; if (live && g < 1) run = true; t.mat.uniforms.g.value = g; t.mat.uniforms.a.value = live ? 1 : .1; t.mat.depthWrite = live; t.tipM.opacity = live ? (g === 1 ? 1 : 0) : .1; t.tipM.depthWrite = live; });
    for (const k in shells) { const s = shells[k], on = route && s.node in route.d && el >= route.d[s.node]; s.u.rim.value = s.rim * (on ? 2 : 1); s.u.base.value = s.base * (on ? 2 : 1); }
    tags.forEach(t => { const k = when(t.nodes); t.el.classList.toggle("off", k === null || el < k); }); if (run) dirty = true; else busy = false;
  }; let busy = false;
  const layout = () => {
    tags.forEach(g => { tmp.copy(g.p).project(cam); g.sx = (tmp.x + 1) / 2 * W; g.sy = (1 - tmp.y) / 2 * H; }); const by = [...tags].sort((a, b) => a.sx - b.sx), half = Math.ceil(tags.length / 2); by.forEach((g, i) => { g.side = i < half ? 0 : 1; });
    for (const side of [0, 1]) { const l = tags.filter(g => g.side === side).sort((a, b) => a.sy - b.sy), gap = 25, lo = 60, hi = H - 18; l.forEach((g, i) => { g.ty = Math.max(g.sy, i ? l[i - 1].ty + gap : lo); }); for (let i = l.length - 1; i >= 0; i--) l[i].ty = Math.min(l[i].ty, i === l.length - 1 ? hi : l[i + 1].ty - gap);
      l.forEach(g => { const x = side ? W - g.w - 12 : 12, ex = side ? x - 5 : x + g.w + 5; g.el.style.transform = `translate(${x}px,${g.ty - 9}px)`; g.line.setAttribute("x1", ex); g.line.setAttribute("y1", g.ty); g.line.setAttribute("x2", g.sx); g.line.setAttribute("y2", g.sy); }); }
    tags.forEach(g => { g.line.style.opacity = g.el.classList.contains("off") ? .15 : .9; });
  };
  const place = () => { const d = (W / H < 1.15 ? 418 / (W / H) : 362) / Math.tan(15 * Math.PI / 180) * .268; cam.position.set(target.x + d * Math.sin(ph) * Math.sin(th), target.y + d * Math.cos(ph), target.z - d * Math.sin(ph) * Math.cos(th)); cam.lookAt(target); cam.updateMatrixWorld(); sun.position.copy(cam.position).add(V(0, 120, 0)); };
  const resize = () => { W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); tags.forEach(g => { g.w = g.el.offsetWidth; }); dirty = true; };
  window.dragTurn(canvas, (dx, dy) => { goal = null; th += dx * .008; ph = Math.min(2.6, Math.max(.25, ph - dy * .006)); dirty = true; });
  const frame = now => {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!seen) return;
    if (goal) { const k = still.matches ? 1 : 1 - Math.exp(-dt * 7); th += (goal[0] - th) * k; ph += (goal[1] - ph) * k; if (Math.abs(goal[0] - th) + Math.abs(goal[1] - ph) < .002) goal = null; dirty = true; }
    if (!still.matches) tubes.forEach(t => { t.mat.uniforms.t.value += dt * t.r * .45; }); else if (!dirty) return;
    if (dirty || busy) { dirty = false; apply(now); place(); layout(); } renderer.render(scene, cam);
  };
  $("leads").before(canvas); new ResizeObserver(resize).observe(stage); new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stage); window.onTheme(paint); if (document.fonts) document.fonts.ready.then(resize);
  paint(); resize(); requestAnimationFrame(frame);
  brain = { show: r => { route = r; born = performance.now(); busy = true; dirty = true; }, view: v => { const g = { side: [-1.12, 1.36], front: [-.28, 1.42], top: [-.5, .42] }[v]; th = Math.atan2(Math.sin(th), Math.cos(th)); goal = [...g]; dirty = true; } };
};
try { start(); } catch (e) { console.warn("3D를 표시할 수 없다:", e.message); $("stage").classList.add("no3d"); }

const say = (r, g, s) => {
  const row = (k, ends, name) => { const c = chain(r, ends), n = g[k][0] === "N"; return `<div class="rt ${k}"><h4>${name}</h4>${c ? `<ol>${c.map(x => `<li>${esc(MAP.LAB[x])}</li>`).join("")}</ol>` : "<p>이 지도에는 이어지는 길을 넣지 않았다.</p>"}<p class="small">${s}에서 사람 자료: <b>${{ H: "사람 연관", M: "소규모·상충", N: "찾지 못함" }[g[k][0]]}</b>${n ? ". 이 길은 회로에서 추정한 것뿐이다." : ""}</p></div>`; };
  $("rsay").innerHTML = `<h3>${s}</h3><p class="small">시작점: ${MAP.START[s].map(k => esc(MAP.LAB[k])).join(", ")}. 기전 묶음은 ${esc(MAP.GRP[MAP.GG[s]][0])}.</p>${row("eye", ["sbg"], "눈으로 가는 가장 짧은 길")}${row("gait", ["cpg"], "보행으로 가는 가장 짧은 길")}`;
  const has = window.hasModel(s); $("rgo").innerHTML = `<button class="btn" data-go="gene">${s} 근거 보기</button>${has ? `<button class="btn" data-go="walk">${s} 걸음 모형 보기</button>` : ""}`;
};
window.CIRCUIT = {
  pick: (s, g) => { const r = spread(MAP.START[s]); lit(r, g, s); brain.show(r); say(r, g, s); $("mnote").innerHTML = '<p class="small">지도의 상자, 경로 이름, 둥근 표를 누르면 설명과 출처가 여기에 나온다. 점선 테두리 지표는 이 유전자에서 사람 자료를 찾지 못한 것이다.</p>'; },
  all: () => { wipe(); brain.show(null); $("rsay").innerHTML = '<h3>전체 회로</h3><p>파란 관은 눈, 주황 관은 보행, 자주 관은 dopamine 경로다. 굵은 관은 파킨슨병에서 과해지는 연결, 가는 관은 약해지는 연결이고, 끝이 납작한 것은 억제다. 유전자를 고르면 시작점부터 차례로 켜진다.</p>'; $("rgo").innerHTML = ""; }, view: v => brain.view(v)
};
}
