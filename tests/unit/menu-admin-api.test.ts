import { NextRequest } from 'next/server'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase } from './helpers/fake-supabase'

const access = vi.hoisted(() => ({ service: null as unknown }))
vi.mock('@/lib/restaurant/server', () => ({ requireRestaurantAccess: async () => ({ userId: 'u', role: 'restaurant_admin', service: access.service }) }))

import { PATCH } from '@/app/api/restaurant/admin/[restaurantId]/menu/route'

let db: FakeSupabase
beforeEach(() => {
  const size = (id: string, group_id: string, name: string, price_delta_uzs: number, sort_order: number) => ({ id, restaurant_id: 'r', group_id, name, price_delta_uzs, sort_order, available: true })
  db = new FakeSupabase({
    menu_products: [
      { id: 'bowl', restaurant_id: 'r', name: 'Курутоб', price_uzs: 70_000 },
      { id: 'salad', restaurant_id: 'r', name: 'Капрезе', price_uzs: 45_000 },
      { id: 'foreign', restaurant_id: 'other', name: 'Чужое', price_uzs: 1 },
    ],
    product_modifier_groups: [{ id: 'g', restaurant_id: 'r', product_id: 'bowl', name: 'Порция', required: true, min_select: 1, max_select: 1, active: true }],
    product_modifiers: [size('one', 'g', '1 порция', 0, 0), size('two', 'g', '2 порции', 50_000, 1), size('three', 'g', '3 порции', 90_000, 2)],
  })
  access.service = db
})

const save = (body: unknown) => PATCH(
  new NextRequest('http://x/api', { method: 'PATCH', body: JSON.stringify(body) }),
  { params: Promise.resolve({ restaurantId: 'r' }) },
)
/** What a guest pays for each size: the dish's price plus the size's own difference. */
const guestPays = () => {
  const base = db.tables.menu_products.find((dish) => dish.id === 'bowl')!.price_uzs as number
  return Object.fromEntries(db.tables.product_modifiers.map((size) => [size.id, base + (size.price_delta_uzs as number)]))
}
const sizes = (one: number, two: number, three: number) => [{ id: 'one', price_uzs: one }, { id: 'two', price_uzs: two }, { id: 'three', price_uzs: three }]

describe('prices of a dish sold in sizes', () => {
  it('charges exactly what the venue typed when prices go up', async () => {
    expect((await save({ id: 'bowl', sizes: sizes(75_000, 130_000, 170_000) })).status).toBe(200)
    expect(guestPays()).toEqual({ one: 75_000, two: 130_000, three: 170_000 })
  })

  it('charges exactly what the venue typed when the smallest size gets cheaper', async () => {
    await save({ id: 'bowl', sizes: sizes(60_000, 120_000, 160_000) })
    expect(guestPays()).toEqual({ one: 60_000, two: 120_000, three: 160_000 })
  })

  it('changes one size without moving the others', async () => {
    await save({ id: 'bowl', sizes: sizes(70_000, 125_000, 160_000) })
    expect(guestPays()).toEqual({ one: 70_000, two: 125_000, three: 160_000 })
  })

  it('refuses an incomplete list, unknown sizes and impossible prices, and changes nothing', async () => {
    const before = guestPays()
    for (const wrong of [
      sizes(1, 2, 3).slice(0, 2),
      [...sizes(1, 2, 3).slice(0, 2), { id: 'someone-else', price_uzs: 3 }],
      sizes(-1, 2, 3),
      sizes(1.5, 2, 3),
      [],
      'free',
    ]) expect((await save({ id: 'bowl', sizes: wrong })).status, JSON.stringify(wrong)).toBe(400)
    expect(guestPays()).toEqual(before)
  })

  it('does not touch dishes without sizes or of another venue', async () => {
    expect((await save({ id: 'salad', sizes: sizes(1, 2, 3) })).status).toBe(400)
    expect((await save({ id: 'foreign', sizes: sizes(1, 2, 3) })).status).toBe(400)
  })

  it('refuses one price for a dish sold in sizes: it would move every size at once', async () => {
    expect((await save({ id: 'bowl', price_uzs: 80_000 })).status).toBe(400)
    expect(guestPays().one).toBe(70_000)
    expect((await save({ id: 'salad', price_uzs: 47_000 })).status).toBe(200)
    expect(db.tables.menu_products.find((dish) => dish.id === 'salad')!.price_uzs).toBe(47_000)
  })
})
