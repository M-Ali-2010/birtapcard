/**
 * Собирает каталог birtapcard.uz в готовые страницы: node site/build.mjs
 * Тексты: content.mjs. Вид: site.css. Поведение: site.js. Картинки лежат в public/site/a.
 */
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { cards, scripts } from './card/build.mjs'
import { words as greetings } from './card/content.mjs'
import { company, languages, more, people } from './content.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '../public/site')
const assets = join(out, 'a')
mkdirSync(assets, { recursive: true })

export const ORIGIN = 'https://www.birtapcard.uz'
const read = (f) => readFileSync(join(here, f), 'utf8')
const hash = (s) => createHash('sha256').update(s).digest('hex').slice(0, 8)
/** Адрес файла с меткой содержимого: браузер хранит его год и всё равно видит новую версию сразу. */
const versions = new Map()
const a = (name) => {
  if (!versions.has(name)) {
    const file = join(assets, name)
    if (!existsSync(file)) throw new Error('Нет файла ' + file)
    versions.set(name, hash(readFileSync(file)))
  }
  return `/site/a/${name}?v=${versions.get(name)}`
}
/** Число и знак процента не разрываются переносом. */
const tidy = (html) => html.replace(/(\d) %/g, '$1\u00a0%').replace(/(\d) (мм|mm)\b/g, '$1\u00a0$2')
const e = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])

const sizes = JSON.parse(read('sizes.json'))
const img = (name, alt = '', attrs = 'loading="lazy"') => {
  const [w, h] = sizes[name] ?? []
  if (!w) throw new Error('Нет размера картинки ' + name)
  const tag = `<img src="${a(name + '.webp')}" width="${w}" height="${h}" alt="${e(alt)}" decoding="async" ${attrs}>`
  // AVIF вдвое легче. Кто его не понимает, берёт WebP
  return existsSync(join(assets, name + '.avif')) ? `<picture><source type="image/avif" srcset="${a(name + '.avif')}">${tag}</picture>` : tag
}
const icon = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`
const phone = (name, alt, attrs) => `<span class="phone"><span class="phone__scr">${img(name, alt, attrs)}</span></span>`

const sprite = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<symbol id="i-call" viewBox="0 0 24 24"><path d="M6.6 3.5 9 3l2 4.8-1.8 1.4a11 11 0 0 0 5.6 5.6l1.4-1.8L21 15l-.5 2.4A3.3 3.3 0 0 1 17 20 14 14 0 0 1 4 7a3.3 3.3 0 0 1 2.6-3.5Z"/></symbol>
<symbol id="i-tg" viewBox="0 0 24 24"><path d="M21 4 3 11l6 2.2L18 7l-7 8 .2 5 3.1-3 4 3L21 4Z"/></symbol>
<symbol id="i-ig" viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17 7h.01"/></symbol>
<symbol id="i-save" viewBox="0 0 24 24"><path d="M12 4v11m-4-4 4 4 4-4M5 19h14"/></symbol>
<symbol id="i-open" viewBox="0 0 24 24"><path d="M8 16 17 7M9 7h8v8"/></symbol>
<symbol id="i-down" viewBox="0 0 24 24"><path d="M12 5v14m-6-6 6 6 6-6"/></symbol>
<symbol id="i-bell" viewBox="0 0 24 24"><path d="M4 18h16M6 18a6 6 0 0 1 12 0M12 9V7m-2 0h4"/></symbol>
<symbol id="i-close" viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></symbol>
<symbol id="i-play" viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5L8 5.5Z"/></symbol>
<symbol id="i-again" viewBox="0 0 24 24"><path d="M19 12a7 7 0 1 1-2.2-5.1M19 4v4h-4"/></symbol>
<symbol id="i-list" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></symbol>
<symbol id="mark" viewBox="0 0 512 512"><path d="M166 214 222 158v220M280 172a74 74 0 0 1 74 74M280 100a146 146 0 0 1 146 146"/></symbol>
</defs></svg>`

const logo = (href, label = 'BirTapCard') => `<a class="logo" href="${href}" aria-label="${label}"><svg class="logo__m" aria-hidden="true"><use href="#mark"/></svg><span>BirTapCard</span></a>`

/** Узоры карты: те же рисунки в примере, в конструкторе и на странице человека. */
export const patterns = {
  arcs: `<svg class="pat" viewBox="0 0 856 540" preserveAspectRatio="xMaxYMin slice" aria-hidden="true">${Array.from({ length: 15 }, (_, i) => `<circle cx="750" cy="30" r="${60 + i * 43}" stroke-width="${i % 3 ? 0.9 : 2.2}"/>`).join('')}</svg>`,
}

function head(t, { title = t.title, desc = t.desc, path = t.path, robots = '', extra = '', theme = '#00ddb1', og = 'og-' + t.lang + '.jpg', css: sheet = 'site.css' } = {}) {
  const css = read(sheet).replace(/url\(([\w-]+\.(?:woff2|webp))\)/g, (_, f) => `url(${a(f)})`)
  const min = css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s*\n\s*/g, '').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':')
  return `<!doctype html><html lang="${t.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${e(title)}</title><meta name="description" content="${e(desc)}">${robots}
<link rel="canonical" href="${ORIGIN}${path === '/' ? '/' : path}"><meta name="theme-color" content="${theme}"><meta name="format-detection" content="telephone=no">
<link rel="icon" href="/icon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32"><link rel="apple-touch-icon" href="/icon-192.png">
<meta property="og:type" content="website"><meta property="og:site_name" content="BirTapCard"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}"><meta property="og:url" content="${ORIGIN}${path}"><meta property="og:image" content="${ORIGIN}${a(og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="preload" href="${a('geologica.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${a('onest.woff2')}" as="font" type="font/woff2" crossorigin>
${extra}<style>${min}</style></head>`
}

function home(t) {
  const alternates = Object.values(languages).map((l) => `<link rel="alternate" hreflang="${l.lang}" href="${ORIGIN}${l.path}">`).join('') + `<link rel="alternate" hreflang="x-default" href="${ORIGIN}/">`
  const ld = { '@context': 'https://schema.org', '@type': 'Organization', name: 'BirTapCard', url: ORIGIN + '/', logo: ORIGIN + '/icon-512.png', description: t.desc, areaServed: 'UZ', sameAs: ['https://www.instagram.com/' + company.ig], founder: people.map((p) => ({ '@type': 'Person', name: p.name[t.lang], jobTitle: p.role[t.lang], telephone: p.tel })), contactPoint: people.map((p) => ({ '@type': 'ContactPoint', telephone: p.tel, contactType: 'sales', availableLanguage: ['ru', 'uz'] })) }
  const uzFirst = t.lang === 'ru' ? `<script>try{var l=localStorage.getItem('lang');if(!l&&/^uz/i.test(navigator.language)||l==='uz')location.replace('/uz'+location.search+location.hash)}catch(e){}</script>` : ''
  const objects = ['arch', 'qurutob', 'person', 'standart', 'hibaby', 'pdp']
  // Живое меню снято на языке страницы: m-plov (узбекский), m-plov-ru, m-plov-en
  const shot = (k) => (t.lang !== 'uz' && existsSync(join(assets, `${k}-${t.lang}.webp`)) ? `${k}-${t.lang}` : k)
  const screens = { arch: shot('m-plov'), qurutob: shot('m-qurutob'), person: t.lang === 'ru' ? 'ali' : 'ali-' + t.lang, standart: 'r-mant', hibaby: 's-hibaby', pdp: 'l-pdp' }
  const R = t.restaurants, V = t.reviews, P = t.person, G = t.goods, W = t.sites, D = t.design, C = t.clients, S = t.services, Q = t.start, K = t.contacts, M = R.sim
  const chapters = ['restaurants', 'reviews', 'person', 'goods', 'sites', 'design', 'clients', 'services', 'contacts']
  const prices = [52000, 12000, 35000, 23000], dishPics = ['d-plov', 'd-somsa', 'd-mastava', 'd-kabob']
  const money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ' ')
  const film = (id, name) => !existsSync(join(assets, id + '.mp4')) ? '' : `<button class="film" type="button" data-film="${a(id + '.mp4')}"><img src="${a(id + '.webp')}" width="540" height="960" alt="" loading="lazy" decoding="async"><span class="film__p">${icon('play')}</span><span class="film__n">${name}</span><span class="sr">${W.play}</span></button>`

  return `${head(t, { extra: alternates + uzFirst + `<link rel="preload" as="image" href="${a(shot('m-qurutob') + '.webp')}" fetchpriority="high">` })}
<body class="home">${sprite}<a class="skip" href="#catalog">${t.skip}</a>
<nav class="index" aria-label="${t.index}">${chapters.map((c) => `<a href="#${c}" class="t-${c}"><span>${t.tabs[c][0]}</span></a>`).join('')}</nav>

<header class="hero">
  <div class="top wrap">${logo(t.path)}<div class="langs" role="group" aria-label="${t.langs}">${Object.values(languages).map((l) => `<a href="${l.path}" hreflang="${l.lang}" data-lang="${l.lang}"${l.lang === t.lang ? ' aria-current="true"' : ''}>${{ ru: 'Рус', uz: 'O‘zb', en: 'Eng' }[l.lang]}</a>`).join('')}</div><a class="top__in" href="/admin">${t.cabinet}</a></div>
  <div class="wrap hero__grid">
    <div class="hero__txt"><h1>${t.hero.h.map((x) => `<span>${x}</span>`).join(' ')}</h1><p>${t.hero.p}</p>
      <div class="acts"><a class="btn btn--ink" href="#contacts" data-who="call">${icon('call')}${t.call}</a><a class="btn btn--line" href="#catalog">${t.browse}${icon('down')}</a></div></div>
    <div class="stage" id="stage"><div class="stage__in">
      ${objects.map((o) => `<button type="button" class="obj obj--${o}" data-scr="${a(screens[o] + '.webp')}" data-cap="${e(t.hero.obj[o])}" aria-label="${e(t.hero.obj[o])}">${img('obj-' + o, '', o === 'qurutob' || o === 'arch' || o === 'standart' ? 'fetchpriority="low"' : 'fetchpriority="low"')}</button>`).join('')}
      <div class="waves" aria-hidden="true"><i></i><i></i><i></i></div>
      <div class="phone phone--hero"><span class="phone__scr"><img src="${a(shot('m-qurutob') + '.webp')}" width="520" height="1125" alt="" fetchpriority="high"></span></div>
    </div><p class="stage__cap"><span aria-live="polite" data-cap-out>${t.hero.obj.qurutob}</span><small>${t.hero.hint}</small></p></div>
  </div>
</header>

${greetings[t.lang] ? `<a class="gift" href="${greetings[t.lang].path}"><span class="wrap"><span class="gift__t"><b>${greetings[t.lang].band[0]}</b><span>${greetings[t.lang].band[1]}</span><i class="btn">${greetings[t.lang].band[2]}</i></span><video muted loop playsinline preload="none" data-poster="${a('gift-band.webp')}" data-live="${a('gift-ng-wait.mp4')}" width="720" height="1280" aria-hidden="true" tabindex="-1"></video></span></a>` : ''}
<main>
<section class="what" id="catalog"><div class="wrap">
  <p class="chosen">${t.chosen[0]} <a href="#clients">Plov City, Qurutob.uz, Mant.uz, PDP EcoSystem</a> ${t.chosen[1]}.</p>
  <h2>${t.what}</h2>
  <ol class="files">${['restaurants', 'reviews', 'person', 'goods', 'sites', 'design'].map((c) => `<li><a class="file t-${c}" href="#${c}"><b>${t.tabs[c][0]}</b><span>${t.tabs[c][1]}</span>${{ restaurants: img('d-plov', '', 'loading="lazy" class="file__plov"'), reviews: img('obj-standart'), person: img('obj-person'), goods: img('obj-hibaby'), sites: `<i class="mini">${phone('s-dunks', '')}${phone('s-mant', '')}</i>`, design: img('obj-navarachi') }[c]}</a></li>`).join('')}</ol>
</div></section>

<section class="ch ch--rest" id="restaurants"><div class="wrap">
  <div class="lead"><h2>${R.h}</h2><p>${R.p}</p></div>
  <div class="sim" id="sim" data-step="guest"><h3>${M.h}</h3><p class="sim__say" aria-live="polite" data-say="${e(JSON.stringify(M.say))}">${M.say.guest}</p>
    <div class="sim__row">
      <div class="dev dev--guest"><div class="phone"><div class="phone__scr g">
        <div class="g__top"><b>Plov City</b><span>${M.table}</span></div>
        <div class="g__menu">${M.dishes.map((d, i) => `<div class="dish" data-price="${prices[i]}">${img(dishPics[i], '')}<div><b>${d}</b><span>${money(prices[i])} ${M.cur}</span></div><div class="qty"><button type="button" data-q="-1" aria-label="${e(d)} −1" disabled>−</button><output>0</output><button type="button" data-q="1" aria-label="${e(d)} +1">+</button></div></div>`).join('')}</div>
        <div class="g__track" hidden><b>${M.yours}</b><ol>${M.status.map((s) => `<li>${s}</li>`).join('')}</ol>${img('d-plov', '')}<p>${M.enjoy}</p></div>
        <div class="g__bot"><button type="button" class="g__call" data-do="call">${icon('bell')}<span data-off="${e(M.callw)}" data-on="${e(M.called)}">${M.callw}</span></button><button type="button" class="g__send" data-do="send" disabled>${M.send}<span data-sum></span></button></div>
      </div></div><span class="dev__n">${M.who.guest}</span></div>
      <div class="dev dev--cook"><div class="tablet"><div class="k">
        <div class="k__top"><b>${M.who.cook}</b><span>${M.queue}: <output data-count>2</output></span></div>
        <div class="k__list"><article class="tick" data-new hidden><header><b>${M.table}</b><span>${M.now}</span></header><ul></ul><button type="button" data-do="cook" data-start="${e(M.start)}" data-ready="${e(M.ready)}">${M.start}</button></article>
          <article class="tick tick--old"><header><b>${t.lang === 'uz' ? '2' + M.other : M.other + ' 2'}</b><span>6 ${M.min}</span></header><ul><li><i>2</i>${M.dishes[1]}</li><li><i>1</i>${M.dishes[2]}</li></ul><em>${M.cooking}</em></article>
          <article class="tick tick--old"><header><b>${t.lang === 'uz' ? '9' + M.other : M.other + ' 9'}</b><span>9 ${M.min}</span></header><ul><li><i>3</i>${M.dishes[0]}</li></ul><em>${M.cooking}</em></article></div>
      </div></div><span class="dev__n">${M.who.cook}</span></div>
      <div class="dev dev--waiter"><div class="phone"><div class="phone__scr w">
        <div class="w__top"><b>${M.who.waiter}</b></div><p class="w__quiet">${M.quiet}${icon('bell')}</p>
        <div class="note" data-note="call" hidden>${icon('bell')}<div><b>${M.table}</b><span>${M.calls}</span></div><button type="button" data-do="go">${M.go}</button></div>
        <div class="note note--food" data-note="food" hidden>${img('d-plov', '')}<div><b>${M.table}</b><span>${M.take}</span></div><button type="button" data-do="bring">${M.bring}</button></div>
      </div></div><span class="dev__n">${M.who.waiter}</span></div>
    </div>
    <button class="btn btn--ink sim__again" type="button" data-do="again" hidden>${icon('again')}${M.again}</button>
  </div>
  <p class="effect">${R.effect}</p>
  <div class="inside"><div><h3>${R.insideH}</h3><ul class="ticks">${R.inside.map((x) => `<li>${x}</li>`).join('')}</ul></div><figure>${img('photo-arch', R.photo)}<figcaption>${R.photo}</figcaption></figure></div>
  <h3>${R.menusH}</h3>
  <div class="menus">${R.menus.map(([k, n, d]) => `<figure>${phone(shot(k), n)}<figcaption><b>${n}</b>${d}</figcaption></figure>`).join('')}</div>
</div></section>

<section class="ch ch--rev" id="reviews"><div class="wrap">
  <div class="rev__a"><div><h2>${V.h}</h2><p class="big">${V.p}</p></div><div class="trio">${img('trio', V.devices.map((d) => d[0]).join(', '))}<ul>${V.devices.map(([n, s, w]) => `<li><b>${n}</b><span>${s}</span>${w}</li>`).join('')}</ul></div></div>
  <div class="rev__b"><figure>${img('photo-hand', V.real)}<figcaption>${V.real}</figcaption></figure><div><h3>${V.screensH}</h3><p>${V.screensP}</p><div class="row4">${[['r-mant', 'Mant Uz'], ['r-brighton', 'Brighton'], ['r-magistr', 'Magistr Cafe'], ['r-hamd', 'HAMD']].map(([k, n]) => `<figure>${phone(k, n)}<figcaption>${n}</figcaption></figure>`).join('')}</div></div></div>
  <div class="rev__c"><div class="case"><h3>${V.caseH}</h3><p>${V.caseP}</p>${img('case-yandex', V.caseH)}<dl>${V.caseN.map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join('')}</dl></div><div><h3>${V.cabH}</h3><ul class="ticks">${V.cab.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
</div></section>

<section class="ch ch--per" id="person"><div class="wrap">
  <div class="lead"><h2>${P.h}</h2><p>${P.p}</p></div>
  <form class="make" id="make" data-msg="${e(P.msg)}" data-style="gold"><div class="make__f"><h3>${P.makeH}</h3>
      <label>${P.name}<input name="name" autocomplete="name" maxlength="34" placeholder="${P.namePh}"></label><label>${P.job}<input name="job" maxlength="36" autocomplete="organization-title" placeholder="${P.jobPh}"></label>
      <fieldset><legend>${P.style}</legend>${Object.entries(P.styles).map(([k, n], i) => `<label class="sw sw--${k}"><input type="radio" name="style" value="${k}"${i ? '' : ' checked'}><span>${n}</span></label>`).join('')}</fieldset>
      <button class="btn btn--mint" type="submit" data-who="write">${icon('tg')}${P.send}</button></div>
    <div class="make__v"><div class="tilt"><div class="pc" data-ph="${e(P.namePh)}" data-jobph="${e(P.jobPh)}">${patterns.arcs}<span class="pc__job">${P.jobPh}</span><b class="pc__name">${P.namePh}</b><svg class="pc__m" aria-hidden="true"><use href="#mark"/></svg></div></div>
      <div class="phone pv"><div class="phone__scr pv__s">${patterns.arcs}<b class="pc__name">${P.namePh}</b><span class="pc__job">${P.jobPh}</span><i>${icon('call')}${P.tel}</i><i>${icon('tg')}Telegram</i><i>${icon('ig')}Instagram</i><em>${P.save}</em></div></div></div></form>
  <div class="per__b"><h3>${P.worksH}</h3><p>${P.worksP}</p></div></div>
  <div class="shelf" tabindex="0" role="group" aria-label="${e(P.worksH)}">${Object.entries(P.works).map(([k, d]) => `<figure>${phone(k, d)}<figcaption>${d}</figcaption></figure>`).join('')}</div>
  <div class="wrap per__c"><ul class="ticks">${P.has.map((x) => `<li>${x}</li>`).join('')}</ul><a class="btn btn--mint" href="/ali">${P.live}${icon('open')}</a></div>
</section>

<section class="ch ch--goods" id="goods"><div class="wrap"><h2>${G.h}</h2><p class="big">${G.p}</p>${img('brands', 'Hi Baby, Picco')}<div class="goods__p">${phone('s-hibaby', 'Hi Baby, Picco')}</div><div class="goods__t"><p>${G.who}</p><ul class="ticks">${G.has.map((x) => `<li>${x}</li>`).join('')}</ul></div></div></section>

<section class="ch ch--sites" id="sites"><div class="wrap"><div class="lead"><h2>${W.h.replace(/Telegram-\S+/, (x) => `<span class="nb">${x}</span>`)}</h2><p>${W.p}</p></div></div>
  <div class="shelf" tabindex="0" role="group" aria-label="${e(W.h)}">${W.works.map(([k, n, d, u]) => `<figure>${phone(k, n)}<figcaption><b>${n}</b>${d}${u ? `<a href="${u}"${u[0] === '/' ? '' : ' target="_blank" rel="noopener"'}>${W.open}${icon('open')}</a>` : ''}</figcaption></figure>`).join('')}</div>
  <div class="wrap duo"><div class="bot"><h3>${W.botH}</h3><p>${W.botP}</p><div class="chat"><b>BirTapCard</b><p>${W.bot[0]}<br><strong>47</strong> ${W.bot[1]}<br><strong>6</strong> ${W.bot[2]}<br>${W.bot[3]}: Oltintepa</p><small>${W.botNote}</small></div></div>
    <div class="films"><h3>${W.filmH}</h3><p>${W.filmP}</p><div>${film(t.lang === 'uz' ? 'film-system-uz' : 'film-system', 'BirTapCard')}${film('film-qurutob', 'Qurutob.uz')}${film('film-plov', 'Plov City')}</div></div></div>
</section>

<section class="ch ch--des" id="design"><div class="wrap"><div class="lead"><h2>${D.h}</h2><p>${D.p}</p></div></div>${img('fan', D.h, 'loading="lazy" class="fan"')}
  <div class="wrap own"><figure>${img('plov-24', D.own)}</figure><div><h3>${D.own}</h3><p>${D.ownP}</p></div></div></section>

<section class="ch ch--cli" id="clients"><div class="wrap"><h2>${C.h}</h2>
  <div class="cli"><article class="cl cl--mant"><h3>${C.big.mant[0]}</h3><p>${C.big.mant[1]}</p><p class="cl__d">${C.big.mant[2]}</p>${phone('s-mant', C.big.mant[0])}${phone('r-mant', '')}</article>
    <article class="cl cl--pdp"><h3>${C.big.pdp[0]}</h3><p>${C.big.pdp[1]}</p><p class="cl__d">${C.big.pdp[2]}</p>${img('obj-pdp', C.big.pdp[0])}</article>
    <article class="cl cl--plov"><h3>${C.big.plov[0]}</h3><p>${C.big.plov[1]}</p><p class="cl__d">${C.big.plov[2]}</p>${img('obj-arch', C.big.plov[0])}</article>
    <article class="cl cl--qur"><h3>${C.big.qurutob[0]}</h3><p>${C.big.qurutob[1]}</p><p class="cl__d">${C.big.qurutob[2]}</p>${img('obj-qurutob', C.big.qurutob[0])}</article></div>
  <h3>${C.moreH}</h3><p class="names">${more.map((n) => `<span>${e(n)}</span>`).join(' ')}</p></div></section>

<section class="ch ch--serv" id="services"><div class="wrap"><div class="lead"><h2>${S.h}</h2><p>${S.p}</p></div>
  <form id="pick" data-msg="${e(S.msg)}" data-picked="${e(S.picked)}" data-none="${e(S.none)}"><div class="groups">${S.groups.map(([g, list]) => `<fieldset><legend>${g}</legend>${list.map((x) => `<label><input type="checkbox" value="${e(x)}"><span>${x}</span></label>`).join('')}</fieldset>`).join('')}</div>
  <div class="pickbar"><output>${S.none}</output><button class="btn btn--mint" type="submit" data-who="write" disabled>${icon('tg')}${S.send}</button></div></form></div></section>

<section class="ch ch--start" id="start"><div class="wrap"><h2>${Q.h}</h2><ol class="steps">${Q.steps.map(([h, p]) => `<li><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
  <div class="faq"><h2>${Q.faqH}</h2><div>${Q.faq.map(([q, x]) => `<details name="faq"><summary>${q}</summary><p>${x}</p></details>`).join('')}</div></div></div></section>
</main>

<footer class="end" id="contacts"><div class="wrap"><div class="lead"><h2>${K.h}</h2><p>${K.p}</p></div>
  <div class="pair">${people.map((p) => `<article><a class="pair__c" href="${p.page}" aria-label="${e(K.page + ': ' + p.name[t.lang])}">${img(p.card, '')}</a><p class="pair__r">${p.role[t.lang]}</p><h3>${p.name[t.lang]}</h3><a class="tel" href="tel:${p.tel}">${p.show}</a><div class="acts"><a class="btn btn--ink" href="https://t.me/${p.tg}" target="_blank" rel="noopener">${icon('tg')}@${p.tg}</a>${p.ig ? `<a class="btn btn--ink" href="https://www.instagram.com/${p.ig}/" target="_blank" rel="noopener">${icon('ig')}@${p.ig}</a>` : ''}<a class="btn btn--line" href="${a(p.id + '.vcf')}">${icon('save')}${K.save}</a></div></article>`).join('')}</div>
  <div class="end__b">${logo(t.path)}<a class="btn btn--ink" href="https://www.instagram.com/${company.ig}/" target="_blank" rel="noopener">${icon('ig')}@${company.ig}</a><a href="/admin">${K.admin}</a><span>© 2026 BirTapCard</span></div></div></footer>

<div class="bar" hidden><a href="#catalog">${icon('list')}${t.menu}</a><a href="#contacts" data-who="call">${icon('call')}${t.call}</a><a href="#contacts" data-who="write">${icon('tg')}${t.write}</a></div>
<dialog id="who" data-call="${e(t.whoCall)}" data-write="${e(t.whoWrite)}"><form method="dialog"><h2></h2><button aria-label="${t.close}">${icon('close')}</button></form>${people.map((p) => `<a data-tel="${p.tel}" data-tg="${p.tg}" href="tel:${p.tel}"><b>${p.name[t.lang]}</b><span>${p.role[t.lang]}</span><em data-show="${p.show}"></em></a>`).join('')}</dialog>
<dialog id="cinema"><video controls playsinline preload="none"></video><form method="dialog"><button aria-label="${t.close}">${icon('close')}</button></form></dialog>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script><script src="${a('site.js')}" defer></script></body></html>`
}

function personPage(p) {
  const t = languages.ru, L = Object.values(languages)
  const words = Object.fromEntries(L.map((l) => [l.lang, { ...l.personPage, name: p.name[l.lang], role: p.role[l.lang] + ', BirTapCard' }]))
  const style = p.id === 'ali' ? 'gold' : 'mint'
  return `${head({ ...t, lang: 'ru' }, { title: `${p.name.ru}, ${p.role.ru.toLowerCase()} BirTapCard`, desc: `${p.name.ru}: ${p.show}, Telegram @${p.tg}. BirTapCard, NFC и QR для бизнеса и людей.`, path: p.page, og: 'og-' + p.id + '.jpg', theme: style === 'gold' ? '#07090c' : '#00ddb1' })}
<body class="me me--${style}">${sprite}<main>${patterns.arcs}<div class="me__in"><div class="langs">${L.map((l) => `<button type="button" data-l="${l.lang}"${l.lang === 'ru' ? ' aria-pressed="true"' : ''}>${{ ru: 'Рус', uz: 'O‘zb', en: 'Eng' }[l.lang]}</button>`).join('')}</div>
<h1 data-w="name">${words.ru.name}</h1><p data-w="role">${words.ru.role}</p>
<nav><a href="tel:${p.tel}">${icon('call')}<span><b data-w="call">${words.ru.call}</b>${p.show}</span></a><a href="https://t.me/${p.tg}">${icon('tg')}<span><b>Telegram</b>@${p.tg}</span></a>${p.ig ? `<a href="https://www.instagram.com/${p.ig}/">${icon('ig')}<span><b>Instagram</b>@${p.ig}</span></a>` : `<a href="https://www.instagram.com/${company.ig}/">${icon('ig')}<span><b>Instagram</b>@${company.ig}</span></a>`}</nav>
<a class="me__save" href="${a(p.id + '.vcf')}">${icon('save')}<span data-w="save">${words.ru.save}</span></a>
<footer><a href="/" data-w="site">${words.ru.site}</a><a href="/#person" data-w="own">${words.ru.own}</a></footer></div></main>
<script>(function(){var W=${JSON.stringify(words).replace(/</g, '\\u003c')},b=[].slice.call(document.querySelectorAll('[data-l]'));function s(l){document.documentElement.lang=l;document.querySelectorAll('[data-w]').forEach(function(n){n.textContent=W[l][n.dataset.w]});b.forEach(function(x){x.setAttribute('aria-pressed',x.dataset.l===l)})}b.forEach(function(x){x.onclick=function(){s(x.dataset.l);try{localStorage.setItem('lang',x.dataset.l)}catch(e){}}});var l;try{l=localStorage.getItem('lang')}catch(e){}l=l||(/^uz/i.test(navigator.language)?'uz':/^en/i.test(navigator.language)?'en':'ru');if(W[l]&&l!=='ru')s(l)})()</script></body></html>`
}

const vcard = (p) => ['BEGIN:VCARD', 'VERSION:3.0', `N;CHARSET=UTF-8:${p.name.en.split(' ').slice(-1)};${p.name.en.split(' ').slice(0, -1).join(' ')};;;`, `FN;CHARSET=UTF-8:${p.name.en}`, 'ORG:BirTapCard', `TITLE:${p.role.en}`, `TEL;TYPE=CELL:${p.tel}`, `URL:${ORIGIN}${p.page}`, `X-SOCIALPROFILE;TYPE=telegram:https://t.me/${p.tg}`, ...(p.ig ? [`X-SOCIALPROFILE;TYPE=instagram:https://www.instagram.com/${p.ig}/`] : []), 'END:VCARD', ''].join('\r\n')

writeFileSync(join(assets, 'site.js'), read('site.js'))
for (const [name, text] of Object.entries(scripts)) writeFileSync(join(assets, name), text)
for (const p of people) { writeFileSync(join(assets, p.id + '.vcf'), vcard(p)); writeFileSync(join(out, p.id + '.html'), personPage(p)) }
for (const [k, t] of Object.entries(languages)) writeFileSync(join(out, k === 'ru' ? 'index.html' : k + '.html'), tidy(home(t)))
for (const [name, html] of Object.entries(cards({ a, e, head, icon, logo, people, sprite }))) writeFileSync(join(out, name), html)
const urls = [...Object.values(languages).map((l) => l.path), ...Object.values(greetings).map((g) => g.path), ...people.map((p) => p.page)]
writeFileSync(join(here, '../public/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${ORIGIN}${u}</loc></url>`).join('\n')}\n</urlset>\n`)
writeFileSync(join(here, '../public/robots.txt'), `User-agent: *\nAllow: /\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /api/\nDisallow: /login\nDisallow: /restaurant-admin\nDisallow: /r/\nSitemap: ${ORIGIN}/sitemap.xml\n`)
console.log('Готово:', Object.keys(languages).length, 'языка,', people.length, 'визитки')
