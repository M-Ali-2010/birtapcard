import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'

vi.mock('next/navigation', () => ({ useRouter: () => ({ replace: () => {} }) }))

import { paintedRings, QurutobOrderView } from '../../components/restaurant/qurutob/order-view'
import QurutobMenu from '../../components/restaurant/qurutob/qurutob-menu'
import { MENU_COPY } from '../../lib/restaurant/menu-language'
import type { TrackedOrder } from '../../components/restaurant/use-order-tracking'
import type { PublicModifier, PublicProduct, PublicRestaurantMenu, RestaurantOrderStatus } from '../../lib/restaurant/types'
import { getVenueProfile } from '../../lib/restaurant/venue-profiles'

const size = (name: string, price_delta_uzs: number, sort_order: number): PublicModifier => ({ id: name, name, price_delta_uzs, sort_order })

function dish(slug: string, name: string, overrides: Partial<PublicProduct> = {}): PublicProduct {
  return {
    id: slug, category_id: 'c', name, slug, description: null, ingredients: null, allergens: [], portion: null, image_url: null,
    price_uzs: 50_000, preparation_minutes: null, is_popular: false, is_new: false, available: true, product_modifier_groups: [], ...overrides,
  }
}
const portions = {
  product_modifier_groups: [{
    id: 'g', name: 'Порция', required: true, min_select: 1, max_select: 1, sort_order: 0,
    product_modifiers: [size('1 порция', 0, 0), size('4–5 порций', 130_000, 1)],
  }],
}
const bowls = [
  dish('qurutob-meat', 'Курутоб', { price_uzs: 70_000, image_url: '/venues/qurutob/qurutob-meat.webp', ...portions }),
  dish('qurutob-mix', 'Курутоб МИКС', { price_uzs: 70_000, image_url: '/venues/qurutob/qurutob-mix.webp', ...portions }),
]

function menuWith(categories: { slug: string; name: string; dishes: PublicProduct[] }[]): PublicRestaurantMenu {
  return {
    restaurant: { id: 'r', name: 'Qurutob.uz', slug: 'qurutob', description: null, logo_url: null, cover_url: null, address: null, phone: null, currency: 'UZS' },
    table: { id: 't', table_number: '5' },
    calls: true,
    categories: categories.map(({ slug, name, dishes }, sort_order) => ({ id: slug, name, slug, description: null, sort_order, menu_products: dishes })),
  }
}
const text = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const render = (categories: Parameters<typeof menuWith>[0]) => renderToStaticMarkup(<QurutobMenu menu={menuWith(categories)} />)

describe('Qurutob menu', () => {
  it('puts every qurutob and its portions on the first screen, priced from the smallest', () => {
    const html = render([{ slug: 'qurutob-bowls', name: 'Курутоб', dishes: bowls }])
    expect(html.match(/name="qu-size"/g)).toHaveLength(2)
    expect(text(html)).toContain('Qurutob MIX')
    expect(text(html)).toMatch(/70 000 so‘m/u)
  })

  it('does not list the qurutobs a second time below', () => {
    const html = render([{ slug: 'qurutob-bowls', name: 'Курутоб', dishes: bowls }, { slug: 'qurutob-bread', name: 'Хлеб', dishes: [dish('b', 'Лепёшка')] }])
    expect(html.match(/class="qu-section"/g)).toHaveLength(1)
  })

  it('stays usable when every qurutob is sold out', () => {
    const html = render([{ slug: 'qurutob-hot', name: 'Горячие блюда', dishes: [dish('x', 'Плов')] }])
    expect(text(html)).toContain('Плов')
    expect(html).not.toContain('qu-buy-button')
  })

  it('shows dishes the venue adds later: its own photo, no photo, sizes beyond the row, a new section', () => {
    const many = { product_modifier_groups: [{ ...portions.product_modifier_groups[0], product_modifiers: ['1 шт', '2 шт', '3 шт', '4 шт'].map((name, i) => size(name, i * 10_000, i)) }] }
    const html = render([{ slug: 'desserty', name: 'Десерты', dishes: [
      dish('cake', 'Медовик', { image_url: 'https://x.supabase.co/storage/v1/object/public/menu/cake.jpg' }),
      dish('halva', 'Халва'),
      dish('chakchak', 'Чак-чак', many),
    ] }])
    expect(text(html)).toContain('Десерты')
    expect(html).toContain('is-photo')
    expect(html).toContain('is-none')
    expect(text(html)).toContain(MENU_COPY.uz.choose)
  })

  it('lets the guest call the waiter from the first screen and from the strip that stays in view', () => {
    const html = render([])
    expect(text(html)).toContain(MENU_COPY.uz.callWaiter)
    expect(html).toContain(`aria-label="${MENU_COPY.uz.callWaiter}"`)
  })

  it('says so when the menu is empty', () => {
    expect(text(render([]))).toContain(MENU_COPY.uz.emptyMenu)
  })
})

describe('Qurutob order page', () => {
  const order = (status: RestaurantOrderStatus, more: Partial<TrackedOrder> = {}): TrackedOrder => ({
    order_number: 12, status, payment_status: 'unpaid', total_uzs: 200_000, created_at: '2026-12-27T10:00:00Z',
    restaurants: { name: 'Qurutob.uz', slug: 'qurutob' }, dining_tables: { table_number: '5' },
    restaurant_order_items: [{ product_name: 'Курутоб МИКС', quantity: 1, line_total_uzs: 200_000, modifiers: [{ name: '4–5 порций' }], menu_products: { slug: 'qurutob-mix', image_url: '/venues/qurutob/qurutob-mix.webp' } }],
    ...more,
  })
  const page = (shown: TrackedOrder, reviewed = false) => renderToStaticMarkup(
    <QurutobOrderView
      order={shown}
      language="uz"
      menuHref="/restaurant/qurutob/table/5"
      cancel={{ busy: false, failed: false, submit: async () => {} }}
      review={{ done: reviewed, busy: false, failed: false, submit: async () => {} }}
      call={{ available: true, phase: 'none', kind: 'waiter', sending: false, failed: false, open: false, send: async () => {}, cancel: async () => {}, show: () => {}, hide: () => {} }}
    />,
  )

  it('paints one more ring of the plate with every step of the kitchen', () => {
    const steps: RestaurantOrderStatus[] = ['new', 'accepted', 'preparing', 'ready', 'delivered', 'completed', 'cancelled']
    expect(steps.map(paintedRings)).toEqual([0, 1, 2, 3, 4, 4, 0])
  })

  it('names the dish and its portion in the guest’s language', () => {
    expect(text(page(order('preparing')))).toContain('Qurutob MIX')
    expect(text(page(order('preparing')))).toContain('4–5 porsiya')
  })

  it('sets the table with the very dishes that were ordered once they are served', () => {
    expect(page(order('ready'))).not.toContain('qurutob-mix-sm.webp')
    expect(page(order('delivered'))).toContain('qurutob-mix-sm.webp')
  })

  it('offers to cancel only until the kitchen accepts', () => {
    expect(text(page(order('new')))).toContain(MENU_COPY.uz.cancelOrder)
    expect(text(page(order('accepted')))).not.toContain(MENU_COPY.uz.cancelOrder)
  })

  it('asks for a review once, after the dish is served', () => {
    expect(text(page(order('ready')))).not.toContain(MENU_COPY.uz.rateOrder)
    expect(text(page(order('delivered')))).toContain(MENU_COPY.uz.rateOrder)
    expect(text(page(order('delivered'), true))).toContain(MENU_COPY.uz.thanksReview)
  })

  it('keeps the waiter one tap away while the guest waits', () => {
    expect(text(page(order('preparing')))).toContain(MENU_COPY.uz.callWaiter)
  })

  it('has its own address, so the guest never leaves the venue’s look', () => {
    expect(getVenueProfile('qurutob').orderPath).toBe('/restaurant/qurutob/order/')
    expect(getVenueProfile('plov-city').orderPath).toBe('/restaurant/order/')
  })
})
