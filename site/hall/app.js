/* Показ: камера, шаги, кто кого зовёт, телефон гостя, кухня, очередь, звук */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)], root = document.documentElement
const uz = () => root.lang === 'uz' ? 1 : 0, t = (k, v = {}) => TXT[k][uz()].replace(/\{(\w+)\}/g, (_, n) => v[n] ?? ''), name = (i) => t('w' + i)
const html = (k, v) => t(k, v).replace(/(\d) /g, '$1\u00a0'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = matchMedia('(pointer: coarse)').matches
const q0 = new URLSearchParams(location.search), LAST = 7
let S, W, step = -1, tick = 0, ready = false

/* ------------------------------------------------ звук */
const Snd = (() => {
  let ctx, master, room, low, duck, voice, on = true, free = 0, src = null
  const buf = {}
  const get = async (k, url) => { if (buf[k]) return buf[k]; const b = await (await fetch(url)).arrayBuffer(); buf[k] = await new Promise((ok, no) => ctx.decodeAudioData(b, ok, no)); return buf[k] }
  const api = {
    get on() { return on },
    unlock() {
      if (ctx) { if (ctx.state !== 'running') ctx.resume(); return }
      const C = window.AudioContext || window.webkitAudioContext
      if (!C) return
      ctx = new C(); if (navigator.audioSession) navigator.audioSession.type = 'playback'
      master = ctx.createGain(); master.gain.value = on ? 1 : 0; const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 8; const out = ctx.createGain(); out.gain.value = .86; master.connect(lim).connect(out).connect(ctx.destination)
      room = ctx.createGain(); room.gain.value = 0; low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 6000; duck = ctx.createGain(); room.connect(low).connect(duck).connect(master)
      voice = ctx.createGain(); voice.gain.value = 1.5; voice.connect(master); ctx.resume()
      get('room', AUDIO.room).then((b) => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; s.connect(room); s.start(0, .1); room.gain.linearRampToValueAtTime(.55, ctx.currentTime + 3) }).catch(() => {})
      get(uz() ? 'uz' : 'ru', AUDIO[uz() ? 'uz' : 'ru']).catch(() => {})
    },
    mute(v) { on = v; if (ctx) master.gain.setTargetAtTime(v ? 1 : 0, ctx.currentTime, .05) },
    sleep(v) { if (ctx) v ? ctx.suspend() : ctx.resume() },
    near(v) { if (ctx) { low.frequency.setTargetAtTime(v ? 380 : 6000, ctx.currentTime, .25); room.gain.setTargetAtTime(v ? .34 : .55, ctx.currentTime, .25) } },
    blip(f, at = 0, d = .11, g = .10) { if (!ctx) return; const T = ctx.currentTime + at, o = ctx.createOscillator(), h = ctx.createOscillator(), a = ctx.createGain(), b = ctx.createGain(); o.frequency.value = f; h.frequency.value = f * 2; b.gain.value = .18; o.connect(a); h.connect(b).connect(a); a.gain.setValueAtTime(0, T); a.gain.linearRampToValueAtTime(g, T + .018); a.gain.setValueAtTime(g, T + d - .05); a.gain.linearRampToValueAtTime(0, T + d); a.connect(voice); o.start(T); h.start(T); o.stop(T + d + .02); h.stop(T + d + .02) },
    signal(kitchen) { const [a, b] = kitchen ? [392, 392] : [440, 587]; api.blip(a); api.blip(b, .13) },
    tap() { if (!ctx) return; const T = ctx.currentTime, n = ctx.sampleRate * .05 | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / n * 9); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = 950; f.Q.value = 1.2; g.gain.value = .5; s.connect(f).connect(g).connect(voice); s.start(T) },
    /** Слова по кускам; возвращает длину в секундах даже без звука */
    say(parts) {
      const k = uz() ? 'uz' : 'ru', ix = VOICE[k]
      let d = .34
      const at = parts.map((p) => { const o = [d, ...ix[p]]; d += ix[p][1] + .13; return o })
      // пока зовут, зал звучит тише
      if (ctx) { const T = ctx.currentTime, g = duck.gain; g.cancelScheduledValues(T); g.setTargetAtTime(.3, T, .07); g.setTargetAtTime(1, T + d + .1, .4) }
      if (ctx && ctx.state === 'running') get(k, AUDIO[k]).then((b) => { if (src) src.forEach((s) => { try { s.stop() } catch {} }); const T = ctx.currentTime; src = at.map(([w, o, l]) => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(voice); s.start(T + Math.max(0, w - .34), Math.max(0, o - .02 + SHIFT), l + .06); return s }) }).catch(() => {})
      return d
    },
  }
  return api
})()
const SHIFT = 0

/* ------------------------------------------------ камера: план задан в метрах, а место на экране берётся из вёрстки */
const FOV = 19 * Math.PI / 180, RAD = Math.PI / 180
const cam = { at: [0, .2, .5], az: 52, el: 40, d: 70, ox: .2, oy: 0 }, orbit = { az: 0, el: 0, z: 1, vaz: 0, vel: 0 }
let flight = null, area = { x0: 0, x1: 1, y0: 0, y1: 1 }
const portrait = () => innerWidth / innerHeight <= 1.05
const low = () => innerHeight < 520 && !portrait()
/** Где на экране свободно для зала: считаем по вёрстке без сдвигов появления */
function measure() {
  const w = innerWidth, h = innerHeight, d = $('.dev.is-on'), right = $('.txt').offsetLeft + $('.txt').offsetWidth, dev = d && d.offsetWidth ? { x: d.offsetLeft, y: d.offsetTop - (low() ? 0 : d.offsetHeight / 2) } : null
  if (portrait()) area = { x0: .01, x1: .99, y0: (step === 6 ? 104 : 52) / h, y1: Math.max(.26, ($('.dock').offsetTop + 10) / h) }
  else if (low()) area = { x0: step % 6 ? (right + 10) / w : .335, x1: .99, y0: .06, y1: dev ? Math.max(.5, (dev.y - 4) / h) : .9 }
  else area = { x0: [.285, 0, 0, 0, 0, 0, clamp((w / h - 1.7) * .22, .03, .1), .5][step] || clamp((right + 24) / w, .2, .5), x1: dev ? (dev.x - 6) / w : 1, y0: step ? .05 : 0, y1: step ? .93 : .89 }
}
function aim(shot) {
  const s = typeof shot === 'function' ? shot() : shot, k = 2 * Math.tan(FOV / 2), asp = innerWidth / innerHeight, aw = area.x1 - area.x0, ah = area.y1 - area.y0
  return { at: s.at, az: s.az, el: s.el, d: Math.max(s.w / (k * asp * aw), (s.h ?? s.w * .5) / (k * ah)), ox: area.x0 + area.x1 - 1, oy: 1 - area.y0 - area.y1 }
}
function fly(shot, sec = 1.9) { flight = { shot, from: { ...cam, at: [...cam.at] }, t: 0, sec: calm ? .01 : sec }; orbit.back = true }
function moveCam(dt) {
  if (flight) {
    flight.t = Math.min(1, flight.t + dt / flight.sec)
    const a = aim(flight.shot), f = flight.from, u = flight.t, e = u < 1 ? (u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2) : 1
    if (u < 1) { cam.at = V3.mix(f.at, a.at, e); for (const k of ['az', 'el', 'ox', 'oy']) cam[k] = mix(f[k], a[k], e); cam.d = Math.exp(mix(Math.log(f.d), Math.log(a.d), e)) } else {
      const q = 1 - Math.exp(-dt * 7)
      cam.at = V3.mix(cam.at, a.at, q); for (const k of ['az', 'el', 'ox', 'oy', 'd']) cam[k] += (a[k] - cam[k]) * q
    }
  }
  if (orbit.back) { const q = Math.exp(-dt * 3.2); orbit.az *= q; orbit.el *= q; orbit.z = 1 + (orbit.z - 1) * q; if (Math.abs(orbit.az) + Math.abs(orbit.el) + Math.abs(orbit.z - 1) < .01) orbit.back = false } else if (!orbit.held) { orbit.az += orbit.vaz * dt; orbit.el += orbit.vel * dt; const q = Math.exp(-dt * 4.5); orbit.vaz *= q; orbit.vel *= q }
  const az = clamp(cam.az + orbit.az + (flight?.sway && !calm ? 5 * Math.sin(tick * .11) : 0), -80, 112), el = clamp(cam.el + orbit.el, 5, 78), d = cam.d * orbit.z, a = az * RAD, b = el * RAD
  orbit.az = clamp(orbit.az, -80 - cam.az, 112 - cam.az); orbit.el = clamp(orbit.el, 5 - cam.el, 78 - cam.el)
  return S.camera({ eye: V3.add(cam.at, [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)], d), at: cam.at, fov: FOV, ox: cam.ox, oy: cam.oy, near: Math.max(.12, d - 15), far: d + 34 })
}
const HALL = { at: [0, .25, .55], az: 34, el: 33, w: 18.6, h: 12.6 }

/* ------------------------------------------------ кто кого зовёт */
const D = { q: [0, 1, 2, 3], wait: [], live: {}, log: [], seq: 0, rush: false, nextCall: 0, fx: [] }
const hooks = new Set(), emit = (k, c) => hooks.forEach((f) => f(k, c))
const words = (c) => c.kind === 'kitchen' ? ['kitchenm', `t${c.n}m`, 'readym'] : [`t${c.n}f`, c.kind + 'f'], line = (c) => html('v' + c.kind, { n: c.n })
function request(n, kind = 'call', o = {}) {
  if (D.live[n]) return null
  const c = D.live[n] = { id: ++D.seq, n, kind, t: 0, state: 'wait', w: null, silent: o.silent ?? [], who: o.who, tries: 0, ...o }
  if (kind !== 'kitchen') W.ring(n)
  emit('call', c); assign(c)
  return c
}
const isFree = (w) => w.state === 'free' && !w.held
function assign(c) {
  const w = c.who !== undefined && !c.tries ? W.waiters[c.who] : D.q.map((i) => W.waiters[i]).find(isFree)
  if (!w) { if (!D.wait.includes(c)) D.wait.push(c); emit('queue', c); return }
  c.w = w; c.state = 'ring'; c.tries++; w.state = 'hear'; w.call = c; w.silent = c.silent.includes(c.tries)
  W.stop(w); w.armL = w.armR = null; w.bow = 0; w.face = undefined
  emit('hear', c)
  const quiet = c.mute || (busyVoice > W.t + .2 && step === 6)
  if (!quiet) Snd.signal(kind(c)); const len = quiet ? 1.9 : Snd.say(words(c))
  if (!quiet) busyVoice = W.t + len
  c.say = W.t + .30; c.end = W.t + len
  if (w.silent) { W.after(len + 2.6, () => { w.state = 'free'; w.call = null; w.silent = false; D.q = [...D.q.filter((i) => i !== w.i), w.i]; c.state = 'wait'; emit('miss', c); W.after(.5, () => assign(c)) }); return }
  W.after(len - .28, () => W.hear(w))
  W.after(len + .32, () => { Snd.tap(); c.state = 'go'; c.took = c.t; D.q = [...D.q.filter((i) => i !== w.i), w.i]; w.jobs++; D.log.push(c); emit('go', c) })
  W.after(len + .72, () => { W.hear(w, false); w.line = true; w.state = 'go'; c.kind === 'kitchen' ? carry(c) : W.toTable(w, c.n, () => here(c), { speed: c.speed ?? 1.6 }) })
}
const kind = (c) => c.kind === 'kitchen'
let busyVoice = 0
function carry(c) {
  const w = c.w, near = [0, 1, 2].reduce((a, b) => Math.abs(PICK[b][0] - w.at[0]) < Math.abs(PICK[a][0] - w.at[0]) ? b : a, 0)
  W.toPass(w, c.pass ?? near, () => { w.bow = .16; w.armL = 'give'; W.after(.55, () => { w.armL = null; w.bow = 0; if (c.onPass) { W.drop(c.onPass); c.onPass = null } W.carry(w, 'tray'); emit('took', c) }); W.after(1.0, () => W.toTable(w, c.n, () => here(c), { speed: c.speed ?? 1.45 })) }, { speed: 1.4 })
}
function here(c) {
  const w = c.w
  w.line = false; c.state = 'here'; W.ring(c.n, false); emit('here', c)
  if (kind(c)) {
    w.bow = .20; w.look = [-.1, .25, 0]
    W.after(.7, () => { W.carry(w, null); w.armL = 'give'; serve(c.n, c.dishes ?? ['dish', 'dish', 'salad']) })
    W.after(1.7, () => { w.armL = null; w.bow = 0 })
  } else { w.armL = w.armR = 'front'; w.bow = .12; w.look = [0, .28, 0] }
  W.after(c.stay ?? (kind(c) ? 2.3 : 3.2), () => done(c))
}
function done(c) {
  const w = c.w
  w.armL = w.armR = w.look = null; w.bow = 0; w.state = 'free'; w.call = null; c.state = 'done'; delete D.live[c.n]; emit('done', c)
  const n = D.wait.shift()
  if (n) assign(n); else if (!w.held) W.toHome(w, null)
}
/** Еда появляется на столе перед гостями */
function serve(n, list) {
  const [x, y] = TABLES[n], seats = (W.seats[n] ?? []).map((g, i) => g && i).filter((i) => i !== undefined && i !== null)
  list.forEach((k, i) => { const o = W.take(k), s = SEATS[seats[i % seats.length] ?? i], p = k === 'salad' ? [x + .04, y + .06] : [x + s[0], y + Math.sign(s[1]) * .205]; D.fx.push({ o, t: -.10 * i, p: [...p, TOP + .002], n }) })
}
function clearFood(n) { D.fx = D.fx.filter((f) => { if (n === undefined || f.n === n) { W.drop(f.o); return false } return true }) }
function reset() {
  W.cancel(); D.wait = []; D.live = {}; D.rush = false; D.nextCall = 0; busyVoice = 0; W.unring(); clearFood()
  for (const w of W.waiters) { const was = w.state !== 'free' || w.cargo; W.carry(w, null); W.hear(w, false); Object.assign(w, { state: 'free', call: null, held: false, line: false, armL: null, armR: null, look: null, bow: 0, silent: false, life: 2 + Math.random() * 6 }); w.then = null; if (!w.trail && (was || Math.hypot(w.at[0] - w.home[0], w.at[1] - w.home[1]) > .4)) W.toHome(w, null) }
  W.guests.forEach((g) => { if (g.phone) W.phone(g.table, g.seat, false) }); drop.forEach((o) => W.drop(o)); drop.length = 0
}
const drop = []
/** Остальные на местах: перед крупным планом никто не проходит */
const settle = (but) => W.waiters.forEach((w) => { if (w !== but && w.state === 'free') { W.stop(w); W.place(w, w.home, 0); w.armL = w.armR = w.look = null; w.bow = 0 } })
/** Мелкие дела свободных, чтобы зал жил */
function life(dt) {
  if (step > 1 && step < 5) return
  for (const w of W.waiters) {
    if (!isFree(w) || w.trail || calm) continue
    if ((w.life = (w.life ?? 4) - dt) > 0) continue
    w.life = 7 + Math.random() * 9
    if (Math.hypot(w.at[0] - w.home[0], w.at[1] - w.home[1]) > .4) { W.toHome(w, null); continue }
    if (W.waiters.filter((v) => v.trail || v.state !== 'free').length > 1) continue
    const free = Object.keys(W.seats).map(Number).filter((n) => !D.live[n] && ![14, 16].includes(n) && !W.waiters.some((v) => v.dest === n)), n = free[Math.random() * free.length | 0]
    w.dest = n
    W.toTable(w, n, () => { w.armL = w.armR = 'front'; w.bow = .1; w.look = [0, .25, 0]; W.after(2.2 + Math.random() * 2, () => { if (!isFree(w)) return; w.armL = w.armR = w.look = null; w.bow = 0; w.dest = null; W.toHome(w, null) }) }, { speed: 1.15 })
  }
}

/* ------------------------------------------------ подписи над залом */
const pins = {}, tags = [], says = []
function overlay(c) {
  const box = $('#pins'), at = (el, p, dx = 0, dy = 0) => { const q = S.project(c, p); el.style.transform = `translate3d(${(q[0] + dx).toFixed(1)}px,${(q[1] + dy).toFixed(1)}px,0)`; return q }
  // стол зовёт
  const put = []
  for (const n in D.live) { const k = D.live[n]; if (!kind(k) && !pins[n] && ['wait', 'ring'].includes(k.state)) { const e = document.createElement('div'); e.className = 'pin'; e.innerHTML = `<b>${n}</b><i></i>`; box.append(e); pins[n] = { e, k } } }
  for (const n in pins) { const { e, k } = pins[n], off = !['wait', 'ring'].includes(k.state) || D.live[n] !== k; { const p = [TABLES[n][0], TABLES[n][1], 1.62], q = S.project(c, p), x = portrait() ? clamp(q[0], 46, S.w - 46) : q[0]; at(e, p, x - q[0]); if (!off) put.push({ x, y: q[1], z: 76, h: 31 }) } const s = Math.floor(k.t); if (e.dataset.s !== String(s)) { e.dataset.s = s; $('i', e).textContent = `${s / 60 | 0}:${String(s % 60).padStart(2, '0')}` } if (off && !e.dataset.off) { e.dataset.off = 1; e.classList.add('is-off'); setTimeout(() => e.remove(), 300); delete pins[n] } }
  // имена: если рядом тесно, одно поднимается над другим
  W.waiters.forEach((w, i) => {
    const el = tags[i] ??= Object.assign(document.createElement('div'), { className: 'tag', dy: 0 }), mute = w.silent && w.state === 'hear' && W.t > w.call.end, p = V3.add(w.top(), [0, 0, .07]), q = S.project(c, p)
    const want = (showTags === i || (showTags === true && (step !== 6 || w.state !== 'free'))) && (portrait() || q[0] < area.x1 * S.w - 20)
    if (!el.parentNode) box.append(el)
    const txt = mute ? `${name(i)} ${t('silent')}` : name(i), key = want + txt + (w.state !== 'free')
    if (el.dataset.k !== key) { el.dataset.k = key; el.textContent = txt; if (want && !el.classList.contains('is-on')) el.dy = NaN; el.classList.toggle('is-on', want); el.classList.toggle('is-busy', w.state !== 'free'); el.z = el.offsetWidth }
    if (!want) { el.dy = 0; at(el, p); return }
    let y = q[1]
    for (let k = 0; k < 3; k++) for (const r of put) if (Math.abs(q[0] - r.x) < (el.z + r.z) / 2 + 4 && y > r.y - r.h - 2 && y - 29 < r.y + 2) y = r.y - r.h - 3
    put.push({ x: q[0], y, z: el.z, h: 29 }); el.dy = el.dy === el.dy ? el.dy + (y - q[1] - el.dy) * .2 : y - q[1]; at(el, p, 0, el.dy)
  })
  // слова у уха
  for (const n in D.live) { const k = D.live[n]; if (k.state === 'ring' && W.t > k.say - .25 && !says.some((s) => s.k === k && s.try === k.tries)) { const e = document.createElement('div'); e.className = 'say' + (kind(k) ? ' say--k' : ''); e.innerHTML = `<span class="wave"><i></i><i></i><i></i><i></i></span><span>${line(k)}</span>`; box.append(e); let p = null; if (near) { p = document.createElement('div'); p.className = 'ping'; p.innerHTML = '<i></i><i></i><i></i>'; box.append(p) } says.push({ e, k, try: k.tries, w: k.w, p }) } }
  for (let i = says.length - 1; i >= 0; i--) { const s = says[i], off = s.k.state !== 'ring' || s.k.tries !== s.try || D.live[s.k.n] !== s.k; { const p = V3.add(s.w.top(), [0, 0, .07]), q = S.project(c, p), a = Math.max(area.x0, .004) * S.w + (s.z ??= s.e.offsetWidth / 2) + 6, b = area.x1 * S.w - s.z - 10, x = clamp(q[0], Math.min(a, b), b), h = near ? 54 : 42; let y = q[1] + (near ? 0 : showTags === true ? -38 : -2); for (let k = 0; k < 3; k++) for (const r of put) if (Math.abs(x - r.x) < s.z + r.z / 2 + 4 && y > r.y - r.h - 4 && y - h < r.y + 4) y = r.y - r.h - 6; y = Math.max(y, h + (portrait() ? 58 : 8)); s.dy = s.dy === undefined ? y - q[1] : s.dy + (y - q[1] - s.dy) * .25; at(s.e, p, x - q[0], s.dy); put.push({ x, y, z: s.z * 2, h }) } if (s.p) at(s.p, s.w.ear()); s.e.classList.toggle('say--near', near); s.e.classList.toggle('is-quiet', W.t > s.k.end); s.p?.classList.toggle('is-quiet', W.t > s.k.end); if (off) { s.e.classList.add('is-off'); const e = s.e; s.p?.remove(); setTimeout(() => e.remove(), 300); says.splice(i, 1) } }
  const c14 = D.live[14]
  if (step === 1) { const s = c14 ? Math.floor(c14.state === 'here' ? c14.end_ ??= c14.t : c14.t) : 0, x = `0:${String(s).padStart(2, '0')}`; if ($('#w14').textContent !== x) $('#w14').textContent = x; $('#wait').classList.toggle('is-quiet', c14?.state === 'here') }
  // телефон в кармане
  if (buzz) { const w = buzz.w; p = buzz.hand ? w.place([0, -.34, .34]) : [w.at[0], w.at[1], .74], q = S.project(c, p), z = (buzz.z ??= buzz.e.offsetWidth) + 10; at(buzz.e, p, q[0] + 30 + z > S.w ? Math.max(8 - q[0], -20 - z) : 30, q[0] + 30 + z > S.w ? 30 : 0) }
}
let showTags = false, near = false, buzz = null
const pocket = (w, hand) => { buzz?.e.remove(); buzz = null; if (w) { const e = document.createElement('div'); e.className = 'buzz'; e.innerHTML = `<svg viewBox="0 0 24 24"><rect x="7" y="3" width="10" height="18" rx="2.5"/><path d="M3.5 9v6M20.5 9v6"/></svg><span>${t('phone')}</span>`; e.classList.toggle('is-quiet', !!hand); $('#pins').append(e); buzz = { e, w, hand } } }

/* ------------------------------------------------ экран на стене кухни */
const wall = Object.assign(document.createElement('canvas'), { width: 1024, height: 626 })
const ORDERS = [[16, [['choy', 2], ['achi', 1]], 6], [9, [['sam', 3], ['choyq', 1]], 4], [5, [['somsa', 4]], 2]]
function drawWall(state) {
  const x = wall.getContext('2d'); x.fillStyle = '#0c0e10'; x.fillRect(0, 0, 1024, 626); x.fillStyle = '#fff'; x.font = '700 44px Onest, sans-serif'; x.fillText(t('orders'), 40, 74)
  ORDERS.forEach(([n, l, m], i) => { const X = 40 + i * 322, hot = !i && state; x.fillStyle = hot ? '#00ddb1' : '#1d2125'; x.beginPath(); x.roundRect ? x.roundRect(X, 112, 300, 470, 26) : x.rect(X, 112, 300, 470); x.fill(); x.fillStyle = hot ? '#000' : '#fff'; x.font = '700 54px Onest, sans-serif'; x.fillText(t('tabN', { n }), X + 26, 186); x.font = '500 27px Onest, sans-serif'; l.forEach(([k, q], j) => { x.fillText(`${q}`, X + 26, 256 + j * 78); const w = t(k).split(' '); w.forEach((s, z) => x.fillText(s, X + 62, 256 + j * 78 + z * 31)) }) })
  S.updateScreen(wall)
}

/* ------------------------------------------------ шаги */
const dev = (id) => { $$('.dev').forEach((e) => e.classList.toggle('is-on', e.id === id)); root.dataset.dev = id || '' }
const phone = (s, v = {}) => { const e = $('#phone'); e.dataset.s = s; if (v.w !== undefined) { e.dataset.w = v.w; $('#pw').textContent = t(s === 'here' ? 'here' : 'goes', { w: name(v.w) }) } }
const kitchen = (s, w) => { const e = $('#kit'); e.dataset.s = s; if (w !== undefined) { e.dataset.w = w; $('#kw').textContent = t('took', { w: name(w) }) } drawWall(s !== 'idle' && s !== 'done') }
let autoT = 0, autoF = null
const auto = (sec, f) => { autoT = sec; autoF = f }
const P14 = { at: [0, -4.75, .85], az: 24, el: 20, w: 3.5, h: 2.6 }, clearStep = []
const STEPS = [
  { shot: () => ({ ...HALL, w: portrait() ? 17 : 19.1 }), sway: true, enter() { dev(''); auto(2.5, () => { const n = [5, 10, 3, 8][D.seq % 4]; request(n, ['call', 'water', 'call', 'bill'][D.seq % 4], { mute: true }); auto(8, autoF) }) } },
  { enter() {
    dev('')
    const w = W.waiters[0], g = W.phone(14, 0)
    w.held = true; w.state = 'busy'; W.place(w, [-1.9, 2.42], Math.PI / 2); W.carry(w, 'stack'); g.tapping = 2
    fly(() => { const k = smooth((1.2 - w.at[1]) / 5) * .55; return { at: [mix(w.at[0], .75, k), mix(w.at[1], -4.85, k), .92], az: 21, el: 15, w: 4.9, h: 3.2 } }, 2.2)
    W.after(.9, () => { D.live[14] = { id: ++D.seq, n: 14, kind: 'call', t: 0, state: 'wait', tries: 9 }; W.ring(14); pocket(w) })
    W.toTable(w, 15, () => {
      w.armL = w.armR = 'give'; w.bow = .14; w.look = [0, .3, 0]
      W.after(.5, () => { W.carry(w, null); const o = W.take('stack'); W.put(o, [2.36, -4.85, TOP + .003], .4); drop.push(o) })
      W.after(1.5, () => { pocket(null); w.face = .1; w.armL = 'phone'; w.armR = 'tap'; w.bow = .05; w.look = [0, .42, 0]; w.phone = W.take('phone'); pocket(w, true) })
      W.after(4.4, () => { pocket(null); w.armL = w.armR = w.look = null; w.bow = 0; if (w.phone) W.drop(w.phone); w.phone = null; W.toTable(w, 14, () => { const c = D.live[14]; if (c) { c.state = 'here'; W.ring(14, false); W.phone(14, 0, false); w.armL = w.armR = 'front'; w.look = [0, .28, 0]; w.bow = .12 } }, { speed: 1.5 }) })
    }, { speed: 1.35 })
  } },
  { enter() {
    dev('phone'); phone('menu')
    const w = W.waiters[0]
    w.held = true; if (Math.hypot(w.at[0] + 1.36, w.at[1] + .6) > .6) W.place(w, [-1.36, -.6], .74); else w.face = .74
    const g = W.phone(14, 0); g.tapping = 0; showTags = false
    fly(P14, 2)
    const press = () => {
      if (step !== 2) return
      const old = D.live[14]; if (old) { if (old.state !== 'here') return; w.armL = w.armR = w.look = null; w.bow = 0; w.state = 'free'; w.call = null; delete D.live[14] }
      auto(0); root.classList.add('is-done'); flag(false); clearFood(14); W.phone(14, 0); g.tapping = .7; phone('calling'); W.stop(w); W.place(w, [-1.36, -.6], .74); w.held = true
      settle(w); fly(() => { const e = w.ear(); return { at: [e[0] + .07, e[1], e[2] + .07], az: -3, el: 9, w: 1.5, h: 1.25 } }, 1.9); near = true; Snd.near(true)
      W.after(1.75, () => { w.held = false; request(14, 'call', { who: 0, stay: 1e9, speed: 1.35 }) })
    }
    this.press = press; auto(7, press)
    const f = (k, c) => {
      if (c.n !== 14) return
      if (k === 'go') { phone('goes', { w: c.w.i }); W.after(.75, () => { near = false; Snd.near(false); showTags = 0; fly(() => ({ at: [w.at[0] * .6, mix(w.at[1], -4.75, .45), .8], az: 22, el: 24, w: 6.4, h: 4.6 }), 2.2) }) }
      if (k === 'here') { phone('here', { w: c.w.i }); W.phone(14, 0, false); flag(true) }
    }
    hooks.add(f); clearStep.push(() => hooks.delete(f))
  } },
  { enter() {
    dev('kit'); kitchen('idle')
    let again_ = false
    const w = W.waiters[1], spot = [-4.20, 2.28], ready_ = () => Math.hypot(w.at[0] - spot[0], w.at[1] - spot[1]) < .5
    w.held = true; if (!ready_()) W.place(w, spot, .5); else { W.stop(w); w.face = .5 }
    fly({ at: [-3.9, 3.2, 1.12], az: 14, el: 13, w: 4.7, h: 3.1 }, 2.1)
    const press = () => {
      if (step !== 3) return
      // ещё стоит у стола: даём договорить и сразу начинаем заново
      if (D.live[16]) { if (D.live[16].state === 'here' && !again_) { again_ = true; flag(false); const f = () => D.live[16] ? W.after(.15, f) : press(); f() } return }
      again_ = false
      auto(0); root.classList.add('is-done'); flag(false); clearFood(16); showTags = false; kitchen('calling'); w.held = true
      const o = W.take('tray'); W.put(o, [-4.15, 3.42, .985], .3)
      if (!ready_()) W.place(w, spot, .74); else { W.stop(w); w.face = .74 }
      settle(w); fly(() => { const e = w.ear(); return { at: [e[0] + .07, e[1], e[2] + .07], az: -4, el: 8, w: 1.75, h: 1.3 } }, 1.7); near = true; Snd.near(true)
      W.after(1.5, () => { w.held = false; request(16, 'kitchen', { who: 1, onPass: o, pass: 1, stay: 2.4, speed: 1.7 }) })
    }
    this.press = press; auto(7, press)
    const f = (k, c) => {
      if (c.n !== 16) return
      if (k === 'go') { kitchen('took', c.w.i); W.after(.7, () => { near = false; Snd.near(false); showTags = 1; fly({ at: [-4.0, 3.0, 1.02], az: 3, el: 13, w: 3.3, h: 2.5 }, 1.5) }) }
      if (k === 'took') fly(() => ({ at: [mix(w.at[0], 4.9, .2), mix(w.at[1], -4.6, .2), .85], az: 27, el: 21, w: 5.8, h: 4.4 }), 2.4)
      if (k === 'here') { kitchen('done'); flag(true); fly({ at: [5.0, -4.75, .8], az: 18, el: 24, w: 3.7, h: 2.8 }, 1.8) }
    }
    hooks.add(f); clearStep.push(() => hooks.delete(f))
  } },
  { shot: () => (portrait() ? { at: [-4.1, 1.75, 1.6], az: 7, el: 19, w: 5.6, h: 4.4 } : { at: [-4.05, 1.75, .78], az: 9, el: 19, w: 5.0, h: 3.5 }), enter() {
    dev('queue'); showTags = true; settle(); queue(true)
    const list = [[8, 'call'], [5, 'call', { silent: [1] }], [3, 'water'], [7, 'call'], [9, 'bill'], [13, 'call']]
    let i = 0
    const more = () => { if (step !== 4) return; for (let k = 0; k < list.length; k++) { const [n, kd, o] = list[i++ % list.length]; if (!D.live[n]) { request(n, kd, { ...o, stay: 2.4, speed: 1.9 }); break } } }
    this.press = more; auto(2.4, () => { more(); auto(i === 1 ? 5.2 : i < 4 ? 8.6 : 11, autoF) })
    const f = () => queue(); hooks.add(f); clearStep.push(() => hooks.delete(f))
  } },
  { shot: () => ({ ...P14, w: 3.3, az: 20 }), enter() {
    dev('phone'); rev('cooking')
    const g = W.phone(14, 0); g.tapping = 1.2
    auto(5.5, () => { if (!root.classList.contains('is-done')) rev('ate') })
  } },
  { shot: () => ({ ...HALL, at: [0, .2, .4], w: portrait() ? 16.6 : 18.2, h: portrait() ? 9 : 12 }), enter() {
    dev('owner'); showTags = true; D.log = []; W.waiters.forEach((w) => { w.jobs = 0 }); owner()
    const f = () => owner(); hooks.add(f); clearStep.push(() => hooks.delete(f))
  } },
  { shot: () => portrait() ? { at: [2.75, 5.9, 2.35], az: 6, el: 4, w: 6.2, h: 3.4 } : { at: [2.75, 5.6, 2.05], az: 9, el: 5, w: 6.4, h: 4.6 }, enter() { dev('') } },
]
const flag = (v) => root.classList.toggle('is-after', v)
function rev(s, hand) { phone(s); $$('#phone [data-rev]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.rev === s)); if (hand) root.classList.add('is-done'); clearFood(14); if (s === 'ate') serve(14, ['dish', 'dish', 'salad']) }
function go(n, first) {
  n = clamp(n, 0, LAST)
  if (n === step || !ready) return
  clearStep.splice(0).forEach((f) => f()); auto(0); pocket(null); near = false; Snd.near(false); showTags = false
  W.waiters.forEach((w) => { if (w.phone) { W.drop(w.phone); w.phone = null } }); reset()
  step = n; root.dataset.step = n; root.classList.remove('is-done', 'is-after')
  $$('.txt > section').forEach((e) => { const on = +e.dataset.s === n; e.hidden = !on }); $('.txt').scrollTop = 0
  $$('.seg button').forEach((b, i) => b.setAttribute('aria-current', i === n ? 'step' : 'false'))
  const s = STEPS[n]
  s.enter(); measure()
  if (s.shot) fly(s.shot, first ? 2.6 : 2.1)
  if (s.sway) flight.sway = true
  try { history.replaceState(null, '', n ? '#' + n : location.pathname + location.search) } catch {}
}

/* ------------------------------------------------ очередь и экран владельца */
function queue(first) {
  const box = $('#q'), old = {}
  $$('li', box).forEach((e) => { old[e.dataset.i] = e.getBoundingClientRect() })
  const row = (i, k) => { const w = W.waiters[i], c = w.call, st = w.state === 'free' ? (D.q.find((j) => isFree(W.waiters[j])) === i ? 'first' : '') : w.silent && c && W.t > c.end ? 'silent' : 'busy'; return [i, st, st === 'busy' && c ? html('busy', { n: c.n }) : st ? t(st) : ''] }
  if (!box.children.length) D.q.forEach((i) => { const e = document.createElement('li'); e.dataset.i = i; e.innerHTML = '<b></b><span></span>'; box.append(e) })
  D.q.forEach((i) => { const e = $(`li[data-i="${i}"]`, box), [, st, tx] = row(i); e.dataset.st = st; $('b', e).textContent = name(i); $('span', e).innerHTML = tx; box.append(e) })
  if (!first && !calm) $$('li', box).forEach((e) => { const a = old[e.dataset.i], b = e.getBoundingClientRect(); if (a && (Math.abs(a.top - b.top) > 1 || Math.abs(a.left - b.left) > 1)) e.animate([{ transform: `translate(${a.left - b.left}px,${a.top - b.top}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.3,.9,.3,1)' }) })
}
function owner() {
  const l = D.log, m = l.length ? l.reduce((a, c) => a + c.took, 0) / l.length : 0
  $('#on').textContent = l.length; $('#oa').textContent = l.length ? m.toFixed(1).replace('.', ',') + ' ' + t('sec') : '–'
  $('#ol').innerHTML = W.waiters.map((w, i) => `<li data-st="${w.state === 'free' ? '' : 'busy'}"><b>${name(i)}</b><span>${w.call ? html('busy', { n: w.call.n }) : ''}</span><i>${w.jobs}</i></li>`).join('')
  $('#ow').textContent = D.wait.length ? D.wait.map((c) => t('tabN', { n: c.n })).join(', ') + ' ' + t('wait') : l.length ? '' : t('empty')
  $('#rush').setAttribute('aria-pressed', D.rush)
}
function rushTick(dt) {
  if (step !== 6 || !D.rush) return
  if ((D.nextCall -= dt) > 0) return
  D.nextCall = 1.3 + Math.random() * 2.4
  const free = Object.keys(W.seats).map(Number).filter((n) => !D.live[n]), n = free[Math.random() * free.length | 0], r = Math.random()
  if (n && Object.keys(D.live).length < 8) request(n, r < .45 ? 'call' : r < .6 ? 'bill' : r < .75 ? 'water' : 'kitchen', { stay: 2, speed: 2.1 })
}

/* ------------------------------------------------ мышь, пальцы, клавиши */
function pick(x, y) {
  // ближайший стол или человек под курсором: сравниваем с проекцией
  let best = null, m = 1e9
  const c = S.cam
  for (const n in TABLES) { const [X, Y] = TABLES[n], p = S.project(c, [X, Y, .72]), e = S.project(c, [X + .62, Y, .72]), r = Math.max(26, Math.hypot(e[0] - p[0], e[1] - p[1]) * 1.35), d = Math.hypot(x - p[0], (y - p[1]) * 1.15) / r; if (d < 1 && d < m) { m = d; best = +n } }
  return best
}
function inputs() {
  const cv = $('#c'), P = new Map()
  let moved = 0, pinch = 0, last = 0
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); P.set(e.pointerId, [e.clientX, e.clientY]); moved = 0; orbit.held = true; orbit.back = false; orbit.vaz = orbit.vel = 0; last = e.timeStamp })
  cv.addEventListener('pointermove', (e) => {
    const p = P.get(e.pointerId)
    if (!p) { if (!touch && step === 6) { const n = pick(e.clientX, e.clientY); cv.style.cursor = n && !D.live[n] ? 'pointer' : 'grab'; hover = n && !D.live[n] ? n : null } return }
    const dx = e.clientX - p[0], dy = e.clientY - p[1]
    if (P.size === 2) { const o = [...P.entries()].find(([k]) => k !== e.pointerId)[1], a = Math.hypot(p[0] - o[0], p[1] - o[1]), b = Math.hypot(e.clientX - o[0], e.clientY - o[1]); orbit.z = clamp(orbit.z * a / (b || 1), .28, 1.35); moved += 9 } else {
      const k = .22, dt = Math.max(8, e.timeStamp - last) / 1000
      orbit.az -= dx * k; orbit.el += dy * k * .8; orbit.vaz = mix(orbit.vaz, -dx * k / dt, .35); orbit.vel = mix(orbit.vel, dy * k * .8 / dt, .35); moved += Math.abs(dx) + Math.abs(dy); last = e.timeStamp
    }
    p[0] = e.clientX; p[1] = e.clientY
  })
  const up = (e) => { if (!P.delete(e.pointerId)) return; if (!P.size) { orbit.held = false; if (e.timeStamp - last > 90) orbit.vaz = orbit.vel = 0 } if (moved < 8 && e.type === 'pointerup') click(e.clientX, e.clientY) }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  addEventListener('wheel', (e) => { if (e.target !== cv) return; e.preventDefault(); orbit.back = false; orbit.z = clamp(orbit.z * Math.exp(clamp(e.deltaY, -60, 60) * .0022), .28, 1.35) }, { passive: false })
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    const b = e.target.closest?.('button,a')
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && !b)) { e.preventDefault(); Snd.unlock(); go(step + 1) } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); go(step - 1) } else if (e.code === 'KeyF') full(); else if (e.code === 'KeyM') sound()
  })
  addEventListener('resize', () => { size(); measure() })
  document.addEventListener('visibilitychange', () => Snd.sleep(document.hidden))
  // видеопамять отобрали: один раз открываем страницу заново
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); try { if (sessionStorage.hall) return; sessionStorage.hall = 1 } catch { return } location.reload() })
}
let hover = null
function click(x, y) { Snd.unlock(); if (step !== 6) return; const n = pick(x, y); if (n) { request(n, ['call', 'call', 'water', 'bill'][D.seq % 4], { stay: 2.2, speed: 2 }); root.classList.add('is-done') } }
const full = () => document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen?.().catch(() => {})
const sound = () => { Snd.unlock(); Snd.mute(!Snd.on); $('#snd').setAttribute('aria-pressed', Snd.on) }
function lang(l) {
  root.lang = l; $$('[data-lang]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.lang === l))
  document.title = t('title')
  if (!ready) return
  const p = $('#phone'), k = $('#kit')
  if (p.dataset.w) phone(p.dataset.s, { w: +p.dataset.w }); if (k.dataset.w) $('#kw').textContent = t('took', { w: name(+k.dataset.w) })
  drawWall(!['idle', 'done'].includes(k.dataset.s)); $('#q').innerHTML = ''; queue(true); owner(); measure()
}

/* ------------------------------------------------ качество под компьютер */
const LEVELS = [{ dpr: 2, reflect: true, taps: 12, sh: 2048 }, { dpr: 1.5, reflect: true, taps: 8, sh: 2048 }, { dpr: 1.25, reflect: false, taps: 6, sh: 1024 }, { dpr: 1, reflect: false, taps: 4, sh: 1024 }, { dpr: .8, reflect: false, taps: 4, sh: 1024 }]
let level = touch ? 1 : 0, slow = 0, seen = 0
function size() { const q = LEVELS[level]; S.reflect = q.reflect; S.shadow = q.sh; S.quality(q.taps); S.size(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, q.dpr)) }

/** Связь моргнула: пробуем ещё два раза и только потом говорим об этом */
const again = async (f, n = 3) => { for (let i = 1; ; i++) try { return await f() } catch (e) { if (i >= n) { e.net = true; throw e } await new Promise((r) => setTimeout(r, i * 1500)) } }
async function start() {
  const bar = $('#load i'), stepBar = (v) => { bar.style.transform = `scaleX(${v})` }
  S = createStage($('#c'))
  if (!S) { root.classList.add('no-gl', 'is-ready'); return }
  const pics = { marble: 'marble', wood: 'wood', granite: 'granite', paper: 'paper', atlas: 'atlas', floorSky: 'floorSky', floorSun: 'floorSun' }
  let done = 0
  const imgs = Object.keys(pics).map((k) => again(() => loadImage(FILES[k])).then((i) => { done += .05; stepBar(done + part); return [k, i] }))
  let part = 0
  const raw = await unzip(await again(() => fetchBytes(FILES.hall, (n) => { part = Math.min(1, n / FILES.size) * .6; stepBar(done + part) })))
  const pack = unpack(raw)
  for (const [k, i] of await Promise.all(imgs)) S.tex[k] = S.picture(i, { wrap: !/floor|atlas/.test(k), mips: !/floor/.test(k), flip: k === 'atlas' })
  hang(pack); S.load(pack); await document.fonts?.load('700 44px Onest').catch(() => {}); drawWall(false)
  W = createWorld(S, pack); size(); inputs(); ready = true; lang(root.lang)
  for (let i = 0; i < 40; i++) W.update(1 / 30)
  stepBar(1)
  let l = performance.now()
  const frame = (now) => {
    const ms = now - l, dt = Math.min(.05, ms / 1000)
    l = now; tick += dt
    if (autoT > 0 && !orbit.held && (autoT -= dt) <= 0) { const f = autoF; f?.() }
    life(dt); rushTick(dt)
    for (const n in D.live) D.live[n].t += dt * W.slow
    W.update(dt)
    for (const f of D.fx) { f.t += dt; const u = clamp(f.t / .28), k = u < 1 ? 1 - Math.pow(1 - u, 3) * (1 - 1.6 * u) : 1; W.put(f.o, [f.p[0], f.p[1], f.p[2] + .05 * (1 - smooth(u))], 0, Math.max(.001, k)) }
    const w = W.waiters[0]
    if (w.phone) { const z = V3.norm([0, .62, .78]), y = V3.norm([0, -.78, .62]); under(S.bone, w.j + TORSO * 12, w.phone.j, V3.cross(y, z), y, z, [.035, -.335, .300], 1) }
    if (hover && step === 6 && !D.live[hover]) S.calls.push([TABLES[hover][0], TABLES[hover][1], .999, .55])
    const c = S.cam = moveCam(dt)
    S.render(c); overlay(c)
    // не успевает: снижаем чёткость
    if (!document.hidden && ms < 400) { seen++; slow = slow * .96 + ms * .04; if (seen > 70 && slow > 25 && level < LEVELS.length - 1) { level++; seen = 0; slow = 16; size() } }
    requestAnimationFrame(frame)
  }
  const s = clamp(+(q0.get('s') ?? location.hash.slice(1)) || 0, 0, LAST)
  go(s, true); requestAnimationFrame(frame); requestAnimationFrame(() => root.classList.add('is-ready'))
  document.fonts?.ready.then(measure)
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('button,a')
  if (!b) return
  Snd.unlock()
  if (b.dataset.go) go(b.dataset.go === '+' ? step + 1 : b.dataset.go === '-' ? step - 1 : +b.dataset.go)
  else if (b.dataset.lang) { lang(b.dataset.lang); try { const u = new URL(location.href); u.search = b.dataset.lang === 'uz' ? '?uz' : ''; history.replaceState(null, '', u) } catch {} }
  else if (b.id === 'full') full(); else if (b.id === 'snd') sound()
  else if (b.dataset.do === 'press') STEPS[step].press?.()
  else if (b.dataset.do === 'reload') location.reload()
  else if (b.dataset.rev) rev(b.dataset.rev, true)
  else if (b.id === 'rush') { D.rush = !D.rush; D.nextCall = .1; root.classList.add('is-done'); owner() }
})
start().catch((e) => { console.error(e); root.classList.add(e.net ? 'no-net' : 'no-gl', 'is-ready') })
