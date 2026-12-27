import { NextRequest, NextResponse } from 'next/server'
import { requireRestaurantAccess } from '@/lib/restaurant/server'
import { GUEST_CALL_COLUMNS, callsSince } from '@/lib/restaurant/waiter-calls'

const CALLS = 'restaurant_service_requests'

/** Tables that are waiting for somebody, the longest wait first. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const access = await requireRestaurantAccess(restaurantId)
  if (access instanceof NextResponse) return access
  const { data, error } = await access.service
    .from(CALLS)
    .select(`${GUEST_CALL_COLUMNS}, dining_tables(table_number)`)
    .eq('restaurant_id', restaurantId)
    .in('status', ['pending', 'in_progress'])
    .gte('created_at', callsSince())
    .order('created_at', { ascending: true })
  if (error) return NextResponse.json({ error: 'Не удалось загрузить вызовы' }, { status: 503 })
  return NextResponse.json(data ?? [], { headers: { 'Cache-Control': 'no-store' } })
}

/** `in_progress`: the waiter is on the way, the guest sees it. `resolved`: the table is served. */
export async function PATCH(request: NextRequest, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const access = await requireRestaurantAccess(restaurantId, ['restaurant_admin', 'staff'])
  if (access instanceof NextResponse) return access

  const body: { callId?: unknown; status?: unknown } = await request.json().catch(() => ({}))
  if (typeof body.callId !== 'string' || (body.status !== 'in_progress' && body.status !== 'resolved')) {
    return NextResponse.json({ error: 'Некорректный запрос' }, { status: 400 })
  }
  const { data, error } = await access.service
    .from(CALLS)
    .update({ status: body.status, resolved_at: body.status === 'resolved' ? new Date().toISOString() : null })
    .eq('id', body.callId)
    .eq('restaurant_id', restaurantId)
    .in('status', ['pending', 'in_progress'])
    .select('id')
  if (error) return NextResponse.json({ error: 'Не удалось обновить вызов' }, { status: 503 })
  if (!data?.length) return NextResponse.json({ error: 'Этот вызов уже закрыт' }, { status: 409 })
  return NextResponse.json({ ok: true })
}
