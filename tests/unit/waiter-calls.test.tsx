import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase, type Row } from './helpers/fake-supabase'

const state = vi.hoisted(() => ({ db: null as unknown, roles: undefined as string[] | undefined }))
vi.mock('@/lib/supabase/server', () => ({ createServiceRoleClient: () => state.db }))
vi.mock('@/lib/restaurant/server', () => ({
  requireRestaurantAccess: async (_id: string, roles?: string[]) => {
    state.roles = roles
    return { userId: 'u', role: 'staff', service: state.db }
  },
}))

import { NextRequest } from 'next/server'
import { GET as staffCalls, PATCH as answerCall } from '@/app/api/restaurant/admin/[restaurantId]/calls/route'
import { GET as followCall, PATCH as changeCall } from '@/app/api/restaurant/public/calls/[id]/route'
import { POST as call } from '@/app/api/restaurant/public/calls/route'
import { GET as followOrder } from '@/app/api/restaurant/public/orders/[token]/route'
import StaffCalls from '@/components/restaurant/staff-calls'
import type { WaiterCall } from '@/components/restaurant/use-waiter-call'
import { CallCard, CallTrigger, FloatingCall } from '@/components/restaurant/waiter-call'
import { MENU_COPY, type MenuLanguage } from '@/lib/restaurant/menu-language'
import { CALL_LATE_MS, CALL_LIVES_MS, callPhase, findNewCalls, type StaffCall } from '@/lib/restaurant/waiter-calls'

const CALLS = 'restaurant_service_requests'
const ID = '11111111-1111-4111-8111-111111111111'
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString()
const saved = (over: Row = {}): Row => ({
  id: ID, restaurant_id: 'r1', table_id: 't1', kind: 'waiter', status: 'pending', created_at: minutesAgo(1), resolved_at: null, ...over,
})

let db: FakeSupabase
const calls = () => db.tables[CALLS]

beforeEach(() => {
  db = new FakeSupabase({
    restaurants: [{ id: 'r1', slug: 'plov-city', active: true }, { id: 'r2', slug: 'diamond-infinity', active: true }, { id: 'r3', slug: 'closed', active: false }],
    dining_tables: [
      { id: 't1', restaurant_id: 'r1', table_number: '5', active: true },
      { id: 't2', restaurant_id: 'r1', table_number: '6', active: false },
      { id: 't3', restaurant_id: 'r2', table_number: '5', active: true },
      { id: 't4', restaurant_id: 'r3', table_number: '5', active: true },
    ],
    [CALLS]: [],
  })
  state.db = db
})

const json = (method: string, body: unknown) => new NextRequest('https://site.test', { method, body: JSON.stringify(body) })
const tap = async (body: Row = {}) => {
  const response = await call(json('POST', { slug: 'plov-city', table: '5', ...body }))
  return { status: response.status, body: await response.json() }
}

describe('a guest calls the waiter', () => {
  it('and the staff of that table get the call', async () => {
    const { status, body } = await tap()
    expect(status).toBe(201)
    expect(body).toEqual({ id: calls()[0].id, kind: 'waiter', status: 'pending', created_at: calls()[0].created_at })
    expect(calls()).toHaveLength(1)
    expect(calls()[0]).toMatchObject({ restaurant_id: 'r1', table_id: 't1', kind: 'waiter' })
  })

  it('tapping again does not ring twice', async () => {
    db.tables[CALLS] = [saved()]
    expect((await tap()).body.id).toBe(ID)
    expect(calls()).toHaveLength(1)
  })

  it('and may say what to bring: the waiting call becomes more exact', async () => {
    db.tables[CALLS] = [saved()]
    expect((await tap({ kind: 'bill' })).body).toMatchObject({ id: ID, kind: 'bill' })
    expect(calls()).toMatchObject([{ kind: 'bill', status: 'pending' }])
  })

  it('a second phone at the table does not blur what was asked', async () => {
    db.tables[CALLS] = [saved({ kind: 'bill' })]
    expect((await tap()).body).toMatchObject({ id: ID, kind: 'bill' })
  })

  it('while the waiter is on the way, only a new wish makes a new call', async () => {
    db.tables[CALLS] = [saved({ status: 'in_progress' })]
    expect((await tap()).body).toMatchObject({ id: ID, status: 'in_progress' })
    expect((await tap({ kind: 'water' })).body).toMatchObject({ kind: 'water', status: 'pending' })
    expect(calls()).toHaveLength(2)
  })

  it('a call forgotten long ago does not swallow a new one', async () => {
    db.tables[CALLS] = [saved({ created_at: minutesAgo(CALL_LIVES_MS / 60_000 + 1) })]
    expect((await tap()).status).toBe(201)
    expect(calls()).toHaveLength(2)
  })

  it('a table cannot ring without end', async () => {
    db.tables[CALLS] = Array.from({ length: 12 }, (_, i) => saved({ id: `c${i}`, status: 'resolved' }))
    expect((await tap()).status).toBe(429)
    expect(calls()).toHaveLength(12)
  })

  it.each([
    ['a table that is switched off', { table: '6' }, 404],
    ['a table that does not exist', { table: '99' }, 404],
    ['a closed venue', { slug: 'closed' }, 404],
    ['a venue whose page is only for reading', { slug: 'diamond-infinity' }, 403],
    ['a wish nobody knows', { kind: 'song' }, 400],
    ['a damaged address', { table: '../5' }, 400],
  ])('%s is refused', async (_name, body, status) => {
    expect((await tap(body)).status).toBe(status)
    expect(calls()).toHaveLength(0)
  })

  it('and is told honestly when the call was not saved', async () => {
    db.failWrites.add(CALLS)
    expect((await tap()).status).toBe(503)
  })
})

describe('the guest follows the call', () => {
  const params = (id = ID) => ({ params: Promise.resolve({ id }) })

  it('and sees when the waiter has taken it, and nothing about the venue', async () => {
    db.tables[CALLS] = [saved({ status: 'in_progress' })]
    const response = await followCall(json('POST', {}), params())
    expect(await response.json()).toEqual({ id: ID, kind: 'waiter', status: 'in_progress', created_at: calls()[0].created_at })
  })

  it('an unknown call is not found', async () => {
    expect((await followCall(json('POST', {}), params())).status).toBe(404)
    expect((await followCall(json('POST', {}), params('5'))).status).toBe(404)
  })

  it('and can take back a tap made by mistake', async () => {
    db.tables[CALLS] = [saved()]
    expect((await changeCall(json('PATCH', { action: 'cancel' }), params())).status).toBe(200)
    expect(calls()[0]).toMatchObject({ status: 'cancelled' })
    expect(calls()[0].resolved_at).toBeTruthy()
  })

  it('but not a call that is already done', async () => {
    db.tables[CALLS] = [saved({ status: 'resolved' })]
    expect((await changeCall(json('PATCH', { action: 'cancel' }), params())).status).toBe(409)
    expect(calls()[0].status).toBe('resolved')
  })
})

describe('the staff', () => {
  const params = { params: Promise.resolve({ restaurantId: 'r1' }) }

  it('see calls of their own venue that still wait, the oldest first', async () => {
    db.tables[CALLS] = [
      saved({ id: 'new', created_at: minutesAgo(1) }), saved({ id: 'old', created_at: minutesAgo(5) }), saved({ id: 'taken', status: 'in_progress', created_at: minutesAgo(3) }),
      saved({ id: 'done', status: 'resolved' }), saved({ id: 'taken back', status: 'cancelled' }), saved({ id: 'yesterday', created_at: minutesAgo(1500) }), saved({ id: 'other venue', restaurant_id: 'r2' }),
    ]
    const list = await (await staffCalls(new NextRequest('https://site.test'), params)).json()
    expect(list.map((item: Row) => item.id)).toEqual(['old', 'taken', 'new'])
  })

  it('answer a call, and the guest learns that the waiter is coming', async () => {
    db.tables[CALLS] = [saved()]
    expect((await answerCall(json('PATCH', { callId: ID, status: 'in_progress' }), params)).status).toBe(200)
    expect(calls()[0]).toMatchObject({ status: 'in_progress', resolved_at: null })
    expect(state.roles).toEqual(['restaurant_admin', 'staff'])
  })

  it('close a call when the table is served', async () => {
    db.tables[CALLS] = [saved({ status: 'in_progress' })]
    await answerCall(json('PATCH', { callId: ID, status: 'resolved' }), params)
    expect(calls()[0].status).toBe('resolved')
    expect(calls()[0].resolved_at).toBeTruthy()
  })

  it('cannot touch the calls of another venue, nor invent a status', async () => {
    db.tables[CALLS] = [saved({ restaurant_id: 'r2' })]
    expect((await answerCall(json('PATCH', { callId: ID, status: 'resolved' }), params)).status).toBe(409)
    expect((await answerCall(json('PATCH', { callId: ID, status: 'pending' }), params)).status).toBe(400)
    expect(calls()[0].status).toBe('pending')
  })

  const row = (over: Partial<StaffCall> = {}): StaffCall => ({
    id: ID, kind: 'waiter', status: 'pending', created_at: minutesAgo(2), dining_tables: { table_number: '5' }, ...over,
  })

  it('read which table calls and what to bring', () => {
    const html = renderToStaticMarkup(<StaffCalls calls={[row(), row({ id: 'b', kind: 'bill', dining_tables: { table_number: 'VIP 1' } })]} busy={false} onAnswer={() => {}} />)
    expect(html).toContain('Стол 5')
    expect(html).toContain('зовёт официанта')
    expect(html).toContain('Стол VIP 1')
    expect(html).toContain('просит счёт')
    expect(html).toContain('2 мин')
  })

  it('see nothing extra while nobody calls', () => {
    expect(renderToStaticMarkup(<StaffCalls calls={[]} busy={false} onAnswer={() => {}} />)).toBe('')
  })

  it('hear each call once, and a changed wish does not ring again', () => {
    expect(findNewCalls(null, [row()])).toEqual([])
    expect(findNewCalls(new Set(), [row()])).toEqual([ID])
    expect(findNewCalls(new Set([ID]), [row({ kind: 'bill' })])).toEqual([])
    expect(findNewCalls(new Set(), [row({ status: 'in_progress' })])).toEqual([])
  })
})

describe('what the guest reads', () => {
  const now = Date.now()
  const at = (ms: number) => new Date(now - ms).toISOString()

  it('follows the call', () => {
    expect(callPhase(null, now)).toBe('none')
    expect(callPhase({ status: 'pending', created_at: at(1000) }, now)).toBe('waiting')
    expect(callPhase({ status: 'in_progress', created_at: at(1000) }, now)).toBe('coming')
    expect(callPhase({ status: 'resolved', created_at: at(1000) }, now)).toBe('none')
    expect(callPhase({ status: 'cancelled', created_at: at(1000) }, now)).toBe('none')
  })

  it('says so when nobody answers, instead of letting the guest wait', () => {
    expect(callPhase({ status: 'pending', created_at: at(CALL_LATE_MS + 1) }, now)).toBe('late')
  })

  it('ends by itself when everybody forgot about it', () => {
    expect(callPhase({ status: 'pending', created_at: at(CALL_LIVES_MS + 1) }, now)).toBe('none')
    expect(callPhase({ status: 'in_progress', created_at: at(CALL_LIVES_MS + 1) }, now)).toBe('none')
  })
})

describe('the order page', () => {
  it('offers to call the waiter only where the database can take the call', async () => {
    db.tables.restaurant_orders = [{ id: 'o1', tracking_token: ID, status: 'new' }]
    const open = async () => (await followOrder(new NextRequest('https://site.test'), { params: Promise.resolve({ token: ID }) })).json()
    expect(await open()).toMatchObject({ id: 'o1', calls: true })
    db.missing.add(CALLS)
    expect(await open()).toMatchObject({ id: 'o1', calls: false })
  })
})

describe('the button and the card on the guest menu', () => {
  const guestCall = (over: Partial<WaiterCall> = {}): WaiterCall => ({
    available: true, phase: 'none', kind: 'waiter', sending: false, failed: false, open: false, send: async () => {}, cancel: async () => {}, show: () => {}, hide: () => {}, ...over,
  })
  const card = (over: Partial<WaiterCall>, language: MenuLanguage = 'ru') =>
    renderToStaticMarkup(<CallCard call={guestCall({ open: true, ...over })} language={language} table="5" />)

  it('the button names what it does, and what is going on after the tap', () => {
    const button = (over: Partial<WaiterCall>) => renderToStaticMarkup(<CallTrigger call={guestCall(over)} language="ru" look="pill" />)
    expect(button({})).toContain('Позвать официанта')
    expect(button({ phase: 'waiting' })).toContain('Позвали официанта')
    expect(button({ phase: 'coming' })).toContain('Официант идёт к вам')
  })

  it('a round button without words still has a name', () => {
    expect(renderToStaticMarkup(<CallTrigger call={guestCall()} language="uz" look="bell" />)).toContain('aria-label="Ofitsiantni chaqirish"')
  })

  it('nothing is offered where nobody would get the call', () => {
    const call = guestCall({ available: false, open: true })
    for (const part of [
      <CallTrigger key="pill" call={call} language="ru" look="pill" />,
      <CallTrigger key="bell" call={call} language="ru" look="bell" />,
      <FloatingCall key="floating" call={{ ...call, open: false }} language="ru" />,
      <CallCard key="card" call={call} language="ru" table="5" />,
    ]) expect(renderToStaticMarkup(part)).toBe('')
  })

  it('the card is not there until the guest calls', () => {
    expect(card({ open: false })).toBe('')
  })

  it('while waiting, the guest can say what to bring or take the call back', () => {
    const html = card({ phase: 'waiting', kind: 'bill' })
    for (const text of ['Позвали официанта', 'Счёт', 'Вода', 'Приборы', 'Отменить']) expect(html).toContain(text)
    expect(html).toMatch(/aria-pressed="true"[^>]*>[^<]*(<[^>]+>)*[^<]*Счёт/)
  })

  it('once the waiter is coming, there is nothing left to press but close', () => {
    const html = card({ phase: 'coming' })
    expect(html).toContain('Официант идёт к вам')
    expect(html).not.toContain('Отменить')
  })

  it('a call that did not go out is never shown as sent', () => {
    const html = card({ failed: true })
    expect(html).toContain('Вызов не отправился')
    expect(html).toContain('Повторить')
    expect(html).not.toContain('Позвали официанта')
  })

  it('when nobody answers, the guest is asked to call in person', () => {
    expect(card({ phase: 'late' })).toContain('Пока никто не ответил')
  })

  it.each(['uz', 'ru', 'en'] as const)('speaks %s in every state', (language) => {
    const words = MENU_COPY[language].call
    expect(card({ phase: 'waiting' }, language)).toContain(words.waiting)
    expect(card({ phase: 'coming' }, language)).toContain(words.coming)
    expect(card({ phase: 'late' }, language)).toContain(words.late)
    expect(card({ failed: true }, language)).toContain(words.failed)
  })
})
