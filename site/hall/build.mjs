/**
 * Показ ресторанной системы для Plov City: node site/hall/build.mjs
 * Слова и цифры: content.mjs. Вид: page.css. Зал: gl.js (рисует), world.js (люди), load.js. Показ: app.js. Голос: voice.json.
 * Адрес: /plov. В поиск не попадает.
 * Одним файлом, без интернета: node site/hall/build.mjs --one <файл.html>
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { LIVE, PRICE, dishes, people, s } from './content.mjs'

const here = dirname(fileURLToPath(import.meta.url)), out = join(here, '../../public/site'), files = join(out, 'a'), read = (f) => readFileSync(join(here, f), 'utf8')
const one = process.argv[2] === '--one' ? process.argv[3] : null
const mime = { webp: 'image/webp', woff2: 'font/woff2', m4a: 'audio/mp4', bin: 'application/octet-stream', jpg: 'image/jpeg' }
const a = (f) => one ? `data:${mime[f.split('.').pop()]};base64,${readFileSync(join(files, f)).toString('base64')}` : `/site/a/${f}?v=${createHash('sha256').update(readFileSync(join(files, f))).digest('hex').slice(0, 8)}`
const e = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
/** Число и слово рядом с ним не разрываются, короткий предлог не висит в конце строки */
const tidy = (x) => e(x).replace(/(\d) /g, '$1\u00a0').replace(/(^|[\s(«])([а-яё]{1,2}) /gi, '$1$2\u00a0').replace(/\n/g, '<br>')
const both = ([ru, uz], tag = 'span') => `<${tag} lang="ru">${tidy(ru)}</${tag}><${tag} lang="uz">${tidy(uz)}</${tag}>`
const fill = (x, v) => x.replace(/\{(\w+)\}/g, (_, k) => v[k]), money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
const t = (k, v) => both(v ? s[k].map((x) => fill(x, v)) : s[k]), img = (f, n, x = '') => `<img src="${a(f)}" width="${n}" height="${n}" alt="" decoding="async" ${x}>`
const icon = (d, x = '') => `<svg viewBox="0 0 24 24" aria-hidden="true"${x}>${d.startsWith('<') ? d : `<path d="${d}"/>`}</svg>`
const I = {
  bell: 'M4 18h16M6 18a6 6 0 0 1 12 0M12 12V9M10 9h4', check: 'M5 12.5l4.5 4.5L19 7.5',
  insta: '<rect x="4" y="4" width="16" height="16" rx="4.6"/><circle cx="12" cy="12" r="3.7"/><path d="M16.6 7.4v.01"/>', tg: 'M20.5 4.5L3.6 11.2c-.8.3-.8 1.1 0 1.3l4.3 1.4 1.7 5.1c.2.7.9.8 1.3.3l2.4-2.5 4.3 3.1c.6.4 1.3.1 1.4-.6l2.5-13.6c.2-.9-.4-1.500-1-1.200zM8 13.800l8.400-5.400',
  star: 'M12 4l2.500 5.100 5.600.800-4 4 .900 5.600L12 16.900 7 19.500l.900-5.600-4-4 5.600-.800z', pin: '<path d="M12 21s7-6 7-11.200A7 7 0 0 0 5 9.800C5 15 12 21 12 21z"/><circle cx="12" cy="9.800" r="2.500"/>',
  snd: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path class="on" d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/><path class="off" d="M15.500 9.500l5 5M20.500 9.500l-5 5"/>', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
}
const list = (l) => `<ul>${l.map(([k, q]) => `<li><i>${q}</i>${t(k)}</li>`).join('')}</ul>`
const ticket = (n, l, m, cls = '', more = '') => `<article class="tk ${cls}"><header><b>${t('tabN', { n })}</b><span>${m}\u00a0${t('min')}</span></header>${list(l)}${more}</article>`
const soc = (k, d) => `<li>${icon(I[d])}<span>${k}</span></li>`

const phone = `<section class="dev dev--ph" id="phone" data-s="menu" aria-label="${e(s.guest[0])}"><div class="ph"><div class="scr">
<header class="m__h">${img('ph-mark.webp', 36)}<b>Plov City</b><span>${t('tabN', { n: 14 })}</span></header>
<div class="m m--menu"><ul>${dishes.map(([id, k, p]) => `<li>${img(`ph-d-${id}.webp`, 48)}<b>${t(k)}</b><span>${money(p)}\u00a0${t('cur')}</span></li>`).join('')}</ul><button type="button" class="gold" data-do="press">${icon(I.bell)}${t('callw')}</button></div>
<div class="m m--st"><div class="orb" aria-hidden="true"><i></i><i></i><i></i><b>14</b>${icon(I.check)}</div><p role="status"><span class="st-c">${t('calling')}</span><span class="st-w" id="pw"></span></p></div>
<div class="m m--cook"><p>${t('cooking')}</p><small>${t('cooking2')}</small><div class="go" aria-hidden="true"><i></i></div><small class="ask">${t('follow')}</small><ul class="soc">${soc('Instagram', 'insta')}${soc('Telegram', 'tg')}</ul></div>
<div class="m m--ate"><div class="plate">${img('ph-d-choyxona.webp', 96)}</div><p>${t('ate')}</p><small class="ask">${t('ate2')}</small><ul class="soc">${soc('Google', 'star')}${soc(t('ya'), 'pin')}</ul></div>
</div></div><div class="tog"><button type="button" data-rev="cooking" aria-pressed="true">${t('g1')}</button><button type="button" data-rev="ate" aria-pressed="false">${t('g2')}</button></div></section>`

const kit = `<section class="dev dev--kit" id="kit" data-s="idle" aria-label="${e(s.kit[0])}"><div class="tb"><div class="tb__s"><header><b>${t('orders')}</b></header><div class="tb__g">
${ticket(16, [['choy', 2], ['achi', 1]], 6, 'tk--1', `<button type="button" data-do="press">${t('ready')}</button><p role="status"><span class="k-c">${t('callk')}</span><span class="k-w" id="kw"></span><span class="k-d">${t('served')}</span></p>`)}
<div>${ticket(9, [['sam', 3], ['choyq', 1]], 4)}${ticket(5, [['somsa', 4]], 2)}</div></div></div></div></section>`

const queue = `<section class="dev dev--q" id="queue"><div class="card"><h3>${t('queue')}</h3><ol id="q"></ol><button type="button" class="line" data-do="press">${t('callmore')}</button></div></section>`
const owner = `<section class="dev dev--ow" id="owner"><div class="card"><h3>${t('owner')}</h3><div class="nums"><p><b id="on">0</b>${t('calls')}</p><p><b id="oa">–</b>${t('avg')}</p></div><ul id="ol"></ul><p id="ow" role="status"></p><button type="button" id="rush" aria-pressed="false">${t('rush')}<i aria-hidden="true"></i></button><small>${t('now')}</small></div></section>`

const step = (n, h, more = '') => `<section data-s="${n}"${n ? ' hidden' : ''}><h2>${t(h)}</h2><p>${t('p' + n)}</p>${more}</section>`
const again = `<button type="button" class="again" data-do="press">${t('again')}</button>`, tel = (n) => `<a href="tel:+${n.replace(/\D/g, '')}">${n.replace(/ /g, '\u00a0')}</a>`
const text = `<section data-s="0"><h1>${t('h0')}</h1><p>${t('p0')}</p><div class="cta"><button type="button" class="pill pill--l" data-go="1">${t('start')}</button><button type="button" class="link" data-go="6">${t('free')}</button></div></section>
${step(1, 'h1', `<p class="wait" id="wait"><i></i>${t('tabN', { n: 14 })} ${t('waits')}<b id="w14">0:00</b></p>`)}
${step(2, 'h2', `<p class="do">${t('i2')}</p>${again}`)}
${step(3, 'h3', `<p class="do">${t('i3')}</p>${again}`)}
${step(4, 'h4')}
${step(5, 'h5')}
<section data-s="6" hidden><h2>${t('h6')}</h2><p class="mouse">${t('p6')}</p><p class="finger">${t('p6m')}</p></section>
<section data-s="7" hidden><h2>${t('h7')}</h2><div class="two"><div><h3>${t('have')}</h3><ul>${[1, 2, 3, 4].map((i) => `<li>${icon(I.check)}<span>${t('have' + i)}</span></li>`).join('')}</ul></div><div><h3>${t('will')}</h3><ul class="w">${[1, 2, 3, 4].map((i) => `<li><i></i><span>${t('will' + i)}</span></li>`).join('')}</ul></div></div>
<p class="price"><b>${t('price', { p: money(PRICE) })}</b>${t('price2')}</p><p class="who">${people.map(([, n, p]) => `<span>${both(n)} ${tel(p)}</span>`).join('')}</p><div class="cta"><a class="pill pill--l" href="${LIVE}" target="_blank" rel="noopener">${t('live')}</a><button type="button" class="link" data-go="0">${t('replay')}</button></div></section>`

const words = ['title', 'silent', 'busy', 'first', 'sec', 'wait', 'empty', 'tabN', 'phone', 'goes', 'here', 'took', 'orders', 'w0', 'w1', 'w2', 'w3', 'vcall', 'vbill', 'vwater', 'vkitchen', 'choy', 'sam', 'somsa', 'achi', 'choyq']
const data = {
  TXT: Object.fromEntries(words.map((k) => [k, s[k]])), VOICE: JSON.parse(read('voice.json')),
  FILES: { hall: a('ph-hall.bin'), size: statSync(join(files, 'ph-hall.bin')).size, marble: a('ph-marble.webp'), wood: a('ph-wood.webp'), granite: a('ph-granite.webp'), paper: a('ph-paper.webp'), atlas: a('ph-atlas.webp'), floorSky: a('ph-floor-sky.webp'), floorSun: a('ph-floor-sun.webp') },
  AUDIO: { room: a('ph-room.m4a'), ru: a('ph-voice-ru.m4a'), uz: a('ph-voice-uz.m4a') },
}
const js = [read('meshopt.js').replace(/^export\s*\{[^}]*\};?/m, ''), read('gl.js'), read('load.js'), read('world.js'), Object.entries(data).map(([k, v]) => `const ${k}=${JSON.stringify(v)}`).join('\n'), read('app.js')].join('\n').replace(/<\/script/g, '<\\/script')
const css = read('page.css').replace(/url\(([\w-]+\.\w+)\)/g, (_, f) => `url(${a(f)})`).replace(/\/\*[^]*?\*\//g, '').replace(/\n\s*/g, '\n')
const og = !one && existsSync(join(files, 'ph-og.jpg')) ? `<meta property="og:image" content="https://www.birtapcard.uz${a('ph-og.jpg')}"><meta name="twitter:card" content="summary_large_image">` : ''

const html = `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(s.title[0])}</title><meta name="description" content="${e(s.about[0])}"><meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#ffffff"><meta name="format-detection" content="telephone=no">
<meta property="og:title" content="${e(s.title[0])}"><meta property="og:description" content="${e(s.about[0])}"><meta property="og:type" content="website">${og}
<link rel="icon" href="${a('ph-mark.webp')}" type="image/webp">${one ? '' : `<link rel="preload" href="${a('onest.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${data.FILES.hall}" as="fetch" crossorigin>`}
<style>${css}</style><script>if(/[?&]uz\\b/.test(location.search))document.documentElement.lang='uz'</script></head>
<body><canvas id="c" aria-hidden="true"></canvas><div id="pins" aria-hidden="true"></div>
<header class="bar"><button type="button" class="brand" data-go="0">${img('ph-mark.webp', 38)}<b>Plov City</b></button><div class="bar__r"><div class="lang"><button type="button" data-lang="ru" aria-pressed="true">RU</button><button type="button" data-lang="uz" aria-pressed="false">O‘Z</button></div><button type="button" class="ic" id="snd" aria-pressed="true"><span class="vh">${t('mute')}</span>${icon(I.snd)}</button><button type="button" class="ic" id="full"><span class="vh">${t('full')}</span>${icon(I.full)}</button></div></header>
<main class="dock"><div class="txt">${text}</div><div class="devs">${phone}${kit}${queue}${owner}</div>
<nav class="nav" aria-label="${e(s.steps[0])}"><ol class="seg">${[0, 1, 2, 3, 4, 5, 6, 7].map((n) => `<li><button type="button" data-go="${n}"><span class="vh">${t('h' + n)}</span></button></li>`).join('')}</ol><div class="nav__b"><button type="button" class="link" data-go="-">${t('back')}</button><button type="button" class="pill" data-go="+">${t('next')}</button><a class="pill live" href="${LIVE}" target="_blank" rel="noopener">${t('live')}</a></div><p class="ear">${icon(I.snd)}${t('sound')}</p></nav></main>
<div id="load" role="status">${img('ph-mark.webp', 64)}<p>${t('load')}</p><div><i></i></div></div><p class="nogl nogl--3d">${t('nogl')}</p><div class="nogl nogl--net"><p>${t('nonet')}</p><button type="button" class="pill" data-do="reload">${t('reload')}</button></div>
<script>${js}</script></body></html>
`
writeFileSync(one ?? join(out, 'plov.html'), html)
console.log(one ?? 'plov.html', (html.length / 1024).toFixed(0) + ' КБ')
