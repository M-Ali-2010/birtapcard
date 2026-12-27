import { afterEach, describe, expect, it, vi } from 'vitest'

const rpc = vi.hoisted(() => vi.fn())
vi.mock('@/lib/supabase/server', () => ({ createServiceRoleClient: () => ({ rpc }) }))

import { NextRequest } from 'next/server'
import { POST } from '@/app/api/restaurant/public/orders/route'

const requestId = '11111111-1111-4111-8111-111111111111'
const send = () => POST(new NextRequest('https://site.test/api/restaurant/public/orders', {
  method: 'POST',
  body: JSON.stringify({
    slug: 'qurutob', table: '1', client_request_id: requestId,
    items: [{ product_id: 'p1', quantity: 1, modifier_ids: ['size-4'] }],
  }),
}))

afterEach(() => rpc.mockReset())

describe('placing an order', () => {
  it('passes the chosen portion to the database', async () => {
    rpc.mockResolvedValue({ data: { tracking_token: 't' }, error: null })
    await send()
    expect(rpc.mock.calls[0][1].p_items[0].modifier_ids).toEqual(['size-4'])
  })

  it('returns the existing order when two copies of one request arrive together', async () => {
    rpc
      .mockResolvedValueOnce({ data: null, error: { code: '23505', message: 'duplicate key value' } })
      .mockResolvedValueOnce({ data: { tracking_token: 'first', is_duplicate: true }, error: null })
    const response = await send()
    expect(response.status).toBe(201)
    expect(await response.json()).toMatchObject({ tracking_token: 'first' })
    expect(rpc.mock.calls[1][1].p_client_request_id).toBe(requestId)
  })
})
