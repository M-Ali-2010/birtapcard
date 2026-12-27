import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

const access = vi.hoisted(() => ({ service: null as unknown }))
vi.mock('@/lib/restaurant/server', () => ({ requireRestaurantAccess: async () => ({ userId: 'u', role: 'staff', service: access.service }) }))

import { NextRequest } from 'next/server'
import { GET as getFeedback } from '@/app/api/restaurant/admin/[restaurantId]/feedback/route'
import { KitchenSection, OrdersSection, TablesSection } from '@/components/restaurant/admin-sections'
import { findNewOrders } from '@/lib/restaurant/new-orders'
import type { RestaurantOrderRow, RestaurantOrderStatus } from '@/lib/restaurant/types'

const order = (id: string, status: RestaurantOrderStatus = 'new'): RestaurantOrderRow => ({
  id, restaurant_id: 'r', order_number: 7, status, payment_status: 'unpaid', payment_method: null, customer_note: null,
  total_uzs: 200_000, created_at: new Date().toISOString(), dining_tables: { table_number: '3' },
  restaurant_order_items: [{
    id: 'i', product_name: 'Курутоб', quantity: 1, unit_price_uzs: 200_000, line_total_uzs: 200_000, note: null,
    modifiers: [{ id: 'm', name: '4–5 порций', price_delta_uzs: 130_000 }],
  }],
})

describe('staff screens', () => {
  it('tell the kitchen which portion to cook', () => {
    const html = renderToStaticMarkup(<KitchenSection orders={[order('a')]} busy={false} hasLoaded onUpdateOrder={async () => {}} />)
    expect(html).toContain('4–5 порций')
  })

  it('show the portion in the list of orders', () => {
    const html = renderToStaticMarkup(
      <OrdersSection orders={[order('a')]} base="" role="staff" busy={false} hasLoaded onUpdateOrder={async () => {}} onRefresh={() => {}} />,
    )
    expect(html).toContain('4–5 порций')
  })
})

describe('table cards', () => {
  const tables = [
    { id: '1', table_number: '5', active: true, note: null },
    { id: '2', table_number: 'VIP 1', active: true, note: null },
    { id: '3', table_number: '9', active: false, note: null },
  ]
  const section = (slug: string) => renderToStaticMarkup(<TablesSection tables={tables} slug={slug} base="" onRefresh={() => {}} />)

  it('are one tap away for a venue that has a card of its own, with every table that is in use', () => {
    expect(section('qurutob')).toContain('href="/restaurant-admin/cards/qurutob?tables=5%2CVIP%201"')
  })

  it('are not offered to venues without one', () => {
    expect(section('plov-city')).not.toContain('/cards/')
  })
})

describe('new order alert', () => {
  it('stays quiet about orders that were already there when the screen opened', () => {
    expect(findNewOrders(null, [order('a')])).toEqual([])
  })

  it('announces the first order after an empty list, and each order once', () => {
    expect(findNewOrders(new Set(), [order('a')])).toEqual(['a'])
    expect(findNewOrders(new Set(['a']), [order('a'), order('b')])).toEqual(['b'])
    expect(findNewOrders(new Set(['a']), [order('a')])).toEqual([])
  })

  it('ignores orders that appear already accepted', () => {
    expect(findNewOrders(new Set(), [order('a', 'preparing')])).toEqual([])
  })
})

describe('guest feedback for staff', () => {
  const review = { id: '1', rating: 5, sentiment: null, comment: null, created_at: '2026-12-10' }
  /** A database with or without the `tags` column. */
  const database = (hasTags: boolean) => ({
    from: () => {
      let columns = ''
      const query = {
        select: (value: string) => { columns = value; return query },
        eq: () => query,
        order: () => query,
        limit: async () => columns.includes('tags') && !hasTags
          ? { data: null, error: { code: '42703', message: 'column restaurant_reviews.tags does not exist' } }
          : { data: [columns.includes('tags') ? { ...review, tags: ['Вкусно'] } : review], error: null },
      }
      return query
    },
  })
  const load = async () => {
    const response = await getFeedback(new NextRequest('https://site.test'), { params: Promise.resolve({ restaurantId: 'r' }) })
    return { status: response.status, reviews: await response.json() }
  }
  afterEach(() => { access.service = null })

  it('includes the tags guests picked', async () => {
    access.service = database(true)
    expect((await load()).reviews[0].tags).toEqual(['Вкусно'])
  })

  it('still loads where the tags column has not been added yet', async () => {
    access.service = database(false)
    expect(await load()).toMatchObject({ status: 200, reviews: [{ id: '1' }] })
  })
})
