import { NextRequest, NextResponse } from 'next/server'
import { requireRestaurantAccess } from '@/lib/restaurant/server'

export async function GET(_request: NextRequest, { params }: { params: Promise<{ restaurantId: string }> }) {
  const { restaurantId } = await params
  const access = await requireRestaurantAccess(restaurantId)
  if (access instanceof NextResponse) return access
  const load = (columns: string) => access.service
    .from('restaurant_reviews')
    .select(`${columns}, restaurant_orders(order_number), dining_tables(table_number)`)
    .eq('restaurant_id', restaurantId)
    .order('created_at', { ascending: false })
    .limit(200)

  const columns = 'id, rating, sentiment, comment, created_at'
  let { data, error } = await load(`${columns}, tags`)
  // 42703: the tags column comes with 20261120133000_restaurant_ux_enhancements.sql
  if (error?.code === '42703') ({ data, error } = await load(columns))
  if (error) return NextResponse.json({ error: 'Не удалось загрузить отзывы' }, { status: 503 })
  return NextResponse.json(data ?? [])
}
