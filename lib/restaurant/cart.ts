import type { GuestCartItem, PublicModifier, PublicProduct } from './types'

/**
 * The guest's cart. A line is a dish together with its chosen options, so one portion and a dish for
 * four people are two lines. Prices here are for display: the server counts the order again.
 */
export type CartLine = {
  key: string
  product: PublicProduct
  modifiers: PublicModifier[]
  quantity: number
  note?: string
}

export type Cart = Record<string, CartLine>

const MAX_QUANTITY = 50

function lineKey(product: PublicProduct, modifiers: PublicModifier[]): string {
  return [product.id, ...modifiers.map((modifier) => modifier.id).sort()].join(':')
}

export function hasChoices(product: PublicProduct): boolean {
  return product.product_modifier_groups.some((group) => group.product_modifiers.length > 0)
}

export function unitPrice(product: PublicProduct, modifiers: PublicModifier[]): number {
  return modifiers.reduce((sum, modifier) => sum + modifier.price_delta_uzs, product.price_uzs)
}

export function linePrice(line: CartLine): number {
  return unitPrice(line.product, line.modifiers) * line.quantity
}

/** What a required group is ordered with until the guest picks something else: its first options. */
export function initialChoice(product: PublicProduct): PublicModifier[] {
  return product.product_modifier_groups
    .filter((group) => group.required)
    .flatMap((group) => group.product_modifiers.slice(0, Math.max(group.min_select, 1)))
}

/** The lowest price the dish can be ordered at, for "from …" on the menu. */
export function priceFrom(product: PublicProduct): number {
  return product.product_modifier_groups
    .filter((group) => group.required)
    .reduce((sum, group) => {
      const cheapest = group.product_modifiers.map((modifier) => modifier.price_delta_uzs).sort((a, b) => a - b)
      return sum + cheapest.slice(0, Math.max(group.min_select, 1)).reduce((total, delta) => total + delta, 0)
    }, product.price_uzs)
}

function isCompleteChoice(product: PublicProduct, modifiers: PublicModifier[]): boolean {
  return product.product_modifier_groups.every((group) => {
    const chosen = modifiers.filter((modifier) => group.product_modifiers.some((option) => option.id === modifier.id)).length
    return chosen <= group.max_select && (!group.required || chosen >= Math.max(group.min_select, 1))
  })
}

export function findLine(cart: Cart, product: PublicProduct, modifiers: PublicModifier[]): CartLine | undefined {
  return cart[lineKey(product, modifiers)]
}

/** A new cart with `delta` more (or fewer) of the dish. Zero removes the line; an absent note keeps the old one. */
export function addToCart(cart: Cart, product: PublicProduct, modifiers: PublicModifier[], delta: number, note?: string): Cart {
  const key = lineKey(product, modifiers)
  const line = cart[key]
  const quantity = Math.min((line?.quantity ?? 0) + delta, MAX_QUANTITY)
  const next = { ...cart }
  if (quantity <= 0) delete next[key]
  else next[key] = { key, product, modifiers, quantity, note: note ?? line?.note }
  return next
}

export function cartTotal(cart: Cart): number {
  return Object.values(cart).reduce((sum, line) => sum + linePrice(line), 0)
}

export function cartCount(cart: Cart): number {
  return Object.values(cart).reduce((sum, line) => sum + line.quantity, 0)
}

/** The order as /api/restaurant/public/orders expects it. */
export function orderItems(cart: Cart) {
  return Object.values(cart).map((line) => ({
    product_id: line.product.id,
    quantity: line.quantity,
    modifier_ids: line.modifiers.map((modifier) => modifier.id),
    note: line.note || undefined,
  }))
}

export function storeCart(cart: Cart): Record<string, GuestCartItem> {
  return Object.fromEntries(Object.values(cart).map((line) => [line.key, {
    productId: line.product.id,
    quantity: line.quantity,
    note: line.note,
    ...(line.modifiers.length ? { modifierIds: line.modifiers.map((modifier) => modifier.id) } : {}),
  }]))
}

/** Rebuilds a saved cart against today's menu, dropping everything that can no longer be ordered. */
export function restoreCart(saved: Record<string, GuestCartItem>, products: ReadonlyMap<string, PublicProduct>): Cart {
  let cart: Cart = {}
  for (const item of Object.values(saved)) {
    const product = products.get(item.productId)
    if (!product?.available || !Number.isInteger(item.quantity) || item.quantity < 1) continue
    const options = product.product_modifier_groups.flatMap((group) => group.product_modifiers)
    const ids = item.modifierIds ?? []
    const modifiers = ids.flatMap((id) => options.find((option) => option.id === id) ?? [])
    if (modifiers.length !== ids.length || !isCompleteChoice(product, modifiers)) continue
    cart = addToCart(cart, product, modifiers, item.quantity, item.note)
  }
  return cart
}
