import { createHmac } from 'node:crypto'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase, type Row } from './helpers/fake-supabase'

const store = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => store.db }))

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/tma/data/route'
import { verifyInitData } from '@/lib/telegram/init-data'

const TOKEN = '123:token'
const ADMIN = 900
const OWNER = 500
const NOW = new Date('2026-12-10T09:00:00Z')
const PLOV = '11111111-1111-4111-8111-111111111111'
const RIVAL = '22222222-2222-4222-8222-222222222222'

/** Signs launch data the way Telegram does. */
function launchData(user: { id: number; first_name?: string }, options: { openedAt?: Date; token?: string } = {}) {
  const fields: Record<string, string> = {
    auth_date: String(Math.floor((options.openedAt ?? NOW).getTime() / 1000)),
    query_id: 'q1',
    user: JSON.stringify(user),
  }
  const lines = Object.keys(fields).sort().map((key) => `${key}=${fields[key]}`).join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(options.token ?? TOKEN).digest()
  return new URLSearchParams({ ...fields, hash: createHmac('sha256', secret).update(lines).digest('hex') }).toString()
}

async function open(body: Row) {
  const response = await POST(new NextRequest('https://site.test/api/tma/data', { method: 'POST', body: JSON.stringify(body) }))
  return { status: response.status, data: await response.json() }
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  vi.stubEnv('TELEGRAM_BOT_TOKEN', TOKEN)
  vi.stubEnv('TELEGRAM_ADMIN_IDS', String(ADMIN))
  const scan = (id: string, branch: string, at: string): Row => ({ id, branch_id: branch, scan_type: 'nfc', scanned_at: at })
  store.db = new FakeSupabase({
    companies: [{ id: PLOV, name: 'Plov House', active: true }, { id: RIVAL, name: 'Rival Cafe', active: true }],
    bot_clients: [
      { telegram_id: OWNER, company_id: PLOV, branch_id: null, role: 'owner', full_name: 'Owner', active: true },
      { telegram_id: 501, company_id: PLOV, branch_id: 'bar', role: 'branch_manager', full_name: 'Manager', active: true },
    ],
    branches: [
      { id: 'hall', name: 'Hall', company_id: PLOV, active: true, created_at: '2026-01-01', nfc_url: 'https://site.test/r/nfc/1' },
      { id: 'bar', name: 'Bar', company_id: PLOV, active: true, created_at: '2026-01-01' },
      { id: 'rival', name: 'Rival hall', company_id: RIVAL, active: true, created_at: '2026-01-01' },
    ],
    scan_events: [
      scan('s1', 'hall', '2026-12-09T20:30:00Z'),
      scan('s2', 'bar', '2026-12-09T09:00:00Z'),
      scan('s3', 'rival', '2026-12-09T09:00:00Z'),
    ],
    telegram_settings: [{ company_id: PLOV, chat_id: '500', active: true, notify_daily: true, notify_reviews: false }],
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

describe('launch data from Telegram', () => {
  it('accepts a genuine signature and returns the user', () => {
    expect(verifyInitData(launchData({ id: OWNER, first_name: 'Ali' }), TOKEN, NOW)).toMatchObject({ ok: true, user: { id: OWNER } })
  })

  it('rejects data changed after signing', () => {
    const forged = launchData({ id: OWNER }).replace(String(OWNER), String(ADMIN))
    expect(verifyInitData(forged, TOKEN, NOW)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('rejects data signed with another bot token', () => {
    expect(verifyInitData(launchData({ id: OWNER }, { token: 'other' }), TOKEN, NOW)).toEqual({ ok: false, reason: 'invalid' })
  })

  it('rejects data older than a day', () => {
    const old = launchData({ id: OWNER }, { openedAt: new Date('2026-12-09T08:00:00Z') })
    expect(verifyInitData(old, TOKEN, NOW)).toEqual({ ok: false, reason: 'expired' })
  })

  it.each(['', 'hash=abc', 'user=%7B%7D', 'nonsense'])('rejects %j', (value) => {
    expect(verifyInitData(value, TOKEN, NOW).ok).toBe(false)
  })
})

describe('Mini App data', () => {
  it('shows an owner their own venue', async () => {
    const { data } = await open({ init_data: launchData({ id: OWNER }), period: '7' })
    expect(data).toMatchObject({ ok: true, isDemo: false, company: { name: 'Plov House' }, summary: { scans: { total: 2 } } })
  })

  it('does not let an owner open another venue by its id', async () => {
    const { data } = await open({ init_data: launchData({ id: OWNER }), company_id: RIVAL })
    expect(data.company.name).toBe('Plov House')
    expect(JSON.stringify(data)).not.toContain('Rival')
  })

  it('limits a branch manager to their branch', async () => {
    const { data } = await open({ init_data: launchData({ id: 501 }) })
    expect(data.branches.map((branch: Row) => branch.name)).toEqual(['Bar'])
  })

  it('lets an admin switch venues', async () => {
    const { data } = await open({ init_data: launchData({ id: ADMIN }), company_id: RIVAL })
    expect(data.company.name).toBe('Rival Cafe')
    expect(data.availableCompanies).toHaveLength(2)
  })

  it('ignores a Telegram id sent without a signature and shows only the demo', async () => {
    const { data } = await open({ telegram_id: ADMIN, company_id: RIVAL })
    expect(data).toMatchObject({ ok: true, isDemo: true })
    expect(JSON.stringify(data)).not.toMatch(/Plov|Rival/)
  })

  it('shows the demo, not a real venue, to someone who is not a client', async () => {
    const { data } = await open({ init_data: launchData({ id: 777 }) })
    expect(data.isDemo).toBe(true)
    expect(JSON.stringify(data)).not.toMatch(/Plov|Rival/)
    expect(data.summary.scans.total).toBeGreaterThan(100)
  })

  it('refuses a forged or outdated launch instead of falling back to the demo', async () => {
    expect((await open({ init_data: launchData({ id: OWNER }, { token: 'other' }) })).status).toBe(401)
    expect((await open({ init_data: launchData({ id: OWNER }, { openedAt: new Date('2026-12-01') }) })).status).toBe(401)
  })

  it('gives card links to admins only', async () => {
    expect(JSON.stringify((await open({ init_data: launchData({ id: OWNER }) })).data)).not.toContain('/r/nfc/')
    expect(JSON.stringify((await open({ init_data: launchData({ id: ADMIN }), company_id: PLOV })).data)).toContain('/r/nfc/')
  })

  it('reports the real notification settings', async () => {
    const { data } = await open({ init_data: launchData({ id: OWNER }) })
    expect(data.notifications).toEqual({ daily: true, reviews: false })
  })

  it('counts hours on the Tashkent clock', async () => {
    const { data } = await open({ init_data: launchData({ id: OWNER }), period: '7' })
    const busy = data.hourlyDistribution.filter((entry: Row) => entry.total).map((entry: Row) => entry.hour)
    expect(busy).toEqual(['01:00', '14:00'])
  })
})
