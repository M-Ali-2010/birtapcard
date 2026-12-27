import { readFileSync } from 'node:fs'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase } from './helpers/fake-supabase'
import { spyOnTelegram } from './helpers/telegram-spy'

const store = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => store.db }))

import { handleCallback } from '@/lib/telegram/callbacks/router'
import { handleMessage } from '@/lib/telegram/router'

const ADMIN = 900
const OWNER = 500
const GUEST = 700

let db: FakeSupabase
let telegram: ReturnType<typeof spyOnTelegram>

const write = (text: string, from: number) => handleMessage({ message_id: 1, from: { id: from, first_name: 'Ali' }, chat: { id: from }, text })
const press = (data: string, from: number) => handleCallback({ id: 'cb', from: { id: from }, message: { message_id: 1, chat: { id: from } }, data })
const shownTo = (chat: number) => telegram.sentTo(chat).map((call) => call.body.text).join('\n')

beforeEach(() => {
  vi.stubEnv('TELEGRAM_BOT_TOKEN', '1:token')
  vi.stubEnv('TELEGRAM_ADMIN_IDS', String(ADMIN))
  vi.stubEnv('REPORTS_HOURLY', '')
  telegram = spyOnTelegram()
  db = new FakeSupabase({
    companies: [{ id: 'plov', name: 'Plov House' }],
    bot_clients: [{ telegram_id: OWNER, company_id: 'plov', branch_id: null, role: 'owner', full_name: 'Owner', active: true }],
    telegram_settings: [{ id: 't1', company_id: 'plov', chat_id: String(OWNER), report_hour: 8, notify_daily: true, active: true }],
    branches: [
      { id: 'b1', name: 'Office', company_id: 'plov', paid_until: null, active: true, companies: { name: 'Plov House' } },
      { id: 'b2', name: 'Hall', company_id: 'plov', paid_until: '2020-01-01T00:00:00Z', active: true, companies: { name: 'Plov House' } },
    ],
  })
  store.db = db
})

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('public screens', () => {
  it('delivers the contact screen with a phone number to tap', async () => {
    await write('🆘 Связаться с нами', GUEST)
    expect(shownTo(GUEST)).toContain('+998 95 731 30 41')
  })

  it.each(['/start', '🚀 Что это', '💳 Тарифы', '🆘 Связаться с нами', '/support'])('uses only links Telegram accepts: %s', async (text) => {
    await write(text, GUEST)
    const links = telegram.buttons().flatMap((button) => button.url ?? [])
    expect(links.filter((link) => !/^(https?|tg):\/\//.test(link))).toEqual([])
  })
})

describe('plans', () => {
  /** Yearly prices on the /info page, e.g. "600 000". */
  const sitePrices = [...readFileSync('public/info.html', 'utf8').matchAll(/class="tier-sum"><b>([^<]+)<\/b>/g)]
    .map((match) => match[1].replaceAll('&nbsp;', ' '))

  it('sells exactly the plans the site sells', async () => {
    await write('💳 Тарифы', GUEST)
    const botPrices = shownTo(GUEST).match(/\d[\d ]*000(?= сум \/ год)/g)
    expect(botPrices).toEqual(sitePrices)
  })

  it.each(['start', 'pro'])('opens the %s plan with its site price', async (plan) => {
    await press(`sales:plan:${plan}`, GUEST)
    expect(sitePrices.some((price) => shownTo(GUEST).includes(`${price} сум / год`))).toBe(true)
  })

  it('answers an old button of the dropped plan with the current plans', async () => {
    await press('sales:plan:business', GUEST)
    expect(shownTo(GUEST)).not.toContain('900 000')
    expect(telegram.buttons().map((button) => button.callback_data)).toContain('sales:plan:pro')
  })
})

describe('opening the Mini App', () => {
  // Telegram passes no user to a Mini App opened from the lower keyboard, so it could not know who it is.
  it.each([['guest', GUEST], ['owner', OWNER], ['admin', ADMIN]])('is never done straight from the lower keyboard (%s)', async (_who, from) => {
    await write('/start', from)
    expect(telegram.lowerKeyboard().length).toBeGreaterThan(0)
    expect(telegram.lowerKeyboard().filter((button) => button.web_app)).toEqual([])
  })

  it.each([['📱 Попробовать Demo App', GUEST], ['📱 Открыть Mini App', OWNER]])('works from the button under the reply: %s', async (text, from) => {
    await write(text, from)
    expect(telegram.buttons().some((button) => button.web_app?.url.endsWith('/tma'))).toBe(true)
  })
})

describe('report time', () => {
  it('does not offer an hour while the job runs once a morning', async () => {
    await write('🔔 Отчёт', OWNER)
    expect(shownTo(OWNER)).toContain('08:00')
    expect(telegram.buttons().filter((button) => button.callback_data?.startsWith('notify_hour:'))).toEqual([])
  })

  it('explains it to someone who presses an old hour button and keeps the setting', async () => {
    await press('notify_hour:20', OWNER)
    expect(db.tables.telegram_settings[0].report_hour).toBe(8)
    expect(JSON.stringify(telegram.calls)).toContain('08:00')
  })

  it('offers hours again when the job runs every hour', async () => {
    vi.stubEnv('REPORTS_HOURLY', '1')
    await write('🔔 Отчёт', OWNER)
    expect(telegram.buttons().some((button) => button.callback_data === 'notify_hour:20')).toBe(true)
  })
})

describe('subscriptions for the admin', () => {
  it('does not call a card without a term expired', async () => {
    await press('sub_adm:f:expired', ADMIN)
    const cards = telegram.buttons().map((button) => button.text).join('\n')
    expect(cards).toContain('Hall')
    expect(cards).not.toContain('Office')
  })
})
