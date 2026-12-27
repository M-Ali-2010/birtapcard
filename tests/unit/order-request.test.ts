import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { forgetOrderRequest, getOrderRequestId } from '@/lib/restaurant/order-request'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const order = { items: [{ product_id: 'qurutob', quantity: 1 }], note: '' }
const MINUTE = 60_000

function memoryStorage() {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => void values.set(key, value),
    removeItem: (key: string) => void values.delete(key),
  }
}

beforeEach(() => vi.stubGlobal('window', { sessionStorage: memoryStorage() }))
afterEach(() => {
  forgetOrderRequest('qurutob', '1')
  vi.unstubAllGlobals()
})

describe('order request id', () => {
  it('stays the same when the guest retries the same order, so the kitchen gets it once', () => {
    const first = getOrderRequestId('qurutob', '1', order)
    expect(first).toMatch(UUID)
    expect(getOrderRequestId('qurutob', '1', structuredClone(order))).toBe(first)
  })

  it('changes when the order itself changes', () => {
    const first = getOrderRequestId('qurutob', '1', order)
    expect(getOrderRequestId('qurutob', '1', { ...order, note: 'faster' })).not.toBe(first)
  })

  it('is separate for each table', () => {
    expect(getOrderRequestId('qurutob', '2', order)).not.toBe(getOrderRequestId('qurutob', '1', order))
  })

  it('starts anew after the order went through or half an hour passed', () => {
    const first = getOrderRequestId('qurutob', '1', order, 0)
    expect(getOrderRequestId('qurutob', '1', order, 31 * MINUTE)).not.toBe(first)
    const second = getOrderRequestId('qurutob', '1', order, 32 * MINUTE)
    forgetOrderRequest('qurutob', '1')
    expect(getOrderRequestId('qurutob', '1', order, 33 * MINUTE)).not.toBe(second)
  })

  it('works when the browser blocks storage or has no randomUUID', () => {
    vi.stubGlobal('window', { get sessionStorage() { throw new Error('blocked') } })
    vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
    const first = getOrderRequestId('qurutob', '1', order)
    expect(first).toMatch(UUID)
    expect(getOrderRequestId('qurutob', '1', order)).toBe(first)
  })
})
