/* Поведение каталога. Без него страница читается целиком, ссылки и телефоны работают. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? Math.min(ms, 40) : ms))
  $$('[data-lang]').forEach((a) => a.addEventListener('click', () => { try { localStorage.setItem('lang', a.dataset.lang) } catch {} a.hash = location.hash }))

  /* Тяжёлое, чего не видно сразу, ждёт, пока откроется первый экран */
  const loaded = () => { document.documentElement.classList.add('is-loaded'); $$('video[data-poster]').forEach((v) => { v.poster = v.dataset.poster }) }
  document.readyState === 'complete' ? loaded() : addEventListener('load', loaded)

  /* Первый экран: телефон подносят к карточке, и открывается её настоящая страница */
  const stage = $('#stage'), phone = $('.phone--hero'), scr = $('.phone__scr', phone), waves = $('.waves'), cap = $('[data-cap-out]'), objs = $$('.obj')
  let busy = false, touched = false, seen = true, turn = 0
  async function tap(obj) {
    if (busy) return
    busy = true
    const box = $('.stage__in').getBoundingClientRect(), o = obj.getBoundingClientRect(), ph = phone.getBoundingClientRect()
    const x = o.left + o.width / 2 - box.left, y = o.top + o.height / 2 - box.top
    const next = new Image(); next.src = obj.dataset.scr; next.alt = ''
    const ready = next.decode ? next.decode().catch(() => {}) : Promise.resolve()
    objs.forEach((b) => b.classList.toggle('is-on', b === obj))
    const dx = x - (ph.left - box.left + ph.width / 2), dy = y - (ph.top - box.top + ph.height * .12)
    phone.style.transform = `translate(${dx * .72}px,${dy * .72}px) rotate(${dx < 0 ? -11 : 11}deg) scale(.8)`
    await wait(400)
    waves.style.transform = `translate(${x}px,${y}px)`; waves.classList.remove('go'); void waves.offsetWidth; waves.classList.add('go')
    if (touched && navigator.vibrate) try { navigator.vibrate(14) } catch {}
    await Promise.race([Promise.all([ready, wait(170)]), wait(2500)])
    const old = [...scr.children]; next.className = 'is-new'; scr.append(next); cap.textContent = obj.dataset.cap
    phone.style.transform = ''
    await wait(640); old.forEach((n) => n.remove()); next.className = ''; busy = false
  }
  objs.forEach((o) => o.addEventListener('click', () => { touched = true; tap(o) }))
  /* Экраны карточек подгружаются заранее, когда страница уже открылась: касание отвечает сразу */
  addEventListener('load', () => setTimeout(() => objs.forEach((o) => { new Image().src = o.dataset.scr }), 900))
  if ('IntersectionObserver' in window) new IntersectionObserver(([x]) => { seen = x.isIntersecting }, { threshold: .35 }).observe(stage)
  if (!calm) { const order = [0, 3, 2, 4, 5, 1]; const next = () => { if (!touched) { if (seen && !document.hidden) tap(objs[order[turn++ % 6]]); setTimeout(next, 3900) } }; setTimeout(next, 1500) }

  /* Сценка: гость, повар и официант */
  const sim = $('#sim')
  if (sim) {
    const say = $('.sim__say', sim), lines = JSON.parse(say.dataset.say), row = $('.sim__row', sim), first = $('.g__menu', sim).cloneNode(true)
    const el = { send: $('[data-do=send]', sim), call: $('[data-do=call]', sim), cook: $('[data-do=cook]', sim), fresh: $('[data-new]', sim), count: $('[data-count]', sim), menu: $('.g__menu', sim), bot: $('.g__bot', sim), track: $('.g__track', sim), quiet: $('.w__quiet', sim), again: $('.sim__again', sim), nCall: $('[data-note=call]', sim), nFood: $('[data-note=food]', sim) }
    const sum = $('[data-sum]', sim), cur = $('.dish span', sim).textContent.replace(/[\d\s]/g, ''), money = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0')
    const go = (step, dev) => {
      sim.dataset.step = step; say.textContent = lines[step]
      const d = $('.dev--' + dev, sim)
      if (row.scrollWidth > row.clientWidth + 8) row.scrollTo({ left: d.offsetLeft - (row.clientWidth - d.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' })
    }
    const next = (b) => { $$('.is-next', sim).forEach((x) => x.classList.remove('is-next')); if (b) b.classList.add('is-next') }
    const stageOf = (n) => $$('li', el.track).forEach((l, i) => l.classList.toggle('is-done', i <= n))
    const total = () => { let n = 0, s = 0; $$('.dish', sim).forEach((d) => { const q = +$('output', d).textContent; n += q; s += q * d.dataset.price }); el.send.disabled = !n; sum.textContent = n ? money(s) + '\u00a0' + cur : ''; return n }
    const quiet = () => { el.quiet.hidden = !(el.nCall.hidden && el.nFood.hidden) }
    let ordered = false
    sim.addEventListener('click', async (ev) => {
      const q = ev.target.closest('[data-q]')
      if (q) { const d = q.closest('.dish'), out = $('output', d), v = Math.max(0, Math.min(9, +out.textContent + +q.dataset.q)); out.textContent = v; $('[data-q="-1"]', d).disabled = !v; next(total() ? el.send : null); return }
      const b = ev.target.closest('[data-do]'); if (!b || b.disabled) return
      const act = b.dataset.do
      if (act === 'send') {
        ordered = true; $('ul', el.fresh).replaceChildren(...$$('.dish', sim).filter((d) => +$('output', d).textContent).map((d) => { const li = document.createElement('li'), i = document.createElement('i'); i.textContent = $('output', d).textContent; li.append(i, $('b', d).textContent); return li }))
        el.menu.hidden = true; el.send.hidden = true; el.track.hidden = false; stageOf(0); next(null)
        await wait(900); go('cook', 'cook'); await wait(300); el.fresh.hidden = false; el.count.textContent = 3; next(el.cook)
      } else if (act === 'cook') {
        if (!el.fresh.classList.contains('is-hot')) { el.fresh.classList.add('is-hot'); el.cook.textContent = el.cook.dataset.ready; stageOf(1) }
        else { next(null); stageOf(2); el.fresh.hidden = true; el.count.textContent = 2; await wait(500); go('waiter', 'waiter'); await wait(300); el.nFood.hidden = false; quiet(); next($('[data-do=bring]', sim)) }
      } else if (act === 'bring') {
        next(null); el.nFood.hidden = true; quiet(); await wait(400); go('done', 'guest'); stageOf(3); await wait(300); el.track.classList.add('is-served'); await wait(900); el.again.hidden = false
      } else if (act === 'call') {
        if (el.call.classList.contains('is-on') || !el.nCall.hidden) return
        el.nCall.hidden = false; quiet(); if (!ordered) { go('call', 'waiter'); next($('[data-do=go]', sim)) }
      } else if (act === 'go') {
        el.nCall.hidden = true; quiet(); const s = $('span', el.call); s.textContent = s.dataset.on; el.call.classList.add('is-on'); next(null)
        if (!ordered) { await wait(500); go('guest', 'guest') } setTimeout(() => { s.textContent = s.dataset.off; el.call.classList.remove('is-on') }, 5000)
      } else if (act === 'again') {
        ordered = false; el.again.hidden = true; el.track.hidden = true; el.track.classList.remove('is-served'); el.menu.replaceChildren(...first.cloneNode(true).children); el.menu.hidden = false; el.send.hidden = false
        el.fresh.classList.remove('is-hot'); el.cook.textContent = el.cook.dataset.start; total(); go('guest', 'guest')
      }
    })
    const one = $('.dish [data-q="1"]', sim); if (one) one.classList.add('is-next')
  }

  /* Конструктор визитки */
  const make = $('#make')
  if (make) {
    /* Имя всегда помещается целиком: меряем самое длинное слово и подбираем размер */
    const ruler = document.createElement('canvas').getContext('2d')
    const fit = (n, size, room) => { ruler.font = '750 100px Geo, One, sans-serif'; const w = Math.max(...n.split(/\s+/).map((x) => ruler.measureText(x).width)) / 100; return Math.min(size, room / (w + 1)) + 'cqw' }
    const pc = $('.pc', make), set = () => {
      const n = make.elements.name.value.trim() || pc.dataset.ph, j = make.elements.job.value.trim() || pc.dataset.jobph
      $$('.pc__name', make).forEach((x) => { x.textContent = n; x.style.fontSize = x.closest('.pv') ? fit(n, 13, 88) : fit(n, 9.2, 80) })
      $$('.pc__job', make).forEach((x) => { x.textContent = j }); make.dataset.style = make.elements.style.value
    }
    make.addEventListener('input', set)
    make.message = () => { const s = $(`.sw--${make.elements.style.value} span`, make).textContent; return make.dataset.msg.replace('{name}', make.elements.name.value.trim() || '…').replace('{job}', make.elements.job.value.trim() || '…').replace('{style}', s) }
    if (!calm && matchMedia('(hover:hover)').matches) { const v = $('.make__v'); v.addEventListener('pointermove', (e) => { const r = v.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; pc.style.setProperty('--ry', x * 26 + 'deg'); pc.style.setProperty('--rx', -y * 22 + 'deg'); pc.style.setProperty('--gx', x * 160 + '%') }); v.addEventListener('pointerleave', () => ['--rx', '--ry', '--gx'].forEach((p) => pc.style.removeProperty(p))) }
  }

  /* Список услуг собирается в одно сообщение */
  const pick = $('#pick')
  if (pick) {
    const out = $('output', pick), btn = $('.btn', pick), chosen = () => $$('input:checked', pick).map((i) => i.value)
    const upd = () => { const n = chosen().length; out.textContent = n ? `${pick.dataset.picked}: ${n}` : pick.dataset.none; btn.disabled = !n }
    pick.addEventListener('change', upd); upd(); pick.message = () => pick.dataset.msg + chosen().join(', ') + '.'
  }

  /* Кому позвонить или написать */
  const who = $('#who')
  const ask = (kind, text) => {
    $('h2', who).textContent = who.dataset[kind]
    $$('a', who).forEach((a) => { const call = kind === 'call'; a.href = call ? 'tel:' + a.dataset.tel : `https://t.me/${a.dataset.tg}` + (text ? '?text=' + encodeURIComponent(text) : ''); a.target = call ? '' : '_blank'; a.rel = 'noopener'; const em = $('em', a); em.dataset.phone ||= em.dataset.show; em.dataset.show = call ? em.dataset.phone : '@' + a.dataset.tg })
    who.showModal()
  }
  if (who.showModal) {
    $$('a[data-who]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); ask(a.dataset.who) }))
    who.addEventListener('click', (e) => { if (e.target === who || e.target.closest('a')) who.close() })
  }
  ;[make, pick].forEach((f) => f && f.addEventListener('submit', (e) => { e.preventDefault(); ask('write', f.message()) }))

  /* Живая картинка идёт, только пока её видно */
  if (!calm && 'IntersectionObserver' in window) $$('video[data-live]').forEach((v) => new IntersectionObserver(([x]) => { if (!x.isIntersecting) return v.pause(); if (!v.src) v.src = v.dataset.live; v.play().catch(() => {}) }, { rootMargin: '60px' }).observe(v))

  /* Ролики */
  const cinema = $('#cinema'), video = $('video', cinema)
  $$('[data-film]').forEach((b) => b.addEventListener('click', () => { video.src = b.dataset.film; video.poster = $('img', b).src; cinema.showModal(); video.play().catch(() => {}) }))
  cinema.addEventListener('close', () => { video.pause(); video.removeAttribute('src'); video.load() })
  cinema.addEventListener('click', (e) => { if (e.target === cinema) cinema.close() })

  /* Закладки и нижняя панель */
  const bar = $('.bar'), marks = $$('.index a')
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([x]) => { bar.hidden = x.isIntersecting }, { rootMargin: '-40% 0px 0px' }).observe($('.hero'))
    /* В списке услуг внизу своя панель «Отправить», вторая только мешает */
    if (pick) new IntersectionObserver(([x]) => document.documentElement.classList.toggle('is-picking', x.isIntersecting), { rootMargin: '0px 0px -84px' }).observe(pick)
    const io = new IntersectionObserver((list) => list.forEach((x) => { if (x.isIntersecting) marks.forEach((m) => m.classList.toggle('is-on', m.hash === '#' + x.target.id)) }), { rootMargin: '-49% 0px -50%' })
    marks.forEach((m) => { const s = $(m.hash); if (s) io.observe(s) })
  }
})()
