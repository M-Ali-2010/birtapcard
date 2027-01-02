import { describe, expect, it } from 'vitest'
import { unstable_doesMiddlewareMatch, unstable_getResponseFromNextConfig, getRewrittenUrl, getRedirectUrl } from 'next/experimental/testing/server'
import nextConfig from '@/next.config'
import { config } from '@/proxy'
import { linkOrigin, siteUrl } from '@/lib/site-url'

const HOME = 'https://www.birtapcard.uz', OLD = 'https://birtapcard.vercel.app'
const seen = (url: string) => unstable_doesMiddlewareMatch({ config, nextConfig, url, headers: { host: new URL(url).host } })
const answer = (url: string) => unstable_getResponseFromNextConfig({ url, nextConfig, headers: { host: new URL(url).host } })

describe('the catalogue on our own domain', () => {
  it.each([[HOME], ['https://birtapcard.uz']])('%s/ is the catalogue', async (host) => {
    expect(getRewrittenUrl(await answer(host + '/'))).toBe(host + '/site/index.html')
  })
  it('the old address keeps its first page', async () => {
    expect(getRewrittenUrl(await answer(OLD + '/'))).toBe(null)
  })
  it.each([['/uz', '/site/uz.html'], ['/en', '/site/en.html'], ['/ali', '/site/ali.html'], ['/alim', '/site/alim.html'], ['/plov', '/site/plov.html']])('%s', async (from, to) => {
    expect(getRewrittenUrl(await answer(HOME + from))).toBe(HOME + to)
  })
  it('/admin leads to the cabinet', async () => {
    expect(getRedirectUrl(await answer(HOME + '/admin'))).toBe(HOME + '/dashboard')
  })
  it('the old presentation stays on the old address and gives way to the catalogue on the new one', async () => {
    expect(getRewrittenUrl(await answer(OLD + '/info'))).toBe(OLD + '/info.html')
    expect(getRedirectUrl(await answer(HOME + '/info'))).toBe(HOME + '/')
  })
})

describe('the login check does not slow the catalogue down', () => {
  it.each(['/', '/uz', '/en', '/ali', '/alim', '/plov', '/site/plov.html', '/site/a/ph-hall.bin', '/site/index.html', '/site/a/site.js', '/site/a/onest.woff2', '/site/a/film-plov.mp4', '/site/a/ali.vcf', '/robots.txt', '/sitemap.xml'])('%s', (path) => {
    expect(seen(HOME + path)).toBe(false)
  })
})

describe('the login check still guards everything else', () => {
  it.each(['/dashboard', '/login', '/branches', '/users', '/english', '/alibaba', '/uzbek', '/api/users/manage', '/restaurant-admin/x/orders', '/r/qr/abc', '/restaurant/qurutob/table/1', '/plov/admin', '/plov2', '/plovcity', '/plov-city'])('%s', (path) => {
    expect(seen(HOME + path)).toBe(true)
    expect(seen(OLD + path)).toBe(true)
  })
  it('the first page of the old address', () => expect(seen(OLD + '/')).toBe(true))
})

describe('new links use our own domain', () => {
  it.each([[undefined], [''], ['https://birtapcard.vercel.app'], ['https://birtapcard.vercel.app/']])('setting %s', (setting) => {
    expect(siteUrl(setting)).toBe('https://birtapcard.uz')
  })
  it('another address in the settings wins', () => expect(siteUrl('https://menu.example.uz/')).toBe('https://menu.example.uz'))
  it.each([
    ['https://birtapcard.vercel.app', 'https://birtapcard.uz'], ['https://www.birtapcard.uz', 'https://birtapcard.uz'], ['https://birtapcard-git-x.vercel.app', 'https://birtapcard.uz'],
    ['http://localhost:3000', 'http://localhost:3000'], ['http://192.168.1.4:3000', 'http://192.168.1.4:3000'],
  ])('codes made at %s lead to %s', (origin, link) => expect(linkOrigin(origin, undefined)).toBe(link))
})
