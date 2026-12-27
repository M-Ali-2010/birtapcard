import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase, type Row } from './helpers/fake-supabase'
import { spyOnTelegram } from './helpers/telegram-spy'

const store = vi.hoisted(() => ({ db: null as unknown }))
vi.mock('@supabase/supabase-js', () => ({ createClient: () => store.db }))

import { handleCallback } from '@/lib/telegram/callbacks/router'
import { handleMessage } from '@/lib/telegram/router'

const TOKEN = '123456789:secret-bot-token'
const ADMIN = 900
const CLIENT = 500
const NOW = new Date('2026-12-10T06:00:00Z')

let db: FakeSupabase
let telegram: ReturnType<typeof spyOnTelegram>

const branch = (id: string): Row => db.tables.branches.find((row) => row.id === id)!
const receipt = (): Row => db.tables.payment_receipts[0]
const press = (data: string, from = ADMIN) => handleCallback({ id: 'cb', from: { id: from }, message: { message_id: 1, chat: { id: from } }, data })

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] })
  vi.stubEnv('TELEGRAM_BOT_TOKEN', TOKEN)
  vi.stubEnv('TELEGRAM_ADMIN_IDS', String(ADMIN))
  telegram = spyOnTelegram()
  db = new FakeSupabase({
    companies: [{ id: 'plov', name: 'Plov House' }, { id: 'other', name: 'Other Cafe' }],
    profiles: [{ user_id: 'u1', role: 'owner', company_id: 'plov', branch_id: null, full_name: 'Owner' }],
    telegram_accounts: [{ telegram_id: CLIENT, user_id: 'u1', active: true, confirmed_at: '2026-01-01', username: 'owner' }],
    branches: [
      { id: 'paid', name: 'Hall', company_id: 'plov', paid_until: '2026-12-20T10:00:00.000Z' },
      { id: 'expired', name: 'Bar', company_id: 'plov', paid_until: '2026-11-01T10:00:00.000Z' },
      { id: 'forever', name: 'Office', company_id: 'plov', paid_until: null },
      { id: 'foreign', name: 'Other hall', company_id: 'other', paid_until: '2026-12-01T10:00:00.000Z' },
    ],
    subscriptions: [{ id: 's1', company_id: 'plov', status: 'expired', ends_at: '2026-11-01T10:00:00.000Z', created_at: '2026-01-01' }],
    payment_receipts: [{
      id: 'r1', company_id: 'plov', user_id: 'u1', months: 12, amount: 600000, currency: 'UZS', status: 'pending_review',
      receipt_file_id: 'FILE1', receipt_url: null, created_at: '2026-12-10T05:00:00Z',
      companies: { name: 'Plov House' }, plan_name: { name: 'Старт' },
    }],
    bot_state: [],
  })
  store.db = db
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('approving a payment', () => {
  it('unlocks the cards: each dated card of the venue gets the paid months', async () => {
    await press('approve_receipt:r1')
    expect(branch('paid').paid_until).toBe('2027-12-20T10:00:00.000Z')
    expect(branch('expired').paid_until).toBe('2027-12-10T06:00:00.000Z')
    expect(receipt().status).toBe('approved')
  })

  it('leaves cards without a term and cards of other venues alone', async () => {
    await press('approve_receipt:r1')
    expect(branch('forever').paid_until).toBeNull()
    expect(branch('foreign').paid_until).toBe('2026-12-01T10:00:00.000Z')
  })

  it('counts once however many times the button is pressed', async () => {
    await press('approve_receipt:r1')
    await press('approve_receipt:r1')
    expect(branch('paid').paid_until).toBe('2027-12-20T10:00:00.000Z')
    expect(telegram.sentTo(CLIENT)).toHaveLength(1)
  })

  it('cannot approve a payment that was already rejected', async () => {
    await press('reject_receipt:r1')
    await press('approve_receipt:r1')
    expect(receipt().status).toBe('rejected')
    expect(branch('expired').paid_until).toBe('2026-11-01T10:00:00.000Z')
  })

  it('renews the subscription, and creates it when the venue had none', async () => {
    db.tables.subscriptions = []
    await press('approve_receipt:r1')
    expect(db.tables.subscriptions).toMatchObject([{ company_id: 'plov', status: 'active', ends_at: '2027-12-10T06:00:00.000Z' }])
  })

  it('tells the admin when a card could not be extended instead of reporting success', async () => {
    db.failWrites.add('branches')
    await press('approve_receipt:r1')
    expect(telegram.sentTo(ADMIN).map((call) => call.body.text).join('\n')).toContain('Hall')
  })

  it('is closed to everyone but admins', async () => {
    await press('approve_receipt:r1', CLIENT)
    expect(receipt().status).toBe('pending_review')
  })
})

describe('receipts', () => {
  const upload = () => handleMessage({ message_id: 7, from: { id: CLIENT }, chat: { id: CLIENT }, photo: [{ file_id: 'NEWFILE' }] })

  beforeEach(() => {
    Object.assign(receipt(), { status: 'awaiting_receipt', receipt_file_id: null })
    db.tables.bot_state = [{ telegram_id: CLIENT, state: 'awaiting_receipt', payload: { receiptId: 'r1' }, expires_at: '2026-12-10T08:00:00Z' }]
  })

  it('keeps the file id and never writes the bot token to the database', async () => {
    await upload()
    expect(receipt()).toMatchObject({ status: 'pending_review', receipt_file_id: 'NEWFILE' })
    expect(JSON.stringify(db.tables)).not.toContain(TOKEN)
  })

  it('reaches every admin with a button to look at the receipt, without the token', async () => {
    await upload()
    const toAdmin = telegram.sentTo(ADMIN)
    expect(toAdmin).toHaveLength(1)
    expect(JSON.stringify(toAdmin)).toContain('receipt_view:r1')
    expect(JSON.stringify(telegram.calls.map((call) => call.body))).not.toContain(TOKEN)
  })

  it('does not say "received" when nothing was saved', async () => {
    db.tables.bot_state[0].payload = { receiptId: 'no-such-receipt' }
    await upload()
    expect(telegram.sentTo(CLIENT).map((call) => call.body.text).join('\n')).not.toContain('Чек получен')
  })

  it('shows the receipt to an admin by file id', async () => {
    receipt().receipt_file_id = 'FILE1'
    await press('receipt_view:r1')
    expect(telegram.calls).toContainEqual({ method: 'sendPhoto', body: expect.objectContaining({ chat_id: ADMIN, photo: 'FILE1' }) })
  })

  it('does not show receipts to clients', async () => {
    receipt().receipt_file_id = 'FILE1'
    await press('receipt_view:r1', CLIENT)
    expect(telegram.calls.some((call) => call.method === 'sendPhoto')).toBe(false)
  })

  it('does not repeat an old leaked link in the payments list', async () => {
    Object.assign(receipt(), { status: 'pending_review', receipt_file_id: 'FILE1', receipt_url: `https://api.telegram.org/file/bot${TOKEN}/a.jpg` })
    await press('pay_adm:f:pending')
    expect(JSON.stringify(telegram.calls.map((call) => call.body))).not.toContain(TOKEN)
    expect(telegram.buttons()).toContainEqual(expect.objectContaining({ callback_data: 'receipt_view:r1' }))
  })
})
