/* Конструктор: имя сразу видно на вывеске, готовые пожелания можно поменять своими словами */
const form = $('#card'), root = document.body, film = $('.film'), board = $('.sign'), sky = weather($('canvas')), films = {}, el = form.elements
const KEEP = 'otkritka', month = new Date().getMonth(), day = new Date().getDate()
let style = '', own = false, turn = 0, ticking = 0

function dress(next, now) {
  if (next === style) return
  style = next; root.dataset.style = next
  const L = D.looks[next]; $('meta[name=theme-color]').content = L.wall
  if (!films[next]) {
    const v = films[next] = document.createElement('video'); v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.poster = L.poster; v.src = L.loop; v.setAttribute('aria-hidden', 'true')
    film.prepend(v)
  }
  for (const k in films) { films[k].classList.toggle('is-on', k === next); if (k === next && !calm) films[k].play().catch(() => {}); else films[k].pause() }
  if (!own) { turn = 0; el.wish.value = W.styles[next].wishes[0] }
  tell(); sky.set(next, now); if (!now) sky.burst(next, .5, .5, 40, .7)
}
function tell() { write(board, style, clean(el.to.value, LIMITS.to)); $('[data-left]').textContent = LIMITS.wish - el.wish.value.length; try { sessionStorage.setItem(KEEP, JSON.stringify({ style, own, to: el.to.value, from: el.from.value, wish: own ? el.wish.value : '' })) } catch {} }
const link = () => base + '/' + style + '#' + pack({ to: el.to.value, from: el.from.value, wish: el.wish.value })
function swing() { ticking = requestAnimationFrame(swing); const v = films[style]; if (v) pose(board, style, 64 + (Math.floor(v.currentTime * 30 + .01) % 64)) }

form.addEventListener('input', (e) => { if (e.target.name === 'style') return dress(e.target.value); if (e.target.name === 'wish') own = !!e.target.value.trim(); tell() })
$('[data-do=more]').addEventListener('click', () => { const list = W.styles[style].wishes; own = false; turn = (turn + 1) % list.length; el.wish.value = list[turn]; tell() })
form.addEventListener('submit', (e) => { e.preventDefault(); share(link(), clean(el.to.value, LIMITS.to)) })
$('[data-do=look]').addEventListener('click', () => { tell(); location.href = link() })
$('[data-do=nfc]').addEventListener('click', () => order(link()))
$('[data-do=firm]').addEventListener('click', () => { $$('a[data-tg]', who).forEach((a) => { a.href = `https://t.me/${a.dataset.tg}?text=${enc(W.firmMsg)}` }); who.showModal() })

let old = {}; try { old = JSON.parse(sessionStorage.getItem(KEEP)) || {} } catch {}
const asked = location.hash.slice(1), season = (month === 11 && day > 9) || (month === 0 && day < 15) ? 'ng' : 'dr'
if (old.to) el.to.value = old.to
if (old.from) el.from.value = old.from
if (old.own && old.wish) { own = true; el.wish.value = old.wish }
const first = W.styles[asked] ? asked : W.styles[old.style] ? old.style : season
el.style.value = first; dress(first, true)
document.fonts?.load('900 20px Geo').then(tell).catch(() => {})
if (!calm) swing()
document.addEventListener('visibilitychange', () => { const v = films[style]; if (!document.hidden && v && !calm) v.play().catch(() => {}) })
addEventListener('pageshow', (e) => { if (e.persisted && !calm) films[style]?.play().catch(() => {}) })
