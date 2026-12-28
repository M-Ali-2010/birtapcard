/* Общее для открытки и конструктора: вывеска с именем, снег и сердечки, отправка */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
const D = JSON.parse($('#data').textContent), W = D.words
const base = (location.hostname.endsWith('vercel.app') ? 'https://www.birtapcard.uz' : location.origin) + W.path

/* Имя на вывеске подбирает размер само: длинное встаёт в две строки, но помещается целиком */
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
/* Вывеска качается: её место записано для каждого кадра ролика. n: номер кадра от открытия, 0–127 */
function pose(board, style, n) {
  const [y, a] = D.track[style][Math.max(0, Math.min(79, n - 48))], beat = calm ? 0 : Math.exp(-(n % 16) / 4)
  board.style.setProperty('--y', y); board.style.setProperty('--a', a); board.style.setProperty('--k', (1 + beat * .045).toFixed(3))
}

/* Снег, конфетти, сердечки, лепестки */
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

/* Отправка: на телефоне меню самого телефона, на компьютере Telegram, WhatsApp и копирование */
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
