import 'server-only'

import type { createServiceRoleClient } from '@/lib/supabase/server'

type Service = ReturnType<typeof createServiceRoleClient>
type SizePrice = { id: string; price_uzs: number }

/** The required single choice that sets a dish's price, such as «Порция», or null when the dish has one price. */
export async function findSizeGroup(service: Service, restaurantId: string, productId: string): Promise<string | null> {
  const { data } = await service
    .from('product_modifier_groups')
    .select('id, required, max_select')
    .eq('restaurant_id', restaurantId)
    .eq('product_id', productId)
    .eq('active', true)
  const [group, ...others] = (data ?? []).filter((entry) => entry.required && entry.max_select === 1)
  return group && !others.length ? group.id : null
}

function readPrices(input: unknown): SizePrice[] | null {
  if (!Array.isArray(input) || !input.length) return null
  const valid = input.every((entry) => typeof entry?.id === 'string' && Number.isInteger(entry.price_uzs) && entry.price_uzs >= 0)
  return valid ? input.map(({ id, price_uzs }) => ({ id, price_uzs })) : null
}

/**
 * Saves the full price of every size. The database keeps the dish's own price and a non-negative
 * difference per size, so the dish's price only moves down, when a size becomes cheaper than it.
 */
export async function saveSizePrices(service: Service, restaurantId: string, productId: string, input: unknown): Promise<{ status: number; error?: string }> {
  const prices = readPrices(input)
  const groupId = prices && (await findSizeGroup(service, restaurantId, productId))
  if (!prices || !groupId) return { status: 400, error: 'Укажите цену каждой порции целым числом в сумах' }

  const [{ data: product }, { data: sizes }] = await Promise.all([
    service.from('menu_products').select('price_uzs').eq('restaurant_id', restaurantId).eq('id', productId).maybeSingle(),
    service.from('product_modifiers').select('id, group_id, name, sort_order, available').eq('restaurant_id', restaurantId).eq('group_id', groupId),
  ])
  const priceById = new Map(prices.map((size) => [size.id, size.price_uzs]))
  if (!product || !sizes?.length || priceById.size !== sizes.length || !sizes.every((size) => priceById.has(size.id))) {
    return { status: 400, error: 'Список порций изменился, обновите страницу' }
  }

  const base = Math.min(product.price_uzs, ...priceById.values())
  if (base !== product.price_uzs) {
    const { error } = await service.from('menu_products').update({ price_uzs: base }).eq('restaurant_id', restaurantId).eq('id', productId)
    if (error) return { status: 503, error: 'Не удалось изменить цены, попробуйте ещё раз' }
  }
  // One statement for all sizes: either every price changes or none does.
  const { error } = await service
    .from('product_modifiers')
    .upsert(sizes.map((size) => ({ ...size, restaurant_id: restaurantId, price_delta_uzs: priceById.get(size.id)! - base })), { onConflict: 'id' })
  return error ? { status: 503, error: 'Не удалось изменить цены, попробуйте ещё раз' } : { status: 200 }
}
