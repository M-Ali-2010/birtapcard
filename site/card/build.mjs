/**
 * Живые открытки: конструктор (/otkritka, /tabrik) и четыре открытки на каждом языке.
 * Тексты: content.mjs. Вид: card.css. Ссылка с именем: link.mjs. Ролики: public/site/a/gift-*.
 */
import { readFileSync } from 'node:fs'
import { styles, walls, words } from './content.mjs'
import { LIMITS } from './link.mjs'

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
const track = JSON.parse(read('track.json'))
const code = (...files) => files.map((f) => read(f).replace(/^export /gm, '').replace(/\/\*[\s\S]*?\*\/\n?/g, '').replace(/^import .*\n/gm, '')).join('\n')
/** Общий скрипт: ссылка, вывеска, снег, отправка. У каждой страницы своё продолжение. */
export const scripts = { 'gift-view.js': `(()=>{${code('link.mjs', 'scene.js', 'view.js')}})()\n`, 'gift-make.js': `(()=>{${code('link.mjs', 'scene.js', 'make.js')}})()\n` }

const json = (o) => `<script type="application/json" id="data">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`
const only = (o, keys) => Object.fromEntries(keys.map((k) => [k, o[k]]))
const svg = `<symbol id="i-sound" viewBox="0 0 24 24"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11"/></symbol><symbol id="i-mute" viewBox="0 0 24 24"><path d="M4 9.5v5h3.2L12 18.5v-13L7.2 9.5H4Z"/><path d="m16 9.5 5 5m0-5-5 5"/></symbol><symbol id="i-copy" viewBox="0 0 24 24"><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 5.5a2 2 0 0 0-2-2h-7a2.5 2.5 0 0 0-2.5 2.5v7a2 2 0 0 0 2 2"/></symbol><symbol id="i-wa" viewBox="0 0 24 24"><path d="m4 20 1.3-4A8.2 8.2 0 1 1 8.3 19L4 20Z"/><path d="M9 8.5c.3 3.6 2.9 6.2 6.5 6.5l.7-1.8-2-1-1 .9a5.5 5.5 0 0 1-2.3-2.3l.9-1-1-2L9 8.5Z"/></symbol>`

export function cards({ a, e, head, icon, logo, people, sprite }) {
  const defs = sprite.replace('</defs>', svg + '</defs>')
  const dialogs = (t) => `<dialog id="send" aria-labelledby="send-h"><form method="dialog"><h2 id="send-h">${t.sendH}</h2><button aria-label="${t.close}">${icon('close')}</button></form>
<a class="btn" data-to="tg" href="https://t.me/" target="_blank" rel="noopener">${icon('tg')}Telegram</a><a class="btn" data-to="wa" href="https://wa.me/" target="_blank" rel="noopener">${icon('wa')}WhatsApp</a><button class="btn btn--copy" type="button" data-to="copy">${icon('copy')}<span aria-live="polite">${t.copy}</span></button></dialog>
<dialog id="who" aria-labelledby="who-h"><form method="dialog"><h2 id="who-h">${t.whoH}</h2><button aria-label="${t.close}">${icon('close')}</button></form>
${people.map((p) => `<div class="per"><b>${p.name[t.lang]}</b><span>${p.role[t.lang]}</span><a href="tel:${p.tel}">${p.show}</a><a class="btn" data-tg="${p.tg}" href="https://t.me/${p.tg}" target="_blank" rel="noopener">${icon('tg')}Telegram</a></div>`).join('')}</dialog>`
  const alternate = (path) => Object.values(words).map((l) => `<link rel="alternate" hreflang="${l.lang}" href="https://www.birtapcard.uz${l.path}${path}">`).join('')
  const pages = {}
  for (const t of Object.values(words)) {
    const name = t.path.slice(1)
    for (const s of styles) {
      const V = t.view, data = { track: { [s]: track[s] }, words: { ...only(t, ['path', 'share', 'send', 'copy', 'copied', 'nfcMsg', 'giftTo', 'fromL', 'cut', 'view']), styles: { [s]: only(t.styles[s], ['sign', 'alone']) } } }
      pages[`${name}-${s}.html`] = `${head(t, { title: V.title, desc: V.desc, path: `${t.path}/${s}`, robots: '<meta name="robots" content="noindex,noarchive">', css: 'card/card.css', og: `og-gift-${s}.jpg`, theme: walls[s], extra: `<link rel="preload" as="image" href="${a(`gift-${s}-wait.webp`)}" fetchpriority="high">` })}
<body data-style="${s}">${defs}<div class="v">
<main class="scene"><div class="film"><video class="film__wait" muted loop playsinline autoplay preload="auto" poster="${a(`gift-${s}-wait.webp`)}" src="${a(`gift-${s}-wait.mp4`)}" aria-hidden="true" tabindex="-1"></video><video class="film__open" playsinline preload="none" poster="${a(`gift-${s}-loop.webp`)}" data-src="${a(`gift-${s}-open.mp4`)}" aria-hidden="true" tabindex="-1"></video>
<div class="sign"><small></small><b></b></div></div><canvas aria-hidden="true"></canvas>
<div class="v__top">${logo(t.home)}<button class="mute" type="button" aria-label="${V.stop}" hidden>${icon('sound')}${icon('mute')}</button></div>
<div class="gate"><h1>${V.gift}</h1><p class="gate__from"></p><button class="btn" type="button"><span>${V.open}</span></button><small>${V.sound}</small></div>
<div class="end" inert><div class="paper"><p></p><cite></cite></div><nav><button class="btn" type="button" data-do="again" aria-label="${V.again}">${icon('again')}</button><a class="btn" data-do="make" href="${t.path}#${s}">${V.make}</a><button class="btn" type="button" data-do="nfc">${V.nfc}</button></nav></div>
</main></div>${dialogs(t)}${json(data)}<script src="${a('gift-view.js')}" defer></script></body></html>`
    }
    const data = { track, looks: Object.fromEntries(styles.map((s) => [s, { wall: walls[s], loop: a(`gift-${s}-loop.mp4`), poster: a(`gift-${s}-loop.webp`) }])), words: { ...only(t, ['path', 'share', 'copy', 'copied', 'nfcMsg', 'firmMsg']), styles: Object.fromEntries(styles.map((s) => [s, only(t.styles[s], ['sign', 'alone', 'wishes'])])) } }
    pages[`${name}.html`] = `${head(t, { title: t.title, desc: t.desc, path: t.path, css: 'card/card.css', og: `og-${name}.jpg`, theme: walls.ng, extra: alternate('') + `<link rel="preload" as="image" href="${a('gift-ng-loop.webp')}">` })}
<body class="m" data-style="ng">${defs}<div class="m__in"><header class="m__top">${logo(t.home)}<div class="langs" role="group" aria-label="${t.langs}"><span aria-current="true">${t.self}</span><a href="${t.other[0]}" hreflang="${t.lang === 'ru' ? 'uz' : 'ru'}">${t.other[1]}</a></div></header>
<div class="m__head"><h1>${t.h}</h1><p>${t.p}</p></div>
<div class="m__scene"><div class="film"><div class="sign" aria-hidden="true"><small></small><b></b></div></div><canvas aria-hidden="true"></canvas></div>
<main><form class="m__form" id="card"><fieldset class="pick"><legend>${t.pick}</legend>${styles.map((s, i) => `<label><input type="radio" name="style" value="${s}"${i ? '' : ' checked'}><img src="${a(`gift-${s}-t.webp`)}" width="240" height="240" alt="">${t.styles[s].name}</label>`).join('')}</fieldset>
<label class="f">${t.to}<input name="to" maxlength="${LIMITS.to}" placeholder="${e(t.toPh)}" autocomplete="off" enterkeyhint="next"></label>
<label class="f">${t.wish}<textarea name="wish" maxlength="${LIMITS.wish}" rows="6">${e(t.styles.ng.wishes[0])}</textarea></label>
<div class="f__row"><button type="button" data-do="more">${icon('again')}${t.more}</button><span><span class="sr">${t.left}</span><span data-left></span></span></div>
<label class="f">${t.from}<input name="from" maxlength="${LIMITS.from}" placeholder="${e(t.fromPh)}" autocomplete="given-name" enterkeyhint="done"></label>
<div class="m__go"><button class="btn" type="submit">${icon('tg')}${t.send}</button><button class="btn btn--line" type="button" data-do="look">${icon('play')}${t.look}</button></div>
<p class="m__note">${t.secret}</p></form>
<section class="m__nfc"><h2>${t.nfcH}</h2><p>${t.nfcP}</p><div class="acts"><button class="btn" type="button" data-do="nfc">${t.nfc}</button></div><p>${t.firm}</p><div class="acts"><button class="btn btn--line" type="button" data-do="firm">${t.firmB}</button><a class="btn btn--line" href="${t.home}">${t.site}</a></div></section></main></div>
${dialogs(t)}${json(data)}<script src="${a('gift-make.js')}" defer></script></body></html>`
  }
  return pages
}
