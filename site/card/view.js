/* Открытка: подарок ждёт, открывается по нажатию, на вывеске загорается имя, потом появляется пожелание */
const style = document.body.dataset.style, card = unpack(location.hash) || { to: '', from: '', wish: '' }, broken = location.hash.length > 1 && !unpack(location.hash)
const scene = $('.scene'), wait = $('.film__wait'), show = $('.film__open'), board = $('.sign'), gate = $('.gate'), open = $('.gate .btn'), end = $('.end'), paper = $('.paper'), mute = $('.mute')
const V = W.view, sky = weather($('canvas')), FPS = 30, LOOP = 64 / FPS
/* Свою открытку перед отправкой смотрят из конструктора: тогда главная кнопка «Отправить» */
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
/* Длинное пожелание уменьшается, пока не поместится на листке */
function fit() { if (paper.hidden) return; const max = scene.clientHeight * .27; let s = Math.min(31, scene.clientWidth * .078); do { paper.style.fontSize = s + 'px'; s -= .5 } while (s > 15 && paper.scrollHeight > max) }

const main = $('[data-do=make]')
if (mine) { main.textContent = W.send; main.addEventListener('click', (e) => { e.preventDefault(); share(base + '/' + style + location.hash, card.to) }) }
$('[data-do=nfc]').addEventListener('click', () => order(base + '/' + style + (broken ? '' : location.hash)))

/* Ролик скачивается заранее, пока человек читает имя: коробка открывается сразу */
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
/* Если ролик не идёт совсем, открытка всё равно показывает имя и пожелание */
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
/* Музыка кончилась, герои танцуют дальше без звука */
show.addEventListener('ended', () => { if (++rounds > 8) return; show.muted = true; show.currentTime = LOOP; show.play().catch(() => {}) })
$('[data-do=again]').addEventListener('click', () => {
  if (state === 'still') return location.reload()
  rounds = 0; ['lit', 'read', 'done'].forEach((x) => step(x, false)); show.muted = false; show.currentTime = 0; show.play().catch(() => {}); sky.burst(style, .5, .5, 70)
})
document.addEventListener('visibilitychange', () => { if (state !== 'show') return; if (document.hidden) show.pause(); else show.play().catch(() => {}) })
addEventListener('hashchange', () => location.reload())
addEventListener('resize', () => { lay(); if (shown.read) fit() })
scene.addEventListener('scroll', () => { scene.scrollTop = 0 })
