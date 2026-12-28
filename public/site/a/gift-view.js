(()=>{const LIMITS = { to: 32, from: 32, wish: 200 }
const SEP = '\u001f'

const table = new TextDecoder('windows-1251').decode(Uint8Array.from({ length: 256 }, (_, i) => i))
const codes = new Map([...table].map((c, i) => [c, i]))

function clean(text, limit, lines = false) {
  let out = ''
  const t = String(text ?? '').replace(/\r\n?/g, '\n').replace(lines ? /[^\P{Cc}\n]/gu : /\p{Cc}+/gu, lines ? '' : ' ').replace(/([oOgG])['`ʻʼ´’]/g, '$1‘').replace(/['`´ʼ]/g, '’').trim()
  for (const c of t) { if (out.length + c.length > limit) break; out += c }
  return out.trim()
}

function check(bytes) {
  let a = 7, b = 3
  for (const x of bytes) { a = (a * 31 + x) % 676; b = (b + a) % 676 }
  return String.fromCharCode(97 + (b % 26), 97 + Math.floor(b / 26))
}

function pack({ to = '', from = '', wish = '' } = {}) {
  const text = [clean(to, LIMITS.to), clean(from, LIMITS.from), clean(wish, LIMITS.wish, true)].join(SEP)
  const short = [...text].every((c) => codes.has(c))
  const bytes = short ? Uint8Array.from([...text], (c) => codes.get(c)) : new TextEncoder().encode(text)
  let bin = ''
  for (const x of bytes) bin += String.fromCharCode(x)
  return (short ? '1' : '2') + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + check(bytes)
}

function unpack(hash) {
  const m = /^#?([12])([A-Za-z0-9_-]+)([a-z]{2})$/.exec(String(hash ?? ''))
  if (!m) return null
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    if (check(bytes) !== m[3]) return null
    const parts = (m[1] === '1' ? [...bytes].map((x) => table[x]).join('') : new TextDecoder('utf-8', { fatal: true }).decode(bytes)).split(SEP)
    if (parts.length !== 3) return null
    return { to: clean(parts[0], LIMITS.to), from: clean(parts[1], LIMITS.from), wish: clean(parts[2], LIMITS.wish, true) }
  } catch {
    return null
  }
}

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const D = JSON.parse($('#data').textContent), W = D.words
const base = (location.hostname.endsWith('vercel.app') ? 'https://www.birtapcard.uz' : location.origin) + W.path

const ruler = document.createElement('canvas').getContext('2d')
const wide = (text, weight) => { ruler.font = `${weight} 100px Geo, One, sans-serif`; return ruler.measureText(text).width / 100 }
function place(name, one, two) {
  let best = { size: Math.min(one, 90 / wide(name, 900)), rows: [name] }
  const words = name.split(' ')
  for (let i = 1; i < words.length; i++) {
    const rows = [words.slice(0, i).join(' '), words.slice(i).join(' ')], size = Math.min(two, 90 / Math.max(...rows.map((r) => wide(r, 900))))
    if (size > best.size * 1.12) best = { size, rows }
  }
  return best
}
const loud = (name) => (/[\p{L}\p{N}]$/u.test(name) ? name + '!' : name)
function write(board, style, to) {
  const s = W.styles[style], small = $('small', board), big = $('b', board)
  const { size, rows } = to ? place(loud(to), 19, 13.6) : s.alone.length > 1 ? { size: Math.min(15.5, 90 / Math.max(...s.alone.map((r) => wide(r, 900)))), rows: s.alone } : place(s.alone[0], 19, 14)
  small.textContent = to ? s.sign + ',' : ''
  small.style.fontSize = Math.min(rows.length > 1 ? 7 : 8.6, 88 / (wide(s.sign + ',', 700) || 1)) + 'cqw'
  big.style.fontSize = size + 'cqw'
  big.replaceChildren(...rows.map((r) => { const i = document.createElement('i'); i.textContent = r; return i }))
}
function pose(board, style, n) {
  const [y, a] = D.track[style][Math.max(0, Math.min(79, n - 48))], beat = calm ? 0 : Math.exp(-(n % 16) / 4)
  board.style.setProperty('--y', y); board.style.setProperty('--a', a); board.style.setProperty('--k', (1 + beat * .045).toFixed(3))
}

const draw = {
  snow: (c, p) => { c.beginPath(); c.arc(0, 0, p.s, 0, 7); c.fill() },
  paper: (c, p) => { const h = p.s * 1.2 * Math.cos(p.t * 5 + p.k); c.fillRect(-p.s, -h / 2, p.s * 2, h) },
  heart: (c, p) => { const s = p.s; c.beginPath(); c.moveTo(0, s); c.bezierCurveTo(-s * 1.7, -s * .2, -s * .8, -s * 1.35, 0, -s * .42); c.bezierCurveTo(s * .8, -s * 1.35, s * 1.7, -s * .2, 0, s); c.fill() },
  petal: (c, p) => { const s = p.s, w = s * (.5 + .5 * Math.abs(Math.cos(p.t * 2 + p.k))); c.beginPath(); c.moveTo(0, -s * 1.3); c.quadraticCurveTo(w * 1.5, -s * .1, 0, s * 1.2); c.quadraticCurveTo(-w * 1.5, -s * .1, 0, -s * 1.3); c.fill() },
}
const air = {
  ng: { shape: 'snow', n: 44, colours: ['#fff'], size: [1.1, 4.2], fall: 46, burst: ['paper', ['#ffc93d', '#fff', '#e23b2e', '#ffe9a8']] },
  dr: { shape: 'paper', n: 22, colours: ['#d6355a', '#12a88f', '#ffe04a', '#fff3da', '#2f55e8'], size: [3, 5.4], fall: 62, burst: ['paper', ['#d6355a', '#12a88f', '#ffe04a', '#fff3da', '#2f55e8']] },
  love: { shape: 'heart', n: 14, colours: ['#ff5d7e', '#ffd3d8', '#e52a4f'], size: [4, 10], fall: -44, burst: ['heart', ['#ff5d7e', '#ffd3d8', '#fff1e6', '#e52a4f']] },
  rahmat: { shape: 'petal', n: 18, colours: ['#ffd1dc', '#fff6e6', '#ffc02b', '#e2513f'], size: [4, 8], fall: 40, burst: ['petal', ['#ffd1dc', '#fff6e6', '#ffc02b', '#e2513f']] },
}
function weather(canvas) {
  const c = canvas.getContext('2d'), any = (a, b) => a + Math.random() * (b - a), one = (list) => list[Math.floor(Math.random() * list.length)]
  let w = 0, h = 0, list = [], look = null, last = 0, id = 0
  const size = () => { const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); w = r.width; h = r.height; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); c.setTransform(k, 0, 0, k, 0, 0) }
  const born = (o, anywhere) => ({ shape: o.shape, x: any(-10, w + 10), y: anywhere ? any(0, h) : o.fall > 0 ? -14 : h + 14, s: any(...o.size), v: o.fall * any(.6, 1.35), k: any(0, 7), t: any(0, 9), fill: one(o.colours), r: o.shape === 'heart' ? .25 : 3 })
  const step = (now) => {
    id = requestAnimationFrame(step)
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now; c.clearRect(0, 0, w, h)
    if (look && list.filter((p) => !p.life).length < look.n && Math.random() < .5) list.push(born(look))
    list = list.filter((p) => (p.life ? (p.life -= dt) > 0 && p.y < h + 30 : p.v > 0 ? p.y < h + 16 : p.y > -16))
    for (const p of list) {
      p.t += dt
      if (p.life) { p.vy += p.g * dt; p.vx *= 1 - 1.6 * dt; p.vy *= 1 - 1.1 * dt; p.x += p.vx * dt; p.y += p.vy * dt } else { p.y += p.v * dt; p.x += Math.sin(p.t * 1.3 + p.k) * 16 * dt }
      c.save(); c.translate(p.x, p.y); c.rotate(Math.sin(p.t + p.k) * p.r); c.globalAlpha = p.life ? Math.min(1, p.life * 1.6) : p.shape === 'snow' ? .85 : .95; c.fillStyle = p.fill; draw[p.shape](c, p); c.restore()
    }
  }
  const go = () => { cancelAnimationFrame(id); if (!calm && !document.hidden && look) { last = performance.now(); id = requestAnimationFrame(step) } }
  addEventListener('resize', size); document.addEventListener('visibilitychange', go); size()
  return {
    set(style, now) { look = air[style]; if (now) list = Array.from({ length: look.n }, () => born(look, true)); go() },
    burst(style, x, y, n, power = 1) {
      if (calm) return
      const [shape, colours] = air[style].burst
      for (let i = 0; i < n; i++) { const a = any(-Math.PI * .92, -Math.PI * .08), v = any(260, 900) * power * h / 800; list.push({ shape, x: x * w + any(-w * .16, w * .16), y: y * h, s: any(3, shape === 'heart' ? 11 : 6.5), vx: Math.cos(a) * v * .8, vy: Math.sin(a) * v, g: shape === 'heart' ? 120 : 620, k: any(0, 7), t: 0, life: any(1.5, 3.1), fill: one(colours), r: shape === 'heart' ? .5 : 3 }) }
      if (!look) { look = { ...air[style], n: 0 } } go()
    },
  }
}

const send = $('#send'), who = $('#who'), enc = encodeURIComponent
async function share(link, to) {
  const line = W.share.replace('{to}', to ? to + ', ' : ''), text = line[0].toUpperCase() + line.slice(1)
  if (navigator.share && matchMedia('(pointer: coarse)').matches) try { await navigator.share({ text, url: link }); return } catch (e) { if (e.name === 'AbortError') return }
  $('[data-to=tg]', send).href = `https://t.me/share/url?url=${enc(link)}&text=${enc(text)}`
  $('[data-to=wa]', send).href = `https://wa.me/?text=${enc(text + ' ' + link)}`
  const copy = $('[data-to=copy]', send), label = $('span', copy); label.textContent = W.copy
  copy.onclick = async () => {
    try { await navigator.clipboard.writeText(link) } catch { const t = document.createElement('textarea'); t.value = link; send.append(t); t.select(); document.execCommand('copy'); t.remove() }
    label.textContent = W.copied
  }
  send.showModal()
}
function order(link) { $$('a[data-tg]', who).forEach((a) => { a.href = `https://t.me/${a.dataset.tg}?text=${enc(W.nfcMsg + link)}` }); who.showModal() }
;[send, who].forEach((d) => d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('a')) d.close() }))

const style = document.body.dataset.style, card = unpack(location.hash) || { to: '', from: '', wish: '' }, broken = location.hash.length > 1 && !unpack(location.hash)
const scene = $('.scene'), wait = $('.film__wait'), show = $('.film__open'), board = $('.sign'), gate = $('.gate'), open = $('.gate .btn'), end = $('.end'), paper = $('.paper'), mute = $('.mute')
const V = W.view, sky = weather($('canvas')), FPS = 30, LOOP = 64 / FPS
let mine = false; try { const from = new URL(document.referrer); mine = from.host === location.host && /^\/(otkritka|tabrik)$/.test(from.pathname) } catch {}

$('h1').textContent = card.to ? `${card.to}, ${W.giftTo}` : V.gift
$('.gate__from').textContent = card.from ? `${W.fromL} ${card.from}` : ''
const lay = () => { write(board, style, card.to); scene.style.setProperty('--gate', gate.offsetHeight + 'px') }
document.fonts?.load('900 20px Geo').catch(() => {}).then(lay); lay()
const wish = $('.paper p'), sign = $('.paper cite')
if (broken) { wish.textContent = W.cut; paper.classList.add('paper--note') }
else wish.replaceChildren(...card.wish.split(/(\s+)/).map((x, i) => { if (!x.trim()) return x.includes('\n') ? document.createElement('br') : ' '; const s = document.createElement('span'); s.textContent = x; s.style.setProperty('--i', i / 2); return s }))
sign.textContent = card.from; paper.style.setProperty('--n', card.wish.split(/\s+/).length)
paper.hidden = !broken && !card.wish && !card.from
function fit() { if (paper.hidden) return; const max = scene.clientHeight * .27; let s = Math.min(31, scene.clientWidth * .078); do { paper.style.fontSize = s + 'px'; s -= .5 } while (s > 15 && paper.scrollHeight > max) }

const main = $('[data-do=make]')
if (mine) { main.textContent = W.send; main.addEventListener('click', (e) => { e.preventDefault(); share(base + '/' + style + location.hash, card.to) }) }
$('[data-do=nfc]').addEventListener('click', () => order(base + '/' + style + (broken ? '' : location.hash)))

const address = show.dataset.src, early = new AbortController(); let state = 'wait', id = 0, shown = {}, rounds = 0
if (!navigator.connection?.saveData) addEventListener('load', () => fetch(address, { signal: early.signal }).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b && state === 'wait') show.src = URL.createObjectURL(b) }).catch(() => {}))
if (calm) { wait.removeAttribute('autoplay'); wait.pause() } else { wait.play().catch(() => {}); if (style === 'ng') sky.set(style, true) }

const step = (name, on) => { if (on !== !!shown[name]) { shown[name] = on; scene.classList.toggle('is-' + name, on) } }
function frame() {
  id = requestAnimationFrame(frame)
  const t = show.currentTime, f = Math.floor(t * FPS + .01), n = f < 64 ? f : 64 + (f % 64)
  if (state === 'still') { pose(board, style, 64); step('lit', true); step('read', true); step('done', true); cancelAnimationFrame(id); return }
  pose(board, style, n)
  if (state !== 'show') return
  if (!shown.lit && t >= 1.72) { step('lit', true); sky.burst(style, .5, .3, 46, .62) }
  if (!shown.read && t >= 3.3) { fit(); end.inert = false; step('read', true) }
  if (!shown.done && t >= 6.4) step('done', true)
}
function begin() {
  if (state === 'show') return
  state = 'show'; scene.classList.remove('is-loading'); scene.classList.add('is-open'); wait.pause(); gate.inert = true; mute.hidden = false
  sky.set(style, false); sky.burst(style, .5, .5, 90); try { navigator.vibrate?.(24) } catch {}
  cancelAnimationFrame(id); frame()
}
function still() { if (state === 'show') return; state = 'still'; show.removeAttribute('src'); show.load(); scene.classList.remove('is-loading'); scene.classList.add('is-open', 'is-still'); gate.inert = true; end.inert = false; fit(); sky.set(style, false); frame() }
async function start() {
  if (state !== 'wait') return
  state = 'load'; scene.classList.add('is-loading'); open.querySelector('span').textContent = V.opening
  if (!show.src) { early.abort(); show.src = address }
  show.muted = false
  const slow = setTimeout(still, 14000), first = () => { clearTimeout(slow); if (state === 'load') begin() }
  if (show.requestVideoFrameCallback) show.requestVideoFrameCallback(first)
  show.addEventListener('timeupdate', first, { once: true })
  try { await show.play() } catch { show.src = address; show.muted = true; try { await show.play(); sound() } catch { clearTimeout(slow); still() } }
}
const sound = () => { const off = show.muted; mute.setAttribute('aria-label', off ? V.play : V.stop); mute.classList.toggle('is-off', off) }
scene.addEventListener('click', (e) => { if (!e.target.closest('a')) start() })
mute.addEventListener('click', () => { show.muted = !show.muted; sound(); if (show.paused) show.play().catch(() => {}) })
show.addEventListener('volumechange', sound)
show.addEventListener('ended', () => { if (++rounds > 8) return; show.muted = true; show.currentTime = LOOP; show.play().catch(() => {}) })
$('[data-do=again]').addEventListener('click', () => {
  if (state === 'still') return location.reload()
  rounds = 0; ['lit', 'read', 'done'].forEach((x) => step(x, false)); show.muted = false; show.currentTime = 0; show.play().catch(() => {}); sky.burst(style, .5, .5, 70)
})
document.addEventListener('visibilitychange', () => { if (state !== 'show') return; if (document.hidden) show.pause(); else show.play().catch(() => {}) })
addEventListener('hashchange', () => location.reload())
addEventListener('resize', () => { lay(); if (shown.read) fit() })
scene.addEventListener('scroll', () => { scene.scrollTop = 0 })
})()
