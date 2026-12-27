import type { RestaurantOrderRow } from './types'

/**
 * Ids of orders that came in since the last look. `seen` is null on the first load: whatever is on the
 * screen when it opens is not news.
 */
export function findNewOrders(
  seen: ReadonlySet<string> | null,
  orders: readonly Pick<RestaurantOrderRow, 'id' | 'status'>[],
): string[] {
  if (!seen) return []
  return orders.filter((order) => order.status === 'new' && !seen.has(order.id)).map((order) => order.id)
}
