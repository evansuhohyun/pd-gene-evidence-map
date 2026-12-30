// 집단 평균 관절 궤적을 읽고 보폭·팔 흔들림·좌우 간격의 폭만 바꾸는 함수
const GAITLIB = GAIT => {
  const GN = 50, jointsOf = g => { const d = GAIT[g], o = {}; d.J.forEach((j, a) => { o[j] = Array.from({ length: GN }, (_, f) => [0, 1, 2].map(c => d.P[(a * GN + f) * 3 + c] / 1000)); }); return o; };
  const pitch = (a, b) => Math.atan2(b[0] - a[0], a[1] - b[1]), range = v => Math.max(...v) - Math.min(...v);
  const armDeg = (o, s) => range(o[s + "Sho"].map((p, f) => pitch(p, o[s + "Wri"][f]))) * 180 / Math.PI;
  const swing = (o, chain, k) => {
    const mean = []; for (let i = 1; i < chain.length; i++) mean.push(o[chain[i]].reduce((s, p, f) => s + pitch(o[chain[i - 1]][f], p), 0) / GN);
    const out = { [chain[0]]: o[chain[0]] };
    for (let i = 1; i < chain.length; i++) out[chain[i]] = o[chain[i]].map((p, f) => { const q = o[chain[i - 1]][f], a = (k - 1) * (pitch(q, p) - mean[i - 1]), dx = p[0] - q[0], dy = p[1] - q[1], r = out[chain[i - 1]][f]; return [r[0] + dx * Math.cos(a) - dy * Math.sin(a), r[1] + dx * Math.sin(a) + dy * Math.cos(a), r[2] + p[2] - q[2]]; });
    return out;
  };
  // 발이 땅에 닿아 있는 동안 뒤로 밀린 거리의 비율로 보폭을 맞춘다
  const reach = o => o.RHeel[6][0] - o.RHeel[22][0];
  const reshape = (g, { stride = 1, armR = 1, armL = 1, width = 1 } = {}) => {
    const base = jointsOf(g); let o = base;
    const legs = k => {
      const n = { ...base };
      for (const s of "RL") { Object.assign(n, swing(base, [s + "Hip", s + "Knee", s + "Ankle", s + "Heel"], k)); n[s + "Toe"] = base[s + "Toe"].map((p, f) => p.map((v, c) => v - base[s + "Heel"][f][c] + n[s + "Heel"][f][c])); }
      const low = q => f => Math.min(q.RHeel[f][1], q.LHeel[f][1], q.RToe[f][1], q.LToe[f][1]), a = low(base), b = low(n), d = Array.from({ length: GN }, (_, f) => a(f) - b(f));
      for (const j in n) n[j] = n[j].map((p, f) => [p[0], p[1] + d[f], p[2]]);
      return n;
    };
    if (stride !== 1) { let lo = .05, hi = 2.2; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; o = legs(m); reach(o) / reach(base) < stride ? lo = m : hi = m; } }
    for (const [s, k] of [["R", armR], ["L", armL]]) if (k !== 1) {
      // 어깨와 손목을 잇는 각의 폭이 정확히 k배가 되도록 맞춘다
      const t = armDeg(o, s) * k; let lo = 0, hi = 4; let q; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; q = swing(o, [s + "Sho", s + "Elb", s + "Wri"], m); armDeg({ ...o, ...q }, s) < t ? lo = m : hi = m; } o = { ...o, ...q };
    }
    if (width !== 1) { const d = (width - 1) * GAIT[g].m.width[0] / 2; o = { ...o }; for (const [s, q] of [["R", 1], ["L", -1]]) for (const [j, w] of [["Knee", .5], ["Ankle", 1], ["Heel", 1], ["Toe", 1]]) o[s + j] = o[s + j].map(p => [p[0], p[1], p[2] + q * d * w]); }
    return o;
  };
  return { GN, jointsOf, armDeg, reshape };
};
if (typeof module !== "undefined") module.exports = GAITLIB;
