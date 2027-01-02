/* Люди зала: кости, походка, руки, и кто кому пошёл. Формулы поз те же, что в модели (figs.py). */
const HIPS = 0, TORSO = 1, HEAD = 2, EYES = 3, ARM = [4, 14], HAND = 24, LEG = [29, 36], FOOT = [43, 44], AR = 10, LR = 7, TAU = Math.PI * 2
const COLS = [-5.35, -2.68, 0, 2.68, 5.35], ROWS = [.95, -1.95, -4.85], TOP = .68
const TABLES = { 1: [2.55, 3.95], 2: [5.25, 3.95] }
COLS.slice(0, 4).forEach((x, i) => { TABLES[3 + i] = [x, ROWS[0]] }); COLS.forEach((x, i) => { TABLES[7 + i] = [x, ROWS[1]]; TABLES[12 + i] = [x, ROWS[2]] })
const SEATS = [[-.30, .63, 0], [.30, .63, 0], [-.30, -.63, Math.PI], [.30, -.63, Math.PI]]

/** Кость i фигурки: оси x, y, z и начало; строки 3×4 */
function bone(B, j, x, y, z, o, k = 1) {
  B[j] = x[0] * k; B[j + 1] = y[0] * k; B[j + 2] = z[0] * k; B[j + 3] = o[0]; B[j + 4] = x[1] * k; B[j + 5] = y[1] * k; B[j + 6] = z[1] * k; B[j + 7] = o[1]; B[j + 8] = x[2] * k; B[j + 9] = y[2] * k; B[j + 10] = z[2] * k; B[j + 11] = o[2]
}
const turn = (B, t, v) => [B[t] * v[0] + B[t + 1] * v[1] + B[t + 2] * v[2], B[t + 4] * v[0] + B[t + 5] * v[1] + B[t + 6] * v[2], B[t + 8] * v[0] + B[t + 9] * v[1] + B[t + 10] * v[2]]
const spot = (B, t, v) => { const r = turn(B, t, v); return [r[0] + B[t + 3], r[1] + B[t + 7], r[2] + B[t + 11]] }
/** Кость внутри другой кости */
const under = (B, t, j, x, y, z, o, k = 1) => bone(B, j, turn(B, t, x), turn(B, t, y), turn(B, t, z), spot(B, t, o), k)
/** Поворот: вокруг вертикали, наклон вперёд, набок */
function axes(yaw, pitch = 0, roll = 0) {
  const a = Math.cos(yaw), b = Math.sin(yaw), c = Math.cos(pitch), d = Math.sin(pitch), e = Math.cos(roll), f = Math.sin(roll)
  const m = (v) => { const x = v[0] * e + v[2] * f, z = -v[0] * f + v[2] * e, y = v[1] * c - z * d, w = v[1] * d + z * c; return [x * a - y * b, x * b + y * a, w] }
  return [m([1, 0, 0]), m([0, 1, 0]), m([0, 0, 1])]
}
function tube(B, t, j, S, C, E, r0, r1, n) {
  let up = null
  for (let i = 0; i < n; i++) {
    const u = i / (n - 1), a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u
    const p = [a * S[0] + b * C[0] + c * E[0], a * S[1] + b * C[1] + c * E[1], a * S[2] + b * C[2] + c * E[2]]
    const d = V3.norm([(1 - u) * (C[0] - S[0]) + u * (E[0] - C[0]), (1 - u) * (C[1] - S[1]) + u * (E[1] - C[1]), (1 - u) * (C[2] - S[2]) + u * (E[2] - C[2])])
    if (!up) up = V3.cross(d, Math.abs(d[1]) < .9 ? [0, 1, 0] : [1, 0, 0])
    up = V3.norm(V3.add(up, d, -V3.dot(up, d)))
    under(B, t, j + i * 12, up, V3.cross(d, up), d, p, r0 + (r1 - r0) * u)
  }
}

/** Руки: куда кисть, какая кисть, куда пальцы, куда ладонь, куда локоть. Для левой; правая зеркальна */
const ARMS = {
  hang: [[.225, 0, -.10], 'hold', [0, -.1, -1], [-1, 0, 0], [.35, .9, 0]],
  back: [[.215, .015, -.10], 'hold', [-.06, -.14, -1], [-1, 0, 0], [.22, 1, 0]],
  tray: [[.265, -.235, .31], 'flat', [.25, -1, .05], [0, 0, 1], [.7, .5, -1]],
  ear: [[.228, -.045, .530], 'point', [-.35, .10, .9], [-1, 0, 0], [1, .25, -.7]],
  front: [[.070, -.205, .020], 'hold', [-.95, -.30, -.25], [0, .9, -.3], [.55, .75, -.3]],
  give: [[.15, -.400, .085], 'flat', [-.1, -1, -.10], [0, 0, 1], [.6, .3, -1]],
  carry: [[.100, -.330, .155], 'flat', [-.55, -1, .05], [0, 0, 1], [.7, .4, -1]],
  sit: [[.15, -.31, .215], 'flat', [-.5, -1, -.05], [0, 0, -1], [.55, .5, -1]],
  spoon: [[.14, -.29, .27], 'hold', [-.4, -1, .1], [0, 0, -1], [.55, .5, -1]],
  mouth: [[.055, -.235, .520], 'hold', [-.5, -.15, .85], [-.5, .9, 0], [.9, .2, -.5]],
  phone: [[.060, -.265, .225], 'hold', [-.35, -.55, .75], [-.3, .5, .6], [.7, .4, -1]],
  tap: [[.030, -.275, .345], 'open', [-.25, -.75, -.35], [0, .3, -1], [.8, .5, -.8]],
  up: [[.27, -.10, .66], 'open', [.1, -.1, 1], [0, -1, 0], [1, 0, -.3]],
  chop: [[.19, -.27, .205], 'hold', [-.3, -1, -.15], [0, 0, -1], [.7, .5, -1]],
  rest: [[.19, -.27, .190], 'flat', [-.3, -1, -.10], [0, 0, -1], [.7, .5, -1]],
}
const KIND = [{ flat: 0, hold: 1, point: 0, open: 0 }, { hold: 2, point: 3, open: 3, flat: 4 }]
const armVec = (n) => { const a = ARMS[n]; return [...a[0], ...a[2], ...a[3], ...a[4]] }

class Person {
  constructor(S, row, x, at, yaw) {
    Object.assign(this, { B: S.bone, j: row * BONES * 12, row, x, at: [at[0], at[1]], yaw, lean: 0, twist: 0, roll: 0, bob: 0, head: [0, 0, 0], want: { lean: 0, twist: 0, head: [0, 0, 0] }, blink: 0, next: Math.random() * 4, u: Math.random(), speed: 0, stride: 0, sway: Math.random() * 9 })
    this.kid = x.kind === 'kid'
    this.arms = [0, 1].map(() => ({ n: '', v: null, d: new Float64Array(12), k: 0, off: [0, 0, 0] }))
  }
  arm(s, n, now = false) {
    const a = this.arms[s]
    if (a.n === n) return
    a.n = n; a.goal = armVec(n); a.kind = KIND[s][ARMS[n][1]]; a.wait = .16
    if (now || !a.v) { a.v = Float64Array.from(a.goal); a.d.fill(0); a.k = a.kind }
  }
  /** Плавно тянет руки, голову и корпус к нужной позе */
  ease(dt) {
    for (const a of this.arms) {
      const k = a.rate ?? 9
      for (let i = 0; i < 12; i++) { const g = a.goal[i] + (i < 3 ? a.off[i] : 0); a.d[i] += (k * k * (g - a.v[i]) - 2 * k * a.d[i]) * dt; a.v[i] += a.d[i] * dt }
      if (a.k !== a.kind && (a.wait -= dt) < 0) a.k = a.kind
    }
    const q = 1 - Math.exp(-dt * 6)
    for (let i = 0; i < 3; i++) this.head[i] += (this.want.head[i] - this.head[i]) * q
    this.lean += (this.want.lean - this.lean) * q; this.twist += (this.want.twist - this.twist) * q
    this.next -= dt
    if (this.next < 0) { this.blink = .15; this.next = 2 + Math.random() * 4 }
    this.blink = Math.max(0, this.blink - dt)
  }
  pose(z, root) {
    const { B, j, x } = this, k = this.kid ? .7 : 1, t = j + TORSO * 12
    const [X, Y, Z] = axes(this.twist, this.lean, this.roll)
    under(B, root, t, X, Y, Z, [0, 0, z])
    const h = j + HEAD * 12, [a, b, c] = axes(this.head[0], this.head[1], this.head[2])
    under(B, t, h, a, b, c, [0, 0, x.neckz])
    const e = this.blink > 0 ? Math.max(.08, Math.abs(this.blink - .075) / .075) : 1, ez = x.ez ?? .12
    under(B, h, j + EYES * 12, [1, 0, 0], [0, 1, 0], [0, 0, e], [0, 0, ez * (1 - e)])
    for (let s = 0; s < 2; s++) this.limb(s, t, k)
  }
  limb(s, t, k) {
    const { B, j, x } = this, a = this.arms[s], v = a.v, m = s ? -1 : 1, w = x.shx / (this.kid ? .164 : .160)
    const to = [v[0] * m * k * (this.kid ? 1 : w), v[1] * k, v[2] * k], L = (x.sit ? .225 : .25) * (this.kid ? .7 : 1), S0 = [m * x.shx, 0, x.shz], d = V3.sub(to, S0), q = V3.len(d)
    const h = q < 2 * L ? Math.sqrt(Math.max(.0004, L * L - q * q / 4)) : .02
    let b = [v[9] * m, v[10], v[11]]
    b = V3.norm(V3.add(b, d, -V3.dot(b, d) / (q * q + 1e-9)))
    const E = [(S0[0] + to[0]) / 2 + b[0] * h, (S0[1] + to[1]) / 2 + b[1] * h, (S0[2] + to[2]) / 2 + b[2] * h], C = [2 * E[0] - (S0[0] + to[0]) / 2, 2 * E[1] - (S0[1] + to[1]) / 2, 2 * E[2] - (S0[2] + to[2]) / 2]
    tube(B, t, j + ARM[s] * 12, [S0[0] - m * .012, 0, x.shz], C, to, x.ar * 1.10, x.ar * .74, AR)
    const z = V3.norm([v[3] * m, v[4], v[5]])
    let y = [-v[6] * m, -v[7], -v[8]]
    y = V3.norm(V3.add(y, z, -V3.dot(y, z)))
    const ax = V3.cross(y, z), o = V3.add(to, z, -.008)
    for (let i = s ? 2 : 0; i < (s ? 5 : 2); i++) under(B, t, j + (HAND + i) * 12, ax, y, z, o, i === a.k ? 1 : 0)
    this['w' + s] = V3.add(to, z, .055 * k)
  }
  /** Стоит или идёт */
  stand(dt) {
    const { B, j } = this, root = j + HIPS * 12, c = Math.cos(this.yaw), s = Math.sin(this.yaw), L = this.stride, go = clamp(L / .2), u = this.u
    const hz = .815 - .020 * go + .014 * go * Math.cos(2 * TAU * u) + .002 * Math.sin(this.sway * 1.3), sx = .014 * go * Math.sin(TAU * u + .6) + (1 - go) * .010 * Math.sin(this.sway * .45)
    bone(B, root, [c, s, 0], [-s, c, 0], [0, 0, 1], [this.at[0], this.at[1], 0])
    const R = B.slice(root, root + 12)
    R0.set(R)
    under(R0, 0, 24, [1, 0, 0], [0, 1, 0], [0, 0, 1], [sx, 0, hz])
    B.set(R0.subarray(24, 36), root)
    for (let i = 0; i < 2; i++) {
      const m = i ? -1 : 1
      let p = (u + (i ? .5 : 0)) % 1, fy, fz = 0, th
      if (p < .56) { const q = p / .56; fy = mix(-L, L, q); th = q < .16 ? mix(-.26, 0, q / .16) : q > .70 ? mix(0, .55, smooth((q - .70) / .30)) : 0 }
      else { const q = (p - .56) / .44; fy = mix(L, -L, smooth(q)); fz = .075 * Math.sin(Math.PI * q) * go; th = mix(.55, -.26, smooth(q)) }
      th *= go
      fz += th > 0 ? .135 * Math.sin(th) : .05 * Math.sin(-th)
      const x = m * (.082 - .018 * go), cs = Math.cos(th), sn = Math.sin(th), f = [x, fy, fz], an = [x, fy - .075 * sn, fz + .075 * cs]
      under(R0, 0, j0(36), [1, 0, 0], [0, cs, sn], [0, -sn, cs], f); B.set(R0.subarray(36, 48), j + FOOT[i] * 12)
      const hip = [m * .070 + sx, 0, hz - .04], dd = V3.len(V3.sub(hip, an)), mid = [(hip[0] + an[0]) / 2, (hip[1] + an[1]) / 2 - Math.max(0, .745 - dd) * 1.0 - .012, (hip[2] + an[2]) / 2], C = [2 * mid[0] - (hip[0] + an[0]) / 2, 2 * mid[1] - (hip[1] + an[1]) / 2, 2 * mid[2] - (hip[2] + an[2]) / 2]
      R0.copyWithin(48, 0, 12)
      tube2(B, R0, j + LEG[i] * 12, hip, C, an, .070, .046, LR)
    }
    this.roll = .022 * go * Math.sin(TAU * u)
    this.twistGo = .10 * go * Math.sin(TAU * u - 1.2)
    const tw = this.twist
    this.twist += this.twistGo; this.pose(0, root); this.twist = tw
    if (go > .01) for (let r = root; r < root + 12; r += 4) { B[r + 2] += .34 * go * B[r + 1]; B[r + 1] *= 1 + .06 * go }
  }
  /** Сидит */
  seat() {
    const { B, j } = this, root = j + HIPS * 12, c = Math.cos(this.yaw), s = Math.sin(this.yaw), z = .42 + (this.kid ? .10 : .045)
    bone(B, root, [c, s, 0], [-s, c, 0], [0, 0, 1], [this.at[0], this.at[1], z])
    this.pose(.02 * (this.kid ? .72 : 1), root)
  }
  place(v) { return spot(this.B, this.j + TORSO * 12, v) }
  top() { return spot(this.B, this.j + HEAD * 12, [0, 0, .36]) }
  ear() { return spot(this.B, this.j + HEAD * 12, this.x.ear) }
}
const R0 = new Float32Array(64), j0 = (n) => n
function tube2(B, R, j, S, C, E, r0, r1, n) { const T = B.subarray(j, j + n * 12); tubeTo(T, R, S, C, E, r0, r1, n) }
const Rb = new Float32Array(12 + 10 * 12)
function tubeTo(T, R, S, C, E, r0, r1, n) { Rb.set(R.subarray(0, 12)); tube(Rb, 0, 12, S, C, E, r0, r1, n); T.set(Rb.subarray(12, 12 + n * 12)) }

/* ---------------------------------------------------------------- проходы между столами */
const LX = [-4.015, -1.34, 1.34, 4.015], LY = [2.42, -.5, -3.4]
/** Место у стола: сбоку, ближе к идущему */
function side(n, from) {
  const [x, y] = TABLES[n]
  if (n === 1) return { p: [3.50, 3.95], gate: [3.90, 3.95], yaw: -Math.PI / 2 }
  if (n === 2) return { p: [4.30, 3.95], gate: [3.90, 3.95], yaw: Math.PI / 2 }
  const c = COLS.findIndex((v) => Math.abs(v - x) < .1), right = c === 0 ? true : c === 4 ? false : from ? from[0] >= x : x <= 0
  const lane = LX[right ? c : c - 1]
  return { p: [x + (right ? .90 : -.90), y], gate: [lane, y], yaw: right ? -Math.PI / 2 : Math.PI / 2 }
}
function lanes(a, b) {
  // узлы сетки проходов и две точки, которые на ней лежат
  const N = [], key = (p) => p[0].toFixed(2) + ',' + p[1].toFixed(2), put = (p) => { const k = key(p); let i = N.findIndex((q) => q.k === k); if (i < 0) { N.push({ k, p, e: [] }); i = N.length - 1 } return i }
  const V = LX.map((x) => [x, LY.map((y) => y)]), H = LY.map((y) => [y, [...LX]])
  V.forEach(([x, l]) => { if (Math.abs(x - LX[3]) < .01) l.push(-4.85); else l.push(-4.85) })
  const up = [3.90, [2.42, 3.95]]
  H[0][1].push(3.90)
  for (const q of [a, b]) {
    const h = H.find(([y]) => Math.abs(y - q[1]) < .01), v = V.find(([x]) => Math.abs(x - q[0]) < .01)
    if (h) h[1].push(q[0]); else if (v) v[1].push(q[1])
  }
  const join = (i, j) => { const d = Math.hypot(N[i].p[0] - N[j].p[0], N[i].p[1] - N[j].p[1]); N[i].e.push([j, d]); N[j].e.push([i, d]) }
  const line = (pts) => { const ids = pts.map(put); for (let i = 1; i < ids.length; i++) if (ids[i] !== ids[i - 1]) join(ids[i - 1], ids[i]) }
  const uniq = (l) => [...new Set(l.map((x) => +x.toFixed(3)))].sort((x, y) => x - y)
  V.forEach(([x, l]) => line(uniq(l).map((y) => [x, y]))); H.forEach(([y, l]) => line(uniq(l).map((x) => [x, y]))); line(up[1].map((y) => [up[0], y]))
  const s = put(a), t = put(b), D = N.map(() => 1e9), P = [], done = []
  D[s] = 0
  for (;;) {
    let i = -1
    D.forEach((d, k) => { if (!done[k] && d < 1e9 && (i < 0 || d < D[i])) i = k })
    if (i < 0 || i === t) break
    done[i] = 1
    for (const [k, d] of N[i].e) { const pr = P[i] === undefined ? null : N[P[i]].p, tn = pr && Math.abs((N[i].p[0] - pr[0]) * (N[k].p[1] - N[i].p[1]) - (N[i].p[1] - pr[1]) * (N[k].p[0] - N[i].p[0])) > .001 ? .35 : 0; if (D[i] + d + tn < D[k]) { D[k] = D[i] + d + tn; P[k] = i } }
  }
  const r = []
  for (let i = t; i !== undefined; i = P[i]) r.unshift(N[i].p)
  return r
}
/** Ближайшая точка прохода: откуда бы человек ни пошёл */
function snap(p) {
  let b = null, m = 1e9
  const put = (q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; b = q } }
  LX.forEach((x) => put([x, clamp(p[1], -4.85, LY[0])])); LY.forEach((y, i) => put([clamp(p[0], i ? LX[0] : -5.95, i ? LX[3] : 3.9), y])); put([3.9, clamp(p[1], LY[0], 3.95)])
  return b
}
/** Ровная линия с закруглёнными углами, чуть правее середины прохода: встречные не сталкиваются */
function trail(pts, keep = .20) {
  const c = pts.filter((p, i) => !i || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > .02), o = [c[0]]
  for (let i = 1; i < c.length - 1; i++) {
    const a = c[i - 1], b = c[i], d = c[i + 1], la = Math.hypot(b[0] - a[0], b[1] - a[1]), lb = Math.hypot(d[0] - b[0], d[1] - b[1]), r = Math.min(.5, la * .48, lb * .48)
    const p = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], q = [b[0] + (d[0] - b[0]) / lb * r, b[1] + (d[1] - b[1]) / lb * r]
    for (let k = 0; k <= 8; k++) { const u = k / 8; o.push([(1 - u) * (1 - u) * p[0] + 2 * u * (1 - u) * b[0] + u * u * q[0], (1 - u) * (1 - u) * p[1] + 2 * u * (1 - u) * b[1] + u * u * q[1]]) }
  }
  if (c.length > 1) o.push(c[c.length - 1])
  // шаг 6 см
  let L = [0]
  for (let i = 1; i < o.length; i++) L.push(L[i - 1] + Math.hypot(o[i][0] - o[i - 1][0], o[i][1] - o[i - 1][1]))
  const T = L[L.length - 1], n = Math.max(2, Math.round(T / .06)), q = []
  for (let i = 0, k = 0; i <= n; i++) { const s = T * i / n; while (k < L.length - 2 && L[k + 1] < s) k++; const u = (s - L[k]) / (L[k + 1] - L[k] || 1); q.push([mix(o[k][0], o[k + 1][0], u), mix(o[k][1], o[k + 1][1], u)]) }
  const w = q.map((p, i) => { const a = q[Math.max(0, i - 4)], b = q[Math.min(n, i + 4)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = Math.min(i, n - i) * T / n, k = keep * smooth(e / .8); return [p[0] + (b[1] - a[1]) / l * k, p[1] - (b[0] - a[0]) / l * k] })
  const s = [0]
  for (let i = 1; i < w.length; i++) s.push(s[i - 1] + Math.hypot(w[i][0] - w[i - 1][0], w[i][1] - w[i - 1][1]))
  return { p: w, s, len: s[s.length - 1] }
}
const along = (t, s) => { s = clamp(s, 0, t.len); let a = 0, b = t.s.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (t.s[m] <= s) a = m; else b = m } const u = (s - t.s[a]) / (t.s[b] - t.s[a] || 1); return [mix(t.p[a][0], t.p[b][0], u), mix(t.p[a][1], t.p[b][1], u)] }
const ribbonOf = (t, w = .07) => { const v = new Float32Array(t.p.length * 8); t.p.forEach((p, i) => { const a = t.p[Math.max(0, i - 1)], b = t.p[Math.min(t.p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * w, ny = (b[0] - a[0]) / l * w; v.set([p[0] + nx, p[1] + ny, t.s[i], 1, p[0] - nx, p[1] - ny, t.s[i], -1], i * 8) }); return v }

/* ---------------------------------------------------------------- зал */
const SWAP = { // спокойные цвета одежды: у соседей одинаковых нет
  g0: [{}, { top: '#c4b08c' }, { top: '#7d8f80', bottom: '#3d3a36' }, { top: '#b9c3cc' }],
  g1: [{}, { top: '#3f5468' }, { top: '#a9633f', bottom: '#33302e' }, { top: '#d9d3c4' }, { top: '#4a4f57', bottom: '#5a5348' }],
  g2: [{}, { jacket: '#6a5a4a' }],
  g3: [{}, { jacket: '#3c3f46' }, { jacket: '#5a4a3e', bottom: '#2c2724' }, { jacket: '#274a4f' }, { jacket: '#33405e' }],
  g4: [{}, { top: '#39505f' }, { top: '#6b6f5a' }, { top: '#8a6a3c' }],
  g5: [{}, { top: '#3f6f73', bottom: '#3f6f73' }, { top: '#7d5a6e', bottom: '#7d5a6e' }, { top: '#c79a4b', bottom: '#c79a4b' }, { top: '#5a6f4e', bottom: '#5a6f4e' }, { top: '#a24b4b', bottom: '#a24b4b' }],
  g6: [{}, { top: '#b9c4c9' }, { top: '#d8b4a0' }, { top: '#8a9a86' }, { top: '#e4d3b4' }],
  g7: [{}, { top: '#7a4e58', bottom: '#7a4e58', scarf: '#d9b9b0' }, { top: '#48587a', bottom: '#48587a', scarf: '#b9c6dc' }],
  g8: [{}, { top: '#c46f6a', bottom: '#c46f6a' }], g9: [{}, { top: '#7d9a5b' }],
}
const STAFF = ['aziz', 'dilshod', 'kamila', 'sardor'], HOME = [[-5.95, 2.66], [-4.75, 2.66], [-3.55, 2.66], [-2.35, 2.66]], PICK = [[-5.35, 2.74], [-4.15, 2.74], [-2.95, 2.74]]

/** Фартук висит на бёдрах, а не на груди: при ходьбе его отводит колено */
function hang(pack) {
  for (const id of STAFF) { const d = pack['fig-' + id], s = d.streams[0], v = new Uint8Array(s.buffer, s.byteOffset, s.byteLength), m = d.m.findIndex((x) => x[0] === 'apron'); for (let i = 0; i < v.length; i += 8) if (v[i + 7] === m && v[i + 6] === TORSO) v[i + 6] = HIPS }
}

function createWorld(S, pack) {
  const W = { S, t: 0, guests: [], cooks: [], waiters: [], props: [], calls: {}, seats: {}, timers: [], on: {}, slow: 1 }
  const fire = (k, ...a) => (W.on[k] || []).forEach((f) => f(...a))
  W.listen = (k, f) => { (W.on[k] ??= []).push(f) }
  for (const k of ['solid', 'atlas', 'wood', 'granite', 'paper', 'tile', 'screen']) S.item('hall-' + k, { kind: k, mirror: k !== 'tile', swap: k === 'atlas' ? { plovfood: '#ffffff', non: '#ffffff' } : undefined })
  // сколько фигурок, столько строк костей
  const figs = Object.keys(pack).filter((k) => k.startsWith('fig-')), SLOTS = { tray: 4, stack: 2, dish: 12, salad: 4, phone: 4 }
  let n = 0
  const rows = figs.reduce((a, k) => a + Math.max(1, pack[k].l.length), 0) + Object.values(SLOTS).reduce((a, b) => a + b, 0)
  S.bones(rows)
  for (const k of figs) {
    const g = S.parts[k], id = k.slice(4)
    if (STAFF.includes(id)) continue
    g.lights.forEach(([tab, seat, v], i) => {
      const cook = id.startsWith('cook'), at = cook ? [[-5.45, 4.40], [-3.45, 4.40]][seat] : [TABLES[tab][0] + SEATS[seat][0], TABLES[tab][1] + SEATS[seat][1]]
      const p = new Person(S, n++, g.x, at, cook ? 0 : SEATS[seat][2])
      p.item = S.item(k, { fig: p.row, light: i, swap: cook ? undefined : SWAP[id]?.[v] }); p.table = tab; p.seat = seat; p.id = id
      if (cook) { p.arm(0, 'rest', true); p.arm(1, 'chop', true); W.cooks.push(p) } else { p.arm(0, 'sit', true); p.arm(1, 'spoon', true); W.guests.push(p); (W.seats[tab] ??= [])[seat] = p; p.mood = Math.random() * 9; p.bite = 2 + Math.random() * 8 }
    })
  }
  STAFF.forEach((id, i) => {
    const g = S.parts['fig-' + id], p = new Person(S, n++, g.x, HOME[i], 0)
    Object.assign(p, { id, i, home: HOME[i], state: 'free', hold: null, since: -i, item: S.item('fig-' + id, { fig: p.row, dyn: 1, cast: true }), cargo: null, jobs: 0 })
    p.arm(0, 'back', true); p.arm(1, 'back', true); W.waiters.push(p)
  })
  // предметы: поднос, тарелки, телефоны
  const pool = {}
  for (const k in SLOTS) pool[k] = Array.from({ length: SLOTS[k] }, () => {
    const row = n++, o = { k, row, j: row * BONES * 12, on: false, items: [S.item('prop-' + k, { swap: k === 'phone' ? { phonecase: '#e7e8ea' } : undefined, fig: row, dyn: k === 'tray' || k === 'stack' ? 1 : .6, cast: k === 'tray' || k === 'stack', visible: false })] }
    if (pack['prop-' + k + '-atlas']) o.items.push(S.item('prop-' + k + '-atlas', { kind: 'atlas', fig: row, dyn: .6, visible: false }))
    return o
  })
  const show = (o, v) => { o.on = v; o.items.forEach((i) => { i.visible = v }) }
  W.take = (k) => { const o = pool[k].find((x) => !x.on) ?? pool[k][0]; show(o, true); o.k0 = 1; return o }
  W.drop = (o) => o && show(o, false)
  W.put = (o, p, yaw = 0, k = 1) => { const c = Math.cos(yaw), s = Math.sin(yaw); bone(S.bone, o.j, [c, s, 0], [-s, c, 0], [0, 0, 1], p, k) }
  W.clear = () => { for (const k in pool) pool[k].forEach((o) => show(o, false)) }

  /* часы сцены: отложенные дела отменяются вместе с шагом показа */
  W.after = (s, f) => { const o = { at: W.t + s, f }; W.timers.push(o); return o }
  W.cancel = () => { W.timers.length = 0 }

  /* ---- официант */
  W.walk = (w, pts, then, { speed = 1.5, yaw = null, keep } = {}) => { w.trail = trail([w.at.slice(), ...pts], keep); w.s = 0; w.v = w.speed; w.top_ = speed; w.end = yaw; w.then = then; w.ribbon = null }
  const gateOf = (w) => snap(w.at)
  W.toTable = (w, n, then, o = {}) => { const q = side(n, w.at), g = gateOf(w); W.walk(w, [...lanes(g, q.gate), q.p], then, { yaw: q.yaw, ...o }) }
  W.toHome = (w, then, o = {}) => { const g = gateOf(w); W.walk(w, [...lanes(g, [w.home[0], LY[0]]), w.home], then, { yaw: 0, speed: 1.25, ...o }) }
  W.toPass = (w, i, then, o = {}) => { const g = gateOf(w), p = PICK[i % 3]; W.walk(w, [...lanes(g, [p[0], LY[0]]), p], then, { yaw: Math.PI, ...o }) }
  W.place = (w, at, yaw) => { w.at = [...at]; w.yaw = w.face = yaw; w.trail = null; w.speed = w.stride = 0 }
  W.stop = (w) => { w.trail = null; w.then = null }
  W.arms = (w, l, r) => { w.armL = l; w.armR = r }
  W.carry = (w, k) => { if (w.cargo) W.drop(w.cargo); w.cargo = k ? W.take(k) : null; w.cargoK = k }
  W.hear = (w, on = true) => { w.hearing = on }

  W.ring = (n, on = true) => { if (on) W.calls[n] ??= { t: 0, a: 0, on: true }; if (W.calls[n]) W.calls[n].on = on }
  W.unring = () => { for (const n in W.calls) W.calls[n].on = false }

  const step = (w, dt) => {
    if (w.trail) {
      const left = w.trail.len - w.s, v = Math.min(w.top_, Math.sqrt(2 * 2.1 * Math.max(0, left)) + .10)
      w.speed += clamp(v - w.speed, -4 * dt, 2.6 * dt)
      const ds = w.speed * dt
      w.s += ds
      const p = along(w.trail, w.s), q = along(w.trail, w.s + .22)
      if (Math.hypot(q[0] - p[0], q[1] - p[1]) > .02) w.face = Math.atan2(q[0] - p[0], -(q[1] - p[1]))
      w.at = p
      w.stride += (clamp(.10 + .145 * w.speed, 0, .32) * clamp(w.speed / .5) - w.stride) * (1 - Math.exp(-dt * 9))
      w.u = (w.u + ds / Math.max(.25, 3.57 * w.stride)) % 1
      if (w.s >= w.trail.len - .012) { const f = w.then; w.trail = null; w.then = null; w.speed = 0; if (w.end !== null) w.face = w.end; w.ribbon = null; f?.() }
    } else { w.stride *= Math.exp(-dt * 10); w.speed = 0; if (w.stride > .01) w.u = (w.u + dt * .5) % 1 }
    const d = ((w.face ?? w.yaw) - w.yaw + Math.PI * 3) % TAU - Math.PI
    w.yaw += d * (1 - Math.exp(-dt * 8))
    w.want.lean = w.trail ? .045 + .03 * w.speed : w.bow ?? .0
    w.want.head = w.hearing ? [.10, .10, .16] : w.look ?? (w.trail ? [0, .04, 0] : [.12 * Math.sin(w.sway * .31), .05, 0])
    const go = clamp(w.stride / .2), sw = Math.sin(TAU * w.u) * .15 * go
    w.arm(0, w.cargo ? (w.cargoK === 'stack' ? 'carry' : 'tray') : w.armL ?? (w.trail ? 'hang' : 'back'))
    w.arm(1, w.hearing ? 'ear' : w.cargoK === 'stack' && w.cargo ? 'carry' : w.armR ?? (w.trail || w.cargo ? 'hang' : 'back'))
    w.arms[0].off = w.arms[0].n === 'hang' ? [0, -sw - .02 * go, Math.abs(sw) * .25] : [0, 0, .004 * Math.sin(w.sway * 2)]
    w.arms[1].off = w.arms[1].n === 'hang' ? [0, sw - .02 * go, Math.abs(sw) * .25] : [0, 0, 0]
    w.sway += dt
    w.ease(dt); w.stand(dt)
    if (w.cargo) { const st = w.cargoK === 'stack', p = st ? w.place([0, -.375, .190]) : w.place(V3.add(w.w0, [0, 0, 1], .034)); W.put(w.cargo, p, w.yaw) }
  }
  const sit = (g, dt) => {
    g.mood += dt
    const m = g.mood, o = g.act
    g.want.head = o ? o.head : [.34 * Math.sin(m * .23 + g.seat) * Math.sin(m * .11), .13 + .06 * Math.sin(m * .5), .04 * Math.sin(m * .37)]
    g.want.twist = o ? 0 : .07 * Math.sin(m * .17); g.want.lean = (o?.lean ?? .03) + .012 * Math.sin(m * .8)
    if (o) { g.arm(0, o.l); g.arm(1, o.r); g.arms[1].off = o.off?.(g, m) ?? [0, 0, 0]; g.arms[0].off = [0, 0, 0] } else {
      g.bite -= dt
      if (g.bite < 0) g.bite = 4 + Math.random() * 9
      g.arm(0, 'sit'); g.arm(1, g.bite < 1.15 ? 'mouth' : 'spoon'); g.arms[1].rate = 6; g.arms[1].off = g.bite > 1.15 && g.bite < 2.2 ? [0, -.03, -.045] : [0, 0, 0]
      if (g.bite < 1.15) g.want.head = [g.want.head[0] * .3, .20, 0]
    }
    g.ease(dt); g.seat_()
    if (g.phone) {
      const c = g.kid ? .7 : 1, z = V3.norm([0, .62, .78]), y = V3.norm([0, -.78, .62]), x = V3.cross(y, z)
      under(S.bone, g.j + TORSO * 12, g.phone.j, x, y, z, [.028, -.335 * c, .300 * c], 1)
    }
  }
  Person.prototype.seat_ = Person.prototype.seat
  /** Гость с телефоном: держит, нажимает */
  W.phone = (n, seat, on = true) => { const g = W.seats[n]?.[seat]; if (!g) return; if (on) { g.act = { l: 'phone', r: 'tap', head: [0, .42, 0], lean: .07, off: (q, m) => q.tapping > 0 ? [0, -.012, -.012 - .016 * Math.abs(Math.sin(m * 9))] : [0, .02, .03] }; g.phone ??= W.take('phone') } else { g.act = null; if (g.phone) W.drop(g.phone); g.phone = null } return g }

  W.update = (dt) => {
    dt = Math.min(dt, .05) * W.slow; W.t += dt
    for (let i = 0; i < W.timers.length; i++) { const o = W.timers[i]; if (W.t >= o.at) { W.timers.splice(i--, 1); o.f() } }
    for (const g of W.guests) { if (g.tapping > 0) g.tapping -= dt; sit(g, dt) }
    for (const c of W.cooks) { const m = (c.sway += dt); c.want.head = [.16 * Math.sin(m * .4), .26, 0]; c.want.lean = .07; c.arms[1].off = [.0, .012 * Math.sin(m * 9), Math.abs(Math.sin(m * 9)) * .035]; c.arms[1].rate = 16; c.ease(dt); c.stand(dt) }
    for (const w of W.waiters) step(w, dt)
    S.feet = W.waiters.map((w) => [w.at[0], w.at[1], .42, .26])
    S.calls = []
    for (const n in W.calls) { const c = W.calls[n]; c.t += dt * .62; c.a += ((c.on ? 1 : 0) - c.a) * (1 - Math.exp(-dt * 7)); if (!c.on && c.a < .01) { delete W.calls[n]; continue } S.calls.push([TABLES[n][0], TABLES[n][1], c.t, c.a]) }
    S.paths = []
    for (const w of W.waiters) if (w.trail && w.line) { w.ribbon ??= ribbonOf(w.trail); S.paths.push({ v: w.ribbon, c: [0, .867, .694, 1], from: w.s + .25, to: w.trail.len, shift: W.t * .0 }) }
  }
  W.fire = fire
  return W
}
