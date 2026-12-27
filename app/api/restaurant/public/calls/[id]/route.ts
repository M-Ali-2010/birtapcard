import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { GUEST_CALL_COLUMNS, forGuest, type GuestCall } from '@/lib/restaurant/waiter-calls'

const CALLS = 'restaurant_service_requests'
const answer = (body: object, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id)

/** The guest's phone asks how the call is going. The id is known only to the phones at that table. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isId(id)) return answer({ error: 'Вызов не найден' }, 404)
  const { data, error } = await createServiceRoleClient().from(CALLS).select(GUEST_CALL_COLUMNS).eq('id', id).maybeSingle()
  if (error) return answer({ error: 'Вызовы временно недоступны' }, 503)
  if (!data) return answer({ error: 'Вызов не найден' }, 404)
  return answer(forGuest(data as GuestCall))
}

/** Takes back a tap made by mistake. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!isId(id)) return answer({ error: 'Вызов не найден' }, 404)
  const body: { action?: unknown } = await request.json().catch(() => ({}))
  if (body.action !== 'cancel') return answer({ error: 'Неизвестное действие' }, 400)

  const { data, error } = await createServiceRoleClient()
    .from(CALLS)
    .update({ status: 'cancelled', resolved_at: new Date().toISOString() })
    .eq('id', id)
    .in('status', ['pending', 'in_progress'])
    .select('id')
  if (error) return answer({ error: 'Не удалось отменить вызов' }, 503)
  return data?.length ? answer({ status: 'cancelled' }) : answer({ error: 'Вызов уже закрыт' }, 409)
}
