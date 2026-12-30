// 관절 궤적 → 뼈마다 4×4 변형행렬. 브라우저와 node(Blender 굽기)가 같은 코드를 쓴다.
const POSE = (() => {
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), unit = a => { const l = len(a) || 1; return a.map(v => v / l); }, lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // 3×3 행렬은 행 우선 배열 [9]
  const I = [1, 0, 0, 0, 1, 0, 0, 0, 1], ap = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
  const mul = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r.push(a[i * 3] * b[j] + a[i * 3 + 1] * b[3 + j] + a[i * 3 + 2] * b[6 + j]); return r; };
  const axis = (n, c, s) => { const [x, y, z] = n, t = 1 - c; return [t * x * x + c, t * x * y - s * z, t * x * z + s * y, t * x * y + s * z, t * y * y + c, t * y * z - s * x, t * x * z - s * y, t * y * z + s * x, t * z * z + c]; };
  const arc = (a, b) => { const n = cross(a, b), s = len(n); return s < 1e-6 ? I : axis(n.map(v => v / s), dot(a, b), s); };
  // 위쪽 축 u와 오른쪽 축 r로 정한 자세 (기준: u=y, r=z)
  const frame = (u, r) => { u = unit(u); const z = unit(add(r, u, -dot(r, u))), x = cross(u, z); return [x[0], u[0], z[0], x[1], u[1], z[1], x[2], u[2], z[2]]; };
  const stretch = (R, d, k) => { const S = I.map((v, i) => v + (k - 1) * d[Math.floor(i / 3)] * d[i % 3]); return mul(R, S); };
  const smooth = (x, a, b) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  return body => {
    const H = body.heads, NB = body.bones.length, at = Object.fromEntries(body.bones.map((b, i) => [b, i]));
    // 표면 표지(PD 자료)는 관절 중심으로 옮긴다: 안쪽으로 고관절 8.5, 무릎 5, 발목 4.5 cm. 건강인 자료는 팔꿈치 표지만 3.5 cm.
    const prep = (o, surf, ev) => {
      const N = o.Pel.length, med = (j, s, d) => o[j].map(p => [p[0], p[1], p[2] - s * d]);
      const q = { ...o };
      for (const [S, s] of [["R", 1], ["L", -1]]) { if (surf) { q[S + "Hip"] = med(S + "Hip", s, .085); q[S + "Knee"] = med(S + "Knee", s, .05); q[S + "Ankle"] = med(S + "Ankle", s, .045); } else q[S + "Elb"] = med(S + "Elb", s, .035); }
      const flat = {};
      for (const S of "RL") {
        const c = S === "R" ? 0 : ev[1], fs = [.16, .18, .2, .22, .24, .26, .28].map(p => Math.round((p + c) * N) % N);
        const av = g => fs.reduce((a, f) => a + g(f), 0) / fs.length;
        flat[S] = { pitch: av(f => { const v = sub(o[S + "Toe"][f], o[S + "Heel"][f]); return Math.atan2(v[1], Math.hypot(v[0], v[2])); }), ank: av(f => q[S + "Ankle"][f][1]), toe: av(f => o[S + "Toe"][f][1]) };
      }
      q.flat = flat; q.dy = H.RFoot[1] - (flat.R.ank + flat.L.ank) / 2; return q;
    };
    const out = new Float32Array(NB * 16);
    const put = (b, R, head) => { const t = sub(head, ap(R, H[b])), k = at[b] * 16; out.set([R[0], R[3], R[6], 0, R[1], R[4], R[7], 0, R[2], R[5], R[8], 0, t[0], t[1], t[2], 1], k); };
    const solve = (q, u) => {
      const N = q.Pel.length, x = ((u % 1) + 1) % 1 * N, f = Math.floor(x) % N, k = x - Math.floor(x), P = j => { const v = lerp(q[j][f], q[j][(f + 1) % N], k); v[1] += q.dy; return v; };
      const RH = P("RHip"), LH = P("LHip"), hip = lerp(RH, LH, .5), neck = lerp(P("C7"), P("CLAV"), .5), sR = P("RSho"), sL = P("LSho"), up = unit(sub(neck, hip)), rest = unit(sub(H.Neck, H.Pelvis));
      const lean = arc(rest, up), tr = ap(lean, [0, 1, 0]);
      const Rp = frame(lerp([0, 1, 0], tr, .5), sub(RH, LH)), Rc = frame(tr, sub(sR, sL)), Rs = frame(lerp([0, 1, 0], tr, .8), add(unit(sub(RH, LH)), unit(sub(sR, sL))));
      put("Pelvis", Rp, hip);
      const sp = add(hip, ap(Rp, sub(H.Spine, H.Pelvis))); put("Spine", Rs, sp); put("Chest", Rc, sub(neck, ap(Rc, sub(H.Neck, H.Chest))));
      const Rh = frame(lerp(tr, [0, 1, 0], .75), lerp([Rc[2], Rc[5], Rc[8]], [0, 0, 1], .85)), Rn = frame(lerp(tr, [0, 1, 0], .3), lerp([Rc[2], Rc[5], Rc[8]], [0, 0, 1], .5));
      put("Neck", Rn, neck); const hd = add(neck, ap(Rn, sub(H.Head, H.Neck))); put("Head", Rh, hd);
      const limb = (R0, b, end, a, z) => { const d0 = sub(H[end], H[b]), l0 = len(d0), u0 = unit(d0), v = sub(z, a), R = mul(arc(unit(ap(R0, u0)), unit(v)), R0); put(b, stretch(R, u0, len(v) / l0), a); return R; };
      for (const [S, s] of [["R", 1], ["L", -1]]) {
        const sh = add(S === "R" ? sR : sL, tr, -.045), el = P(S + "Elb"), wr = P(S + "Wri");
        const Ru = limb(Rc, S + "UArm", S + "FArm", sh, el), Rf = limb(Ru, S + "FArm", S + "Hand", el, wr); { const d = unit(sub(H[S + "HandEnd"], H[S + "Hand"])), t = unit(lerp(ap(Rf, d), unit(sub(wr, el)), .75)); put(S + "Hand", mul(arc(ap(Rf, d), t), Rf), wr); }
        const h = S === "R" ? RH : LH, kn = P(S + "Knee"), an = P(S + "Ankle"), he = P(S + "Heel"), to = P(S + "Toe"), v = sub(to, he), F = q.flat[S];
        const pitch = Math.atan2(v[1], Math.hypot(v[0], v[2])) - F.pitch, yaw = -Math.atan2(v[2], v[0]) * .8;
        const Ry = axis([0, 1, 0], Math.cos(yaw), Math.sin(yaw)), Rz = a => axis([0, 0, 1], Math.cos(a), Math.sin(a)), Rft = mul(Ry, Rz(pitch));
        const tp = pitch < 0 ? pitch * smooth(to[1] - q.dy - F.toe, .015, .07) : pitch, Rt = mul(Ry, Rz(tp));
        const ft = H[S + "Foot"], heel = ap(Rft, [-.045, -ft[1], 0]), ball = ap(Rft, sub(H[S + "Toe"], ft)), tip = add(ball, ap(Rt, sub(H[S + "ToeEnd"], H[S + "Toe"])));
        const low = Math.min(an[1] + heel[1], an[1] + ball[1] - H[S + "Toe"][1], an[1] + tip[1] - H[S + "ToeEnd"][1]); if (low < 0) an[1] -= low;
        const Rth = limb(Rp, S + "Thigh", S + "Shank", h, kn); limb(Rth, S + "Shank", S + "Foot", kn, an);
        put(S + "Foot", Rft, an); put(S + "Toe", Rt, add(an, ball));
      }
      out.low = 0; out.top = hd[1] + H.HeadTop[1] - H.Head[1]; out.x = hd[0]; return out;
    };
    return { prep, solve };
  };
})();
if (typeof module !== "undefined") module.exports = POSE;
