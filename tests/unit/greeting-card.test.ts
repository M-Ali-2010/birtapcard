import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig, getRedirectUrl, getRewrittenUrl } from 'next/experimental/testing/server'
import nextConfig from '@/next.config'
import { config } from '@/proxy'
import { LIMITS, pack, unpack } from '../../site/card/link.mjs'
import { styles, words } from '../../site/card/content.mjs'

const HOME = 'https://www.birtapcard.uz', OLD = 'https://birtapcard.vercel.app'
const answer = (url: string) => unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } })
const seen = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig, url, headers: { host: new URL(url).host } })

describe('the greeting travels inside its own link', () => {
  it.each([
    [{ to: 'Малика', from: 'Мухаммад Али', wish: 'Пусть всё получится!\nОбнимаю.' }],
    [{ to: 'Gulnoza opa', from: 'Alim', wish: 'Yangi yilingiz muborak! Baxt, sog‘lik va omad tilayman.' }],
    [{ to: 'Ўктам ака', from: 'Қодир', wish: 'Соғлик ва ҳузур тилайман' }],
    [{ to: 'Аня 🎄', from: '', wish: 'С праздником ❤️' }],
    [{ to: '', from: '', wish: '' }],
  ])('%j', (card) => expect(unpack(pack(card))).toEqual(card))

  it('typed apostrophes become real Uzbek letters', () => {
    expect(unpack(pack({ to: "O'g`iloy", from: "Ma'mura", wish: "Tug'ilgan kuningiz bilan, san’at ustasi" }))).toEqual({ to: 'O‘g‘iloy', from: 'Ma’mura', wish: 'Tug‘ilgan kuningiz bilan, san’at ustasi' })
  })
  it('stays short: an ordinary wish fits an NFC chip of 504 bytes', () => {
    const wish = 'Пусть в новом году рядом будут те, кого вы любите, а работа приносит радость. Здоровья вам и вашей семье, удачи во всех делах и много светлых дней!'
    expect((HOME + '/otkritka/rahmat#' + pack({ to: 'Александра', from: 'Мухаммад Али', wish })).length).toBeLessThan(330)
  })
  it('has only letters that messengers keep in a link, and ends with a letter', () => {
    for (let i = 0; i < 60; i++) expect(pack({ to: 'Ы'.repeat(i % 20), from: 'z', wish: 'ю?'.repeat(i) })).toMatch(/^[A-Za-z0-9_-]*[a-z]$/)
  })
  it('cuts what is too long instead of failing', () => {
    const c = unpack(pack({ to: 'я'.repeat(90), from: 'б'.repeat(90), wish: 'в'.repeat(900) }))!
    expect([c.to.length, c.from.length, c.wish.length]).toEqual([LIMITS.to, LIMITS.from, LIMITS.wish])
  })
  it('does not cut an emoji in half', () => {
    const c = unpack(pack({ to: 'a' + '🎁'.repeat(40), from: '', wish: '' }))!
    expect(c.to).toMatch(/^a(🎁)+$/u)
  })
  it.each([[''], ['#'], ['abc'], ['%%%'], ['1'], ['1zzzz'], ['9QUJDx'], ['1' + 'A'.repeat(7)]])('a damaged link «%s» is not a card', (s) => expect(unpack(s)).toBe(null))
  it('a link that lost its end is noticed', () => expect(unpack(pack({ to: 'Малика', from: 'Али', wish: 'Счастья!' }).slice(0, -3))).toBe(null))
})

describe('the pages of the cards', () => {
  it.each([['/otkritka', '/site/otkritka.html'], ['/tabrik', '/site/tabrik.html'], ...styles.flatMap((s) => [[`/otkritka/${s}`, `/site/otkritka-${s}.html`], [`/tabrik/${s}`, `/site/tabrik-${s}.html`]])])('%s', async (from, to) => {
    expect(getRewrittenUrl(await answer(HOME + from))).toBe(HOME + to)
    expect(getRewrittenUrl(await answer(OLD + from))).toBe(OLD + to)
    expect(seen(HOME + from)).toBe(false)
    expect(existsSync(join(process.cwd(), 'public', to))).toBe(true)
  })
  it.each([['/otkritka/xyz', '/otkritka'], ['/tabrik/ngg', '/tabrik']])('a mistyped card %s leads to the maker, not to the login page', async (from, to) => {
    expect(getRedirectUrl(await answer(HOME + from))).toBe(HOME + to)
  })
  it('a right address is not redirected', async () => expect(getRedirectUrl(await answer(HOME + '/tabrik/ng'))).toBe(null))
  it('the login check still guards similar addresses', () => {
    for (const p of ['/otkritka/ng/admin', '/otkritkas', '/tabriklar', '/dashboard']) expect(seen(HOME + p)).toBe(true)
  })
  it('every file that a card needs is there', () => {
    for (const s of styles) for (const l of ['otkritka', 'tabrik']) {
      const html = readFileSync(join(process.cwd(), `public/site/${l}-${s}.html`), 'utf8')
      const files = [...html.matchAll(/\/site\/a\/([\w.-]+)\?v=/g)].map((m) => m[1])
      expect(files.length).toBeGreaterThan(5)
      for (const f of files) expect(existsSync(join(process.cwd(), 'public/site/a', f)), f).toBe(true)
      expect(html).toContain('<meta name="robots" content="noindex')
    }
  })
  it('ready wishes fit the limit in both languages', () => {
    for (const w of Object.values(words)) for (const s of styles) {
      expect(w.styles[s].wishes.length).toBeGreaterThanOrEqual(4)
      for (const x of w.styles[s].wishes) expect(x.length).toBeLessThanOrEqual(LIMITS.wish)
    }
  })
})
