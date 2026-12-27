import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FakeSupabase } from './helpers/fake-supabase'

const connection = vi.hoisted(() => ({ client: null as unknown }))
vi.mock('@/lib/supabase/server', () => ({ createServiceRoleClient: () => connection.client }))

import { getPublicRestaurantMenu } from '@/lib/restaurant/public-menu'

const option = (id: string, more = {}) => ({ id, name: id, price_delta_uzs: 0, sort_order: 0, available: true, ...more })
const dish = (id: string, category_id: string, more = {}) => ({
  id, restaurant_id: 'r', category_id, name: id, slug: id, available: true, deleted_at: null, sort_order: 0, price_uzs: 1000, product_modifier_groups: [], ...more,
})

function venue() {
  return {
    restaurants: [
      { id: 'r', name: 'Venue', slug: 'venue', active: true, is_published: true },
      { id: 'd', name: 'Draft', slug: 'draft', active: true, is_published: false },
    ],
    dining_tables: [
      { id: 't', restaurant_id: 'r', table_number: '5', active: true },
      { id: 'off', restaurant_id: 'r', table_number: '9', active: false },
    ],
    menu_categories: [
      { id: 'hot', restaurant_id: 'r', name: 'Hot', slug: 'hot', active: true, deleted_at: null, sort_order: 0 },
      { id: 'hidden', restaurant_id: 'r', name: 'Hidden', slug: 'hidden', active: false, deleted_at: null, sort_order: 1 },
    ],
    menu_products: [
      dish('soup', 'hot', {
        product_modifier_groups: [
          { id: 'g2', name: 'Extras', required: false, min_select: 0, max_select: 2, sort_order: 2, active: true, product_modifiers: [option('cheese')] },
          { id: 'g1', name: 'Size', required: true, min_select: 1, max_select: 1, sort_order: 1, active: true, product_modifiers: [option('large', { sort_order: 2 }), option('small', { sort_order: 1 }), option('gone', { available: false })] },
          { id: 'g3', name: 'Old choice', required: true, min_select: 1, max_select: 1, sort_order: 0, active: false, product_modifiers: [option('old')] },
        ],
      }),
      // Every size is sold out, so the database would refuse this dish whatever the guest picks.
      dish('no-sizes-left', 'hot', {
        product_modifier_groups: [{ id: 'g4', name: 'Size', required: true, min_select: 1, max_select: 1, sort_order: 0, active: true, product_modifiers: [option('last', { available: false })] }],
      }),
      dish('sold-out', 'hot', { available: false }),
      dish('deleted', 'hot', { deleted_at: '2026-12-01' }),
      dish('in-hidden-category', 'hidden'),
    ],
  }
}

describe('public menu', () => {
  let steps = 0
  let db: FakeSupabase
  beforeEach(() => {
    db = new FakeSupabase(venue())
    let waiting = 0
    steps = 0
    // Counts how many times the page waits for the database, however many questions it asks at once.
    connection.client = {
      from(table: string) {
        const query = db.from(table)
        const then = query.then.bind(query)
        query.then = ((resolve, reject) => {
          if (waiting++ === 0) steps++
          return then((result) => { waiting--; return result }).then(resolve, reject)
        }) as typeof query.then
        return query
      },
    }
  })

  it('shows only what can be ordered', async () => {
    const menu = await getPublicRestaurantMenu('venue', '5')
    expect(menu?.categories.map((category) => [category.slug, category.menu_products.map((product) => product.id)])).toEqual([['hot', ['soup']]])
  })

  it('offers the options in order, without switched-off choices the order would be refused for', async () => {
    const menu = await getPublicRestaurantMenu('venue', '5')
    const groups = menu!.categories[0].menu_products[0].product_modifier_groups
    expect(groups.map((group) => [group.name, group.product_modifiers.map((modifier) => modifier.id)])).toEqual([
      ['Size', ['small', 'large']],
      ['Extras', ['cheese']],
    ])
  })

  it('is closed for a draft, an unknown venue, an unknown or disabled table', async () => {
    expect(await getPublicRestaurantMenu('draft', '5')).toBeNull()
    expect(await getPublicRestaurantMenu('nobody', '5')).toBeNull()
    expect(await getPublicRestaurantMenu('venue', '77')).toBeNull()
    expect(await getPublicRestaurantMenu('venue', '9')).toBeNull()
  })

  it('offers to call the waiter only where the database can take the call', async () => {
    expect((await getPublicRestaurantMenu('venue', '5'))?.calls).toBe(true)
    db.missing.add('restaurant_service_requests')
    expect((await getPublicRestaurantMenu('venue', '5'))?.calls).toBe(false)
  })

  it('waits for the database twice, not once per table', async () => {
    await getPublicRestaurantMenu('venue', '5')
    expect(steps).toBe(2)
  })
})
