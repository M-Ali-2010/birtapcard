import { NextRequest, NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { venueAcceptsOrders } from '@/lib/restaurant/venue-modes'
import { CALLS_PER_TABLE, GUEST_CALL_COLUMNS, callsSince, forGuest, isCallKind, type GuestCall } from '@/lib/restaurant/waiter-calls'

const CALLS = 'restaurant_service_requests'
const answer = (body: object, status: number) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const unavailable = () => answer({ error: 'Вызов не отправлен. Попробуйте ещё раз.' }, 503)

/** Calls the waiter to a table. A table has one waiting call at a time, however often it is tapped. */
export async function POST(request: NextRequest) {
  let body: { slug?: unknown; table?: unknown; kind?: unknown }
  try {
    body = await request.json()
  } catch {
    return answer({ error: 'Некорректный запрос' }, 400)
  }
  const { slug, table, kind = 'waiter' } = body
  if (typeof slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || typeof table !== 'string' || !/^[\p{L}\p{N}-]{1,12}$/u.test(table)) {
    return answer({ error: 'Проверьте ресторан и номер стола' }, 400)
  }
  if (!isCallKind(kind)) return answer({ error: 'Неизвестная просьба' }, 400)
  if (!venueAcceptsOrders(slug)) return answer({ error: 'Это меню только для просмотра' }, 403)

  const db = createServiceRoleClient()
  try {
    const { data: restaurant } = await db.from('restaurants').select('id').eq('slug', slug).eq('active', true).maybeSingle()
    const { data: place } = restaurant
      ? await db.from('dining_tables').select('id').eq('restaurant_id', restaurant.id).eq('table_number', table).eq('active', true).maybeSingle()
      : { data: null }
    if (!restaurant || !place) return answer({ error: 'Стол временно отключен или не существует' }, 404)

    const { data, error } = await db
      .from(CALLS)
      .select(GUEST_CALL_COLUMNS)
      .eq('restaurant_id', restaurant.id)
      .eq('table_id', place.id)
      .gte('created_at', callsSince())
      .order('created_at', { ascending: false })
    if (error) return unavailable()
    const recent = (data ?? []) as GuestCall[]

    const waiting = recent.find((item) => item.status === 'pending')
    if (waiting) {
      if (kind === 'waiter' || kind === waiting.kind) return answer(forGuest(waiting), 200)
      const { error: notChanged } = await db.from(CALLS).update({ kind }).eq('id', waiting.id)
      return notChanged ? unavailable() : answer(forGuest({ ...waiting, kind }), 200)
    }
    const coming = recent.find((item) => item.status === 'in_progress')
    if (coming && (kind === 'waiter' || kind === coming.kind)) return answer(forGuest(coming), 200)
    if (recent.length >= CALLS_PER_TABLE) return answer({ error: 'Слишком много вызовов с этого стола' }, 429)

    const { data: created, error: notCreated } = await db
      .from(CALLS)
      .insert({ restaurant_id: restaurant.id, table_id: place.id, kind, status: 'pending', created_at: new Date().toISOString() })
      .select(GUEST_CALL_COLUMNS)
      .single()
    return notCreated ? unavailable() : answer(forGuest(created as GuestCall), 201)
  } catch {
    return unavailable()
  }
}
