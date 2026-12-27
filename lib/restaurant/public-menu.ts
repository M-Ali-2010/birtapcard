import 'server-only'

import { cache } from 'react'
import { createServiceRoleClient } from '@/lib/supabase/server'
import type { PublicCategory, PublicModifierGroup, PublicProduct, PublicRestaurantMenu } from '@/lib/restaurant/types'

type ProductRow = Omit<PublicProduct, 'product_modifier_groups'> & { product_modifier_groups: (PublicModifierGroup & { active: boolean })[] }

/**
 * The menu a guest sees at a table, or null when the venue or the table is not open to guests.
 * The page and its metadata both ask for it, so the answer is shared within one request.
 */
export const getPublicRestaurantMenu = cache(async (slug: string, tableNumber: string): Promise<PublicRestaurantMenu | null> => {
  const supabase = createServiceRoleClient()
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, slug, description, logo_url, cover_url, address, phone, currency')
    .eq('slug', slug)
    .eq('active', true)
    .eq('is_published', true)
    .maybeSingle()
  if (!restaurant) return null

  const [{ data: table }, { data: rawCategories }, { data: rawProducts }, { error: noCalls }] = await Promise.all([
    supabase
      .from('dining_tables')
      .select('id, table_number')
      .eq('restaurant_id', restaurant.id)
      .eq('table_number', tableNumber)
      .eq('active', true)
      .maybeSingle(),
    supabase
      .from('menu_categories')
      .select('id, name, slug, description, sort_order')
      .eq('restaurant_id', restaurant.id)
      .eq('active', true)
      .is('deleted_at', null)
      .order('sort_order'),
    supabase
      .from('menu_products')
      .select('id, category_id, name, slug, description, ingredients, allergens, portion, image_url, price_uzs, preparation_minutes, is_popular, is_new, available, product_modifier_groups(id, name, required, min_select, max_select, sort_order, active, product_modifiers(id, name, price_delta_uzs, sort_order, available))')
      .eq('restaurant_id', restaurant.id)
      .eq('available', true)
      .is('deleted_at', null)
      .order('sort_order'),
    supabase.from('restaurant_service_requests').select('id').limit(1),
  ])
  if (!table) return null

  // Dishes of a hidden category have no category here, so they drop out by themselves.
  const products = ((rawProducts ?? []) as unknown as ProductRow[]).map(withUsableOptions).filter(canBeOrdered)
  const categories = ((rawCategories ?? []) as Omit<PublicCategory, 'menu_products'>[]).map((category) => ({
    ...category,
    menu_products: products.filter((product) => product.category_id === category.id),
  }))
  return { restaurant: { ...restaurant, currency: 'UZS' }, table, calls: !noCalls, categories }
})

/** Keeps the choices the kitchen can serve today: the database refuses an order with any other. */
function withUsableOptions(product: ProductRow): PublicProduct {
  return {
    ...product,
    product_modifier_groups: product.product_modifier_groups
      .filter((group) => group.active)
      .map((group) => ({
        ...group,
        product_modifiers: group.product_modifiers.filter((modifier) => modifier.available).sort((a, b) => a.sort_order - b.sort_order),
      }))
      .filter((group) => group.required || group.product_modifiers.length > 0)
      .sort((a, b) => a.sort_order - b.sort_order),
  }
}

/** False when a required choice has nothing left to choose, such as a dish with every size sold out. */
function canBeOrdered(product: PublicProduct): boolean {
  return product.product_modifier_groups.every((group) => !group.required || group.product_modifiers.length >= Math.max(group.min_select, 1))
}
