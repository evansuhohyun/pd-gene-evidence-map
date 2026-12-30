// 걷는 3D 모형. window.WALK.gene(유전자)로 모형을 고른다.
{
const $ = i => document.getElementById(i), L = GAITLIB(GAIT), solver = POSE(BODY), NAME = { HC: "건강 고령", ON: "PD, 약 복용(ON)", OFF: "PD, 약 끊음(OFF)", FOG: "FOG 있음, OFF", NOFOG: "FOG 없음, OFF" };
const doi = (d, t) => `<a href="https://doi.org/${d}" target="_blank" rel="noopener">${t}</a>`, still = matchMedia("(prefers-reduced-motion: reduce)");
const make = (g, tone, name, p) => {
  p = p || {}; const m = GAIT[g].m, o = L.reshape(g, p), stride = m.stride[0] * (p.stride || 1);
  return { g, tone, name: name || NAME[g], o, q: solver.prep(o, g !== "HC", GAIT[g].ev), stride, T: m.stride[0] / m.speed[0] / (p.cad || 1), cv: m.cv[0] * (p.cv || 1), width: m.width[0] * (p.width || 1), cadn: m.cad[0] * (p.cad || 1), sp: m.speed[0] * (p.stride || 1) * (p.cad || 1), ev: GAIT[g].ev, arm: [L.armDeg(o, "R"), L.armDeg(o, "L")] };
};
// 유전자 모형: 측정한 평균 걸음에 논문의 집단 간 비율만 곱한다
const asym = (() => { const o = L.jointsOf("OFF"), r = L.armDeg(o, "R"), l = L.armDeg(o, "L"), mid = (r + l) / 2, half = (l - r) / 2 * (12.5 / 22.9); return { armR: (mid - half) / r, armL: (mid + half) / l }; })();
const GM = {
  LRRK2: { base: "ON", p: { cv: 2.13 / 1.58, armL: 40.5 / 28.6 }, how: `환자 50명 대 50명에서 걸음마다의 시간 변동(stride-time CV)이 2.13% 대 1.58%였고 속도는 같았다(${doi("10.1002/mds.25587", "Mirelman 2013")}). 다른 연구에서 덜 침범된 쪽 arm swing이 40.5° 대 28.6°로 컸다(${doi("10.1002/mds.26720", "Mirelman 2016")}).`, lim: "두 연구 모두 G2019S이고 서로 다른 환자다. LRRK2 보행 근거의 등급은 소규모·상충이다." },
  GBA1: { base: "OFF", p: { stride: .85 / 1.07, ...asym }, how: `짝지은 11명 대 11명에서 빠른 걸음 속도가 0.85 대 1.07 m/s였다(${doi("10.1155/2017/8582740", "Srulijes 2017")}). 17명 대 17명에서 arm swing 비대칭이 12.5% 대 22.9%로 작았고 OFF에서만 그랬다(${doi("10.1371/journal.pone.0226494", "Gera 2020")}).`, lim: "빠른 걸음에서 얻은 비율을 보통 걸음에 곱했고, 속도 감소를 모두 stride length에 넣었다. 둘 다 가정이다." },
  PRKN: { base: "HC", p: { stride: 1.31 / 1.39, width: .16 / .13 }, how: `환자 15명 대 대조 15명에서 속도가 1.31 대 1.39 m/s, step width가 0.16 대 0.13 m였다(OFF, ${doi("10.1002/mds.26672", "Castagna 2016")}).`, lim: "환자의 평균 나이는 51세로 이 모형의 바탕(64세)보다 젊다. 다른 PD 환자와 비교한 연구가 아니고, 다리 dystonia가 섞였을 수 있다. 이 연구에서 double support는 오히려 짧았는데 모형에는 넣지 않았다." },
  PINK1: { base: "HC", p: { armR: 7.2 / 15.9, armL: 12.2 / 21.1 }, how: `한 가족의 이형접합 보유자 9명 대 대조 25명에서 arm swing이 더 침범된 쪽 7.2° 대 15.9°, 덜 침범된 쪽 12.2° 대 21.1°였다. 다리 움직임은 다르지 않았다(${doi("10.1002/mds.26127", "Nürnberger 2015")}).`, lim: "Treadmill에서 잰 값이다. 9명이 한 가족이고 7명은 이미 가벼운 운동 징후가 있었다." }
};
const BT = { HC: "h", ON: "a", OFF: "b" }, own = { stride: 100, cad: 100, arm: 100, width: 100 }, st = { set: "drug", gene: "LRRK2", mode: "go", rate: 1, play: !still.matches };
const SETS = {
  drug: () => ({ ws: [make("HC", "h"), make("ON", "a"), make("OFF", "b")], say: "세 모형 모두 실제로 측정한 집단 평균 걸음이다. ON과 OFF를 모두 잰 같은 환자 22명에서 ON은 OFF보다 0.15 m/s 빨랐고(95% CI 0.08~0.21) stride length가 0.14 m 길었다(0.08~0.21). Cadence 차이는 분명하지 않았다." }),
  fog: () => ({ ws: [make("HC", "h"), make("NOFOG", "a"), make("FOG", "b")], say: "약을 끊은 상태에서 freezing of gait(FOG)이 있는 11명은 없는 12명보다 느리고 보폭이 짧다. 사람마다 차이가 커서 신뢰구간이 넓다. 걷다가 멈추는 순간 자체는 이 자료에 없다." }),
  gene: () => { const G = GM[st.gene]; return { model: 1, ws: [make(G.base, BT[G.base], NAME[G.base] + ", 실측"), make(G.base, "g", st.gene + " 모형", G.p)], say: `<b>${st.gene} 모형은 실측이 아니다.</b> 유전자형별 동작 자료는 공개된 것을 찾지 못해, ${NAME[G.base]} 평균에 논문의 비율을 곱했다. ${G.how} ${G.lim}` }; },
  own: () => ({ model: 1, ws: [make("OFF", "b", "PD OFF, 실측"), make("OFF", "g", "직접 조절", { stride: own.stride / 100, cad: own.cad / 100, armR: own.arm / 100, armL: own.arm / 100, width: own.width / 100 })], say: "<b>직접 조절한 모형은 실측이 아니다.</b> 측정한 OFF 평균을 100%로 두고 네 지표의 폭만 바꾼다." })
};
const TONE = { h: "var(--wh)", a: "var(--wa)", b: "var(--wb)", g: "var(--wg)" }, dot = (t, x, y) => t === "h" ? `<circle cx="${x}" cy="${y}" r="5.5" fill="${TONE[t]}"/>` : t === "a" ? `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" fill="${TONE[t]}"/>` : `<path d="M${x} ${y - 7}${t === "g" ? "l7 12h-14z" : "l7 7l-7 7l-7-7z"}" fill="${TONE[t]}"/>`;
const MET = [["speed", "Gait speed", "m/s", 2, 0, 1.5], ["stride", "Stride length", "m", 2, 0, 1.5], ["cad", "Cadence", "걸음/분", 0, 80, 130], ["ds", "Double support", "% cycle", 1, 10, 50], ["cv", "Stride-time CV", "%", 1, 0, 14], ["width", "Step width", "cm", 1, 2, 12, 100], ["arm", "Arm swing", "°", 0, 0, 40], ["armasym", "Arm swing 비대칭", "%", 0, 0, 80]];
const panel = s => {
  if (s.model) {
    const rows = [["Gait speed", w => w.sp.toFixed(2) + " m/s"], ["Stride length", w => w.stride.toFixed(2) + " m"], ["Cadence", w => w.cadn.toFixed(0) + " 걸음/분"], ["Stride-time CV", w => w.cv.toFixed(1) + "%"], ["Step width", w => (w.width * 100).toFixed(1) + " cm"], ["Arm swing, 작은 쪽 / 큰 쪽", w => `${Math.min(...w.arm).toFixed(0)}° / ${Math.max(...w.arm).toFixed(0)}°`]];
    return `<div class="scroll"><table class="wt"><thead><tr><th>지표</th>${s.ws.map(w => `<th><svg width="16" height="16" aria-hidden="true">${dot(w.tone, 8, 8)}</svg> ${w.name}</th>`).join("")}</tr></thead><tbody>${rows.map(([n, f]) => { const a = s.ws.map(f); return `<tr><td>${n}</td>${a.map((x, i) => `<td>${i && x !== a[0] ? `<b>${x}</b>` : x}</td>`).join("")}</tr>`; }).join("")}</tbody></table></div><p class="small">굵은 숫자가 모형에서 바꾼 값과 그에 따라 달라진 값이다. Arm swing은 평균 궤적에서 잰 값이라 개인별 평균보다 조금 작다.</p>`;
  }
  return `<div class="wm">${MET.map(([k, n, u, dp, lo, hi, mul = 1]) => { const X = v => 8 + (Math.min(hi, Math.max(lo, v * mul)) - lo) / (hi - lo) * 214; return `<div><b>${n}</b> <span class="small">${u}</span><svg viewBox="0 0 300 96" role="img" aria-label="${n}: ${s.ws.map(w => w.name + " " + (GAIT[w.g].m[k][0] * mul).toFixed(dp)).join(", ")}"><path d="M8 78H222M8 78v5M115 78v5M222 78v5" stroke="var(--line2)" fill="none"/><text x="8" y="95">${lo}</text><text x="115" y="95" text-anchor="middle">${+((lo + hi) / 2).toFixed(2)}</text><text x="222" y="95" text-anchor="middle">${hi}</text>${s.ws.map((w, i) => { const m = GAIT[w.g].m[k], y = 14 + i * 24; return `<path d="M${X(m[1])} ${y}H${X(m[2])}" stroke="${TONE[w.tone]}" stroke-width="2.5"/>${dot(w.tone, X(m[0]), y)}<text class="v" x="298" y="${y + 5}" text-anchor="end">${(m[0] * mul).toFixed(dp)}</text>`; }).join("")}</svg></div>`; }).join("")}</div><p class="small">점은 집단 평균, 선은 평균의 95% 신뢰구간이다. ${s.ws.map(w => `${w.name} ${GAIT[w.g].n}명(평균 ${GAIT[w.g].age.toFixed(0)}세)`).join(", ")}. 건강 고령은 다른 실험실의 자료라 집단 차이에 장비와 방법의 차이가 섞여 있을 수 있다.</p>`;
};

let sim = { load() {}, view() {}, seek() {} };
const start = () => {
  const stage = $("wstage"), canvas = document.createElement("canvas"), box = $("wtags"), renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.tabIndex = 0; canvas.setAttribute("role", "img"); canvas.setAttribute("aria-label", "나란히 걷는 3D 인체. 걸은 거리와 발자국으로 속도와 보폭을 비교한다. 화살표 키로 돌린다.");
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(18, 1, .5, 200), V = (x, y, z) => new THREE.Vector3(x, y, z); scene.add(new THREE.HemisphereLight(0xffffff, 0x9a93ad, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 1024); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 4, bottom: -4, near: 1, far: 20 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 20).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .22 })); floor.receiveShadow = true; floor.material.depthWrite = false; floor.renderOrder = 1; scene.add(floor);
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), q = new Uint16Array(bytes(BODY.p).buffer), pos = new Float32Array(q.length); for (let i = 0; i < q.length; i++) pos[i] = q[i] * BODY.s + BODY.o[i % 3];
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("skinIndex", new THREE.BufferAttribute(bytes(BODY.b), 4)); geo.setAttribute("skinWeight", new THREE.BufferAttribute(bytes(BODY.w), 4, true)); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(BODY.i).buffer), 1)); geo.computeVertexNormals(); BODY.g.forEach(([, s, n], i) => geo.addGroup(s, n, i));
  const print = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2), NB = BODY.bones.length;
  let W = 1, H = 1, walkers = [], world = null, t = 0, dirty = true, seen = true, az = .32, el = .2, track = 6, last = 0;
  const load = () => {
    if (world) { scene.remove(world); world.traverse(o => { if (o.material) [].concat(o.material).forEach(m => m.dispose()); if (o.userData.own) o.geometry.dispose(); }); }
    world = new THREE.Group(); scene.add(world); box.innerHTML = ""; const line = window.cssColor("--line"), line2 = window.cssColor("--line2"), n = walkers.length, go = st.mode === "go";
    world.marks = []; if (go) for (let m = 0; m <= track; m++) { const o = new THREE.Mesh(new THREE.BoxGeometry(m ? .01 : .02, .002, n * 1.05), new THREE.MeshBasicMaterial({ color: m ? line : line2 })); o.userData.own = true; o.position.x = m; world.add(o); const s = document.createElement("span"); s.className = "m"; s.textContent = m + (m === track ? " m" : ""); box.append(s); s.p = V(m, 0, n * .525 + .12); world.marks.push(s); }
    walkers.forEach((w, i) => {
      const c = window.cssColor({ h: "--wh", a: "--wa", b: "--wb", g: "--wg" }[w.tone]), skin = new THREE.Color("#cbb3a3"), std = (color, r = .8) => new THREE.MeshStandardMaterial({ color, roughness: r });
      const bones = BODY.bones.map(() => { const b = new THREE.Bone(); b.matrixAutoUpdate = false; return b; }), k = new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), mesh = new THREE.SkinnedMesh(geo, [std(skin), std(skin), Object.assign(std(c, .9), { side: THREE.DoubleSide }), std(new THREE.Color("#3a3550"), .9), std(new THREE.Color("#b7a091"))]);
      mesh.bindMode = "detached"; mesh.bind(k, new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; w.grp = new THREE.Group(); w.grp.add(mesh); world.add(w.grp); w.k = k;
      w.z = go ? (i - (n - 1) / 2) * 1.05 : 0; w.x0 = go ? 0 : (i - (n - 1) / 2) * (W < 600 ? 1.12 : 1.7);
      w.tag = document.createElement("span"); w.tag.className = "w " + w.tone; w.tag.textContent = W < 600 ? w.name.replace("약 복용(ON)", "ON").replace("약 끊음(OFF)", "OFF") : w.name; box.append(w.tag);
      w.prints = Array.from({ length: go ? Math.ceil(track / w.stride) * 2 + 4 : 10 }, () => { const o = new THREE.Mesh(print, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .55 })); o.scale.set(.125, 1, .045); o.visible = false; world.add(o); return o; });
      if (!go) { const lane = new THREE.Mesh(new THREE.PlaneGeometry(W < 600 ? 1 : 1.5, .62).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: line, transparent: true, opacity: .55, depthWrite: false })); lane.userData.own = true; lane.position.set(w.x0, 0, 0); world.add(lane); }
      let seed = 7 + i * 31; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; w.times = [0]; for (let j = 0; j < 80; j++) { const z = Math.max(-2, Math.min(2, Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd()))); w.times.push(w.times[j] + w.T * (1 + z * w.cv / 100)); }
    }); dirty = true;
  };
  const at = (w, j, u) => { const N = L.GN, x = ((u % 1) + 1) % 1 * N, f = Math.floor(x) % N, k = x - Math.floor(x), p = w.q[j][f], r = w.q[j][(f + 1) % N]; return p.map((v, i) => v + (r[i] - v) * k); };
  const pose = () => walkers.forEach(w => {
    let n = 0; while (n < 79 && w.times[n + 1] <= t) n++; const go = st.mode === "go", u = go ? Math.min(n + (t - w.times[n]) / (w.times[n + 1] - w.times[n]), track / w.stride) : n + Math.min(1, (t - w.times[n]) / (w.times[n + 1] - w.times[n])), M = solver.solve(w.q, u);
    for (let i = 0; i < NB; i++) w.k.bones[i].matrixWorld.fromArray(M, i * 16);
    const x = go ? u * w.stride : w.x0; w.u = u; w.grp.position.set(x, 0, w.z); w.top = V(x + M.x, M.top + .1, w.z);
    w.prints.forEach((o, i) => { const s = i % 2 ? "L" : "R", base = go ? 0 : Math.max(0, Math.floor(u) - 2), c = base + (i >> 1) + (i % 2 ? w.ev[1] : 0) + .2; o.visible = u >= c - .1; if (!o.visible) return; const A = at(w, s + "Heel", c), B = at(w, s + "Toe", c); o.position.set((A[0] + B[0]) / 2 + .02 + (go ? c * w.stride : w.x0 - (u - c) * w.stride), .003, (A[2] + B[2]) / 2 + w.z); if (!go && Math.abs(o.position.x - w.x0) > (W < 600 ? .48 : .72)) o.visible = false; });
  });
  const place = () => {
    const go = st.mode === "go", n = walkers.length, hw = go ? track / 2 + .6 : (n - 1) / 2 * (W < 600 ? 1.12 : 1.7) + .85, c = V(go ? track / 2 : 0, go ? .72 : .84, 0), tan = Math.tan(cam.fov * Math.PI / 360), d = Math.max(hw / (tan * cam.aspect), (go ? 1.35 : 1.1) / tan) + 1.2;
    cam.position.set(c.x + d * Math.sin(az) * Math.cos(el), c.y + d * Math.sin(el), d * Math.cos(az) * Math.cos(el)); cam.lookAt(c); cam.updateMatrixWorld(); sun.target.position.set(c.x, 0, 0); sun.position.set(c.x + 2, 8, 5); sun.target.updateMatrixWorld();
  };
  const A = V(0, 0, 0), put = (s, p, dy) => { A.copy(p).project(cam); const x = (A.x + 1) / 2 * W, y = (1 - A.y) / 2 * H, w = s.offsetWidth; return [Math.min(W - w - 4, Math.max(4, x - w / 2)), y + dy, w]; };
  const labels = () => { const set = (s, x, y) => { s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }; world.marks.forEach(s => { const [x, y] = put(s, s.p, 2); set(s, x, y); }); const used = []; [...walkers].sort((a, b) => b.z - a.z).forEach(w => { let [x, y, n] = put(w.tag, w.top, -20); for (let k = 0; k < 4; k++) for (const [a, b, m] of used) if (Math.abs(y - b) < 22 && x < a + m + 4 && a < x + n + 4) y = b - 22; y = Math.max(2, y); used.push([x, y, n]); set(w.tag, x, y); }); };
  const resize = () => { const w0 = W; W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return; renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); const n = W < 600 ? 3 : W < 1000 ? 4 : 6; if ((n !== track || w0 === 1) && walkers.length) { track = n; load(); } track = n; dirty = true; };
  window.dragTurn(canvas, (dx, dy) => { az = az - dx * .006; el = Math.max(.02, Math.min(1.5, el + dy * .005)); dirty = true; });
  const frame = now => {
    requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!seen || !walkers.length) return;
    if (st.play) { t += dt * st.rate; const end = st.mode === "go" ? Math.max(...walkers.map(w => track / w.stride * w.T)) + 1.2 : 40; if (t > end) t = 0; dirty = true; }
    if (!dirty) return; dirty = false; pose(); place(); labels(); renderer.render(scene, cam);
  };
  $("wtags").before(canvas); new ResizeObserver(resize).observe(stage); new IntersectionObserver(e => { seen = e[0].isIntersecting; }).observe(stage); window.onTheme(() => { if (walkers.length) load(); });
  resize(); requestAnimationFrame(frame);
  const VIEW = { diag: [.32, .2], side: [0, .06], front: [1.35, .12], back: [-1.35, .12] };
  sim = { load: (w, keep) => { walkers = w; if (!keep) t = st.play ? 0 : 2.2; load(); }, view: v => { [az, el] = VIEW[v]; dirty = true; }, redraw: () => { dirty = true; } };
};
try { start(); } catch (e) { console.warn("걷는 모형을 표시할 수 없다:", e.message); $("wstage").classList.add("no3d"); }
const draw = keep => {
  const s = SETS[st.set](); $("wsay").innerHTML = s.say; $("wmet").innerHTML = panel(s); $("wgenes").hidden = st.set !== "gene"; $("wown").hidden = st.set !== "own"; sim.load(s.ws, keep);
  for (const b of $("wsets").children) b.setAttribute("aria-pressed", b.dataset.set === st.set); for (const b of $("wgenes").children) b.setAttribute("aria-pressed", b.dataset.gene === st.gene);
};
$("wsets").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st.set = b.dataset.set; draw(); } });
$("wgenes").innerHTML = Object.keys(GM).map(g => `<button data-gene="${g}">${g}</button>`).join(""); $("wgenes").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { st.gene = b.dataset.gene; draw(); } });
$("wown").addEventListener("input", e => { own[e.target.name] = +e.target.value; e.target.previousElementSibling.textContent = e.target.value + "%"; draw(true); });
const lab = () => { $("wplay").textContent = st.play ? "멈춤" : "재생"; $("wslow").setAttribute("aria-pressed", st.rate !== 1); $("wmode").textContent = st.mode === "go" ? "제자리에서 크게 보기" : "나란히 걸어가기"; };
$("wplay").addEventListener("click", () => { st.play = !st.play; lab(); }); $("wslow").addEventListener("click", () => { st.rate = st.rate === 1 ? .35 : 1; lab(); }); $("wmode").addEventListener("click", () => { st.mode = st.mode === "go" ? "in" : "go"; lab(); draw(); });
$("wview").addEventListener("click", e => { const b = e.target.closest("button"); if (b) sim.view(b.dataset.v); });
if ($("wstage").clientWidth < 600) st.mode = "in";
lab(); draw();
window.WALK = { gene: g => { st.set = "gene"; st.gene = g; draw(); } };
}
