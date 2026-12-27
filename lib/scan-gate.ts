/**
 * Страница-«шлюз» между сканированием и Google Reviews.
 *
 * Зачем она нужна:
 *  гость приложил телефон → мы записали скан → отправили его в Google.
 *  Дальше страница Google уже не наша, показать там ничего нельзя.
 *  Поэтому мы остаёмся в истории браузера: когда гость закончит с отзывом
 *  и вернётся назад (или переключится обратно во вкладку, если Google
 *  открылся в приложении Карт) — он попадает сюда снова и видит
 *  предложение подписаться на Instagram заведения.
 *
 * Важно: сам этот адрес НЕ пишет событие в базу. Скан фиксируется один раз
 * в /r/nfc/[token] и /r/qr/[token], а сюда можно возвращаться сколько угодно —
 * статистика от этого не поедет.
 */

import { HOME_URL } from '@/lib/site-url'

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export function isShoesMaster(name?: string | null, slug?: string | null, token?: string | null): boolean {
  if (token && (token === 'fb132ed8-298f-40f9-bae6-4c18194c7241' || token === '17dd4885-174d-4e1c-b0fb-e7aa51d6ea65')) {
    return true
  }
  const str = `${name || ''} ${slug || ''}`.toLowerCase()
  return str.includes('shoes-master') || str.includes('shoes master') || str.includes('abdulvali')
}

export function renderScanGate(opts: {
  token: string
  branchName: string
  googleUrl: string
  instagramUrl?: string | null
  yandexUrl?: string | null
  gisUrl?: string | null
  telegramUrl?: string | null
  botUrl?: string | null
  logoUrl?: string | null
  bgUrl?: string | null
}): string {
  const name = escapeHtml(opts.branchName)
  const key = JSON.stringify('btc_gate_' + opts.token)

  // Ссылки подставляются и в href, и в JS — экранируем для обоих контекстов
  const g = escapeHtml(opts.googleUrl)
  const hasIg = !!opts.instagramUrl
  const hasYa = !!opts.yandexUrl
  const hasGis = !!opts.gisUrl
  const hasTg = !!opts.telegramUrl
  const hasBot = !!opts.botUrl
  const tokenJs = JSON.stringify(opts.token)
  const logo = opts.logoUrl ? `<img class="logo" src="${escapeHtml(opts.logoUrl)}" alt="" onerror="this.remove()">` : ''
  const hasFollow = hasIg || hasTg || hasBot

  // Заголовок зависит от того, есть ли Instagram: подписка или только отзывы
  const hasFollowJs = hasFollow ? 'true' : 'false'
  const headingRu = hasFollow
    ? 'Оставьте отзыв<br>и подпишитесь'
    : 'Оставьте, пожалуйста,<br>отзыв о нас'

  const hasBg = !!opts.bgUrl

  const yandexBtn = hasYa ? `
  <a class="btn btn-ya rev" data-k="ya" data-t="yandex" href="${escapeHtml(opts.yandexUrl!)}" target="_blank" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>
    </svg>
    <span id="yaText">Отзыв на Яндекс Картах</span><span class="ok">✓</span>
  </a>
` : ''

  const gisBtn = hasGis ? `
  <a class="btn btn-gis rev" data-k="gis" data-t="gis" href="${escapeHtml(opts.gisUrl!)}" target="_blank" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/>
    </svg>
    <span id="gisText">Отзыв в 2ГИС</span><span class="ok">✓</span>
  </a>
` : ''

  const igBtn = hasIg ? `
  <a class="btn" id="go" data-t="instagram" href="${escapeHtml(opts.instagramUrl!)}" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/>
      <circle cx="12" cy="12" r="4.2"/>
      <circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/>
    </svg>
    <span id="btnText">Подписаться в Instagram</span>
  </a>
` : ''

  const tgBtn = hasTg ? `
  <a class="btn btn-tg" id="tg" data-t="telegram" href="${escapeHtml(opts.telegramUrl!)}" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">
      <path d="M21.6 3.3 2.9 10.4c-.9.35-.88 1.63.03 1.95l4.6 1.6 1.75 5.2c.27.8 1.32.98 1.84.32l2.36-2.98 4.66 3.42c.66.48 1.6.12 1.77-.68l3.06-14.5c.19-.9-.7-1.65-1.37-1.4z"/>
      <path d="m8 13.5 9.5-6.6-6.9 7.6"/>
    </svg>
    <span id="tgText">Наш Telegram-канал</span>
  </a>
` : ''

  const botBtn = hasBot ? `
  <a class="btn btn-bot" id="bot" data-t="bot" href="${escapeHtml(opts.botUrl!)}" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round">
      <rect x="3.5" y="7.5" width="17" height="12.5" rx="4"/>
      <path d="M12 3.5v4"/><circle cx="12" cy="2.6" r="1.1" fill="currentColor" stroke="none"/>
      <circle cx="9" cy="13" r="1.3" fill="currentColor" stroke="none"/>
      <circle cx="15" cy="13" r="1.3" fill="currentColor" stroke="none"/>
      <path d="M9.5 16.6h5"/>
    </svg>
    <span id="botText">Наш Telegram-бот</span>
  </a>
` : ''

  const followBlock = hasFollow ? `
  <div class="or"><span id="orText">и ещё</span></div>
${igBtn}${tgBtn}${botBtn}
  <p class="sub" id="sub">Новости, акции и события — первыми у подписчиков</p>
` : ''

  return `<!DOCTYPE html>
<html lang="ru">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${name}</title>
<style>
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
body{
  min-height:100dvh;display:flex;align-items:center;justify-content:center;
  padding:24px;background:#05070E;color:#EDF2FA;
  font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;
  -webkit-font-smoothing:antialiased;text-align:center
}
body::before{
  content:'';position:fixed;inset:0;z-index:-1;
  background:
    radial-gradient(70vw 50vh at 80% 0%,rgba(0,217,174,.14),transparent 62%),
    radial-gradient(70vw 50vh at 10% 100%,rgba(225,48,108,.12),transparent 62%)
}
.box{width:100%;max-width:340px}
.spin{
  width:34px;height:34px;margin:0 auto 18px;border-radius:50%;
  border:3px solid rgba(255,255,255,.12);border-top-color:#00D9AE;
  animation:s .8s linear infinite
}
@keyframes s{to{transform:rotate(360deg)}}
.muted{color:#8B9BB8;font-size:14px;line-height:1.5}
.muted a{color:#00D9AE}
#panel{display:none}
#panel.on{display:block;animation:up .45s cubic-bezier(.16,1,.3,1) both}
@keyframes up{from{opacity:0;transform:translateY(18px)}}
.ig{
  width:74px;height:74px;margin:0 auto 20px;display:none;border-radius:24px;display:grid;place-items:center;
  background:linear-gradient(135deg,#F9CE34,#EE2A7B 45%,#6228D7);
  box-shadow:0 16px 40px -12px rgba(238,42,123,.6)
}
h1{font-size:23px;line-height:1.25;font-weight:800;letter-spacing:-.03em;margin-bottom:10px}
.name{
  display:inline-block;margin-bottom:18px;padding:6px 14px;border-radius:99px;
  background:rgba(0,217,174,.12);border:1px solid rgba(0,217,174,.28);
  color:#00D9AE;font-size:13px;font-weight:700
}
.sub{color:#8B9BB8;font-size:13.5px;line-height:1.55;margin-top:20px}
.btn{
  display:flex;align-items:center;justify-content:center;gap:9px;
  padding:16px 22px;border-radius:15px;text-decoration:none;
  font-size:16px;font-weight:700;color:#fff;
  background:linear-gradient(135deg,#F9CE34,#EE2A7B 45%,#6228D7);
  box-shadow:0 14px 34px -12px rgba(238,42,123,.65)
}
.btn:active{transform:scale(.975)}
.btn-g{
  background:#fff;color:#1a1a1a;margin-bottom:14px;
  box-shadow:0 14px 34px -14px rgba(255,255,255,.4)
}
.btn-g.done{background:rgba(255,255,255,.09);color:#8B9BB8;box-shadow:none}
.btn-ya{
  background:#FC3F1D;color:#fff;margin-bottom:12px;
  box-shadow:0 14px 34px -14px rgba(252,63,29,.6)
}
.btn-bot{
  background:linear-gradient(135deg,#4F6BED,#3B4FCB);color:#fff;margin-top:12px;
  box-shadow:0 14px 34px -14px rgba(79,107,237,.6)
}
.btn-tg{
  background:linear-gradient(135deg,#2AABEE,#229ED9);color:#fff;margin-top:12px;
  box-shadow:0 14px 34px -14px rgba(34,158,217,.6)
}
.btn-gis{
  background:#00B956;color:#fff;margin-bottom:12px;
  box-shadow:0 14px 34px -14px rgba(0,185,86,.55)
}
.rev.done{
  background:rgba(255,255,255,.07)!important;color:#8B9BB8!important;
  box-shadow:none!important
}
.rev.done .ok{display:inline}
.ok{display:none;margin-left:2px}
.or{
  display:flex;align-items:center;gap:12px;margin:0 0 14px;
  color:#4C5A79;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase
}
.or::before,.or::after{content:'';flex:1;height:1px;background:rgba(255,255,255,.09)}
.skip{
  display:inline-block;margin-top:18px;color:#55637F;font-size:13.5px;
  text-decoration:none;padding:8px 14px
}
.logo{
  width:96px;height:96px;border-radius:50%;object-fit:cover;margin:0 auto 16px;display:block;
  background:#fff;border:2px solid rgba(255,255,255,.14);box-shadow:0 18px 40px -18px rgba(0,0,0,.8)
}
.brand{
  display:inline-flex;flex-direction:column;align-items:center;gap:9px;
  margin-top:36px;text-decoration:none;color:#EDF2FA
}
.brand-row{display:inline-flex;align-items:center;gap:9px}
.brand-mark{
  width:26px;height:26px;border-radius:8px;display:grid;place-items:center;
  background:linear-gradient(135deg,#5CE8C4,#00C89A);box-shadow:0 8px 20px -10px rgba(0,217,174,.7)
}
.brand-mark svg{width:18px;height:18px}
.brand-name{font-size:15.5px;font-weight:800;letter-spacing:-.02em}
.brand-name em{font-style:normal;color:#00D9AE}
.brand-tag{color:#55637F;font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase}
.langs{display:inline-flex;gap:4px;padding:4px;margin-bottom:18px;border-radius:999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}
.lang{
  display:inline-flex;align-items:center;gap:6px;padding:6px 11px;border-radius:999px;border:0;
  background:transparent;color:#8B9BB8;font:700 11.5px/1 inherit;font-family:inherit;letter-spacing:.06em;cursor:pointer;
  -webkit-tap-highlight-color:transparent
}
.lang span{font-size:15px;line-height:1}
.lang.on{background:#EDF2FA;color:#04121C}
.thanks{
  display:inline-flex;align-items:center;gap:7px;margin-bottom:16px;
  color:#00D9AE;font-size:12.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase
}
${hasBg ? `
body.has-bg {
  background-color: #06080E;
}
body.has-bg::before {
  display: none !important;
}
.bg-wallpaper {
  position: fixed;
  inset: 0;
  z-index: -2;
  background-size: cover;
  background-position: center top;
  background-repeat: no-repeat;
  pointer-events: none;
}
.bg-overlay {
  position: fixed;
  inset: 0;
  z-index: -1;
  background: linear-gradient(
    180deg,
    rgba(5, 7, 14, 0.35) 0%,
    rgba(5, 7, 14, 0.50) 40%,
    rgba(5, 7, 14, 0.78) 100%
  );
  backdrop-filter: blur(1.5px);
  -webkit-backdrop-filter: blur(1.5px);
  pointer-events: none;
}
.has-bg .box {
  background: rgba(11, 14, 20, 0.60);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: 28px;
  padding: 24px 20px 22px;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.75), 0 0 0 1px rgba(255, 255, 255, 0.05);
}
.has-bg h1 {
  text-shadow: 0 2px 14px rgba(0, 0, 0, 0.95), 0 0 24px rgba(0, 0, 0, 0.7);
}
.has-bg .thanks {
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.9);
}
.has-bg .name {
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  border: 1px solid rgba(0, 217, 174, 0.5);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
}
.has-bg .sub {
  color: #EDF2FA;
  text-shadow: 0 1px 8px rgba(0, 0, 0, 0.9);
}
.has-bg .langs {
  background: rgba(0, 0, 0, 0.65);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(255, 255, 255, 0.18);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
}
@media (max-height: 720px) {
  body { padding: 12px; }
  .has-bg .box { padding: 18px 16px 16px; border-radius: 22px; }
  h1 { font-size: 20px; margin-bottom: 8px; }
  .name { margin-bottom: 14px; }
  .btn { padding: 14px 18px; font-size: 15px; }
  .brand { margin-top: 22px; }
}
` : ''}
</style>
</head>
<body${hasBg ? ' class="has-bg"' : ''}>
${hasBg ? `
  <div class="bg-wallpaper" style="background-image:url('${escapeHtml(opts.bgUrl!)}');"></div>
  <div class="bg-overlay"></div>
` : ''}
<div class="box">

  <div class="langs" role="group" aria-label="Language">
    <button type="button" class="lang" data-l="ru"><span>🇷🇺</span>RU</button>
    <button type="button" class="lang" data-l="uz"><span>🇺🇿</span>UZ</button>
    <button type="button" class="lang" data-l="en"><span>🇬🇧</span>EN</button>
  </div>

${logo}
  <div class="thanks"><span>★</span><span id="thx">Понравилось у нас?</span></div>

  <h1 id="h">${headingRu}</h1>
  <div class="name">${name}</div>

  <a class="btn btn-g rev" data-k="g" data-t="google" href="${g}" target="_blank" rel="noopener">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1">
      <path d="m12 3 2.6 6.1 6.4.5-4.9 4.2 1.5 6.2L12 16.8 6.4 20l1.5-6.2L3 9.6l6.4-.5z"/>
    </svg>
    <span id="reviewText">Оставить отзыв в Google</span><span class="ok">✓</span>
  </a>
${yandexBtn}${gisBtn}${followBlock}
  <a class="brand" href="${HOME_URL}" target="_blank" rel="noopener">
    <span class="brand-row">
      <span class="brand-mark"><svg viewBox="0 0 512 512" fill="none" stroke="#04121C" stroke-width="46" stroke-linecap="round" stroke-linejoin="round"><path d="M166 214 L222 158 V378"/><path d="M280 172 a74 74 0 0 1 74 74"/><path d="M280 100 a146 146 0 0 1 146 146"/></svg></span>
      <span class="brand-name">Bir<em>Tap</em>Card</span>
    </span>
    <span class="brand-tag" id="brandTag">Одно касание — один отзыв</span>
  </a>
</div>

<script>
(function(){
  var KEY = ${key};
  var $ = function(id){ return document.getElementById(id) };
  var setText = function(id, t){ var e = $(id); if (e) e.textContent = t };

  // Три языка: русский, узбекский, английский. Выбор гостя запоминаем;
  // по умолчанию — язык телефона (ru → RU, uz → UZ, остальное → EN).
  var FOLLOW = ${hasFollowJs};
  var T = {
    ru: { thx: "Понравилось у нас?", h: FOLLOW ? "Оставьте отзыв<br>и подпишитесь" : "Оставьте, пожалуйста,<br>отзыв о нас",
          reviewText: "Оставить отзыв в Google", yaText: "Отзыв на Яндекс Картах", gisText: "Отзыв в 2ГИС", orText: "и ещё",
          btnText: "Подписаться в Instagram", tgText: "Наш Telegram-канал", botText: "Наш Telegram-бот",
          sub: "Новости, акции и события — первыми у подписчиков", brandTag: "Одно касание — один отзыв",
          thanks: "Спасибо за отзыв", hFollow: "Осталось подписаться<br>на нас", hDone: "Спасибо,<br>это очень помогает" },
    uz: { thx: "Bizda yoqdimi?", h: FOLLOW ? "Sharh qoldiring<br>va obuna bo'ling" : "Iltimos, biz haqimizda<br>sharh qoldiring",
          reviewText: "Google'da sharh qoldirish", yaText: "Yandex Xaritalarda sharh", gisText: "2GIS'da sharh", orText: "va yana",
          btnText: "Instagram'da obuna", tgText: "Telegram kanalimiz", botText: "Telegram botimiz",
          sub: "Yangiliklar, aksiyalar va tadbirlar — avval obunachilarga", brandTag: "Bir teginish — bir sharh",
          thanks: "Sharh uchun rahmat", hFollow: "Endi bizga obuna<br>bo'lish qoldi", hDone: "Rahmat,<br>bu juda yordam beradi" },
    en: { thx: "Enjoyed your visit?", h: FOLLOW ? "Leave a review<br>and follow us" : "Please leave us<br>a review",
          reviewText: "Review on Google", yaText: "Review on Yandex Maps", gisText: "Review on 2GIS", orText: "and also",
          btnText: "Follow on Instagram", tgText: "Our Telegram channel", botText: "Our Telegram bot",
          sub: "News, deals and events — followers hear first", brandTag: "One tap — one review",
          thanks: "Thanks for your review", hFollow: "One more thing —<br>follow us", hDone: "Thank you,<br>it really helps" }
  };
  var lang = "en";
  try { lang = localStorage.getItem("btc:lang") || "" } catch(e){}
  if (!T[lang]) {
    var nl = (navigator.language || "").toLowerCase();
    lang = nl.indexOf("ru") === 0 ? "ru" : nl.indexOf("uz") === 0 ? "uz" : "en";
  }
  var reviewed = false;
  function apply(){
    var t = T[lang];
    document.documentElement.lang = lang;
    ["reviewText","yaText","gisText","orText","btnText","tgText","botText","sub","brandTag"].forEach(function(id){ setText(id, t[id]) });
    if (reviewed) { setText("thx", t.thanks); $("h").innerHTML = FOLLOW ? t.hFollow : t.hDone; }
    else { setText("thx", t.thx); $("h").innerHTML = t.h; }
    [].slice.call(document.querySelectorAll(".lang")).forEach(function(b){
      b.classList.toggle("on", b.getAttribute("data-l") === lang);
    });
  }
  [].slice.call(document.querySelectorAll(".lang")).forEach(function(b){
    b.addEventListener("click", function(){
      lang = b.getAttribute("data-l");
      try { localStorage.setItem("btc:lang", lang) } catch(e){}
      apply();
    });
  });
  apply();

  // Считаем нажатия: sendBeacon доживает даже если вкладка тут же уходит на другой сайт
  var TOKEN = ${tokenJs};
  document.addEventListener("click", function(e){
    var a = e.target && e.target.closest ? e.target.closest("[data-t]") : null;
    if (!a) return;
    var body = JSON.stringify({ token: TOKEN, target: a.getAttribute("data-t") });
    try {
      if (navigator.sendBeacon) navigator.sendBeacon("/api/track", body);
      else fetch("/api/track", { method: "POST", body: body, keepalive: true });
    } catch(err){}
  }, true);

  var revs = [].slice.call(document.querySelectorAll(".rev"));

  // Гость уже уходил оставлять отзыв — меняем шапку на благодарность
  function afterReview(){
    reviewed = true;
    apply();
  }

  function mark(a, k){
    a.classList.add("done");
    try { sessionStorage.setItem(KEY + ":" + k, "1") } catch(e){}
  }

  var any = false;
  revs.forEach(function(a){
    var k = a.getAttribute("data-k");
    var was = false;
    try { was = sessionStorage.getItem(KEY + ":" + k) === "1" } catch(e){}
    if (was) { a.classList.add("done"); any = true }
    a.addEventListener("click", function(){
      setTimeout(function(){ mark(a, k); afterReview() }, 900);
    });
  });
  if (any) afterReview();

  // Вернулся во вкладку после отзыва — обновляем вид
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState !== "visible") return;
    var some = false;
    revs.forEach(function(a){
      var k = a.getAttribute("data-k");
      try { if (sessionStorage.getItem(KEY + ":" + k) === "1") { a.classList.add("done"); some = true } } catch(e){}
    });
    if (some) afterReview();
  });
})();
</script>
</body>
</html>`
}
