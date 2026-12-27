import { describe, expect, it } from 'vitest'
import { addToCart, cartTotal, cartCount, findLine, hasChoices, initialChoice, linePrice, orderItems, priceFrom, restoreCart, storeCart, unitPrice, type Cart } from '@/lib/restaurant/cart'
import type { PublicModifier, PublicModifierGroup, PublicProduct } from '@/lib/restaurant/types'

const option = (id: string, delta: number, sort = 0): PublicModifier => ({ id, name: id, price_delta_uzs: delta, sort_order: sort })
const group = (options: PublicModifier[], extra: Partial<PublicModifierGroup> = {}): PublicModifierGroup => ({
  id: 'size', name: 'Порция', required: true, min_select: 1, max_select: 1, sort_order: 0, product_modifiers: options, ...extra,
})
const dish = (id: string, price: number, groups: PublicModifierGroup[] = []): PublicProduct => ({
  id, category_id: 'c', name: id, slug: id, description: null, ingredients: null, allergens: [], portion: null, image_url: null,
  price_uzs: price, preparation_minutes: null, is_popular: false, is_new: false, available: true, product_modifier_groups: groups,
})

const one = option('one', 0)
const four = option('four', 130_000, 1)
const qurutob = dish('qurutob', 70_000, [group([one, four])])
const bread = dish('bread', 35_000)
const products = new Map([qurutob, bread].map((product) => [product.id, product]))

describe('prices', () => {
  it('adds the chosen portion to the base price', () => {
    expect(unitPrice(qurutob, [four])).toBe(200_000)
    expect(unitPrice(bread, [])).toBe(35_000)
  })

  it('knows the lowest price of a dish sold in several portions', () => {
    const noSmall = dish('steak', 100_000, [group([option('250', 20_000), option('500', 140_000)])])
    expect(priceFrom(qurutob)).toBe(70_000)
    expect(priceFrom(noSmall)).toBe(120_000)
  })

  it('starts with the first portion, and with nothing for optional extras', () => {
    expect(initialChoice(qurutob)).toEqual([one])
    expect(initialChoice(dish('tea', 5_000, [group([option('lemon', 2_000)], { required: false, min_select: 0 })]))).toEqual([])
    expect(hasChoices(qurutob)).toBe(true)
    expect(hasChoices(bread)).toBe(false)
  })
})

describe('cart', () => {
  it('keeps different portions of one dish apart and counts repeats of the same portion', () => {
    let cart: Cart = {}
    cart = addToCart(cart, qurutob, [one], 1)
    cart = addToCart(cart, qurutob, [four], 1)
    cart = addToCart(cart, qurutob, [four], 1)
    expect(Object.values(cart).map((line) => [line.modifiers[0].id, line.quantity])).toEqual([['one', 1], ['four', 2]])
    expect(cartTotal(cart)).toBe(70_000 + 2 * 200_000)
    expect(cartCount(cart)).toBe(3)
    expect(linePrice(findLine(cart, qurutob, [four])!)).toBe(400_000)
  })

  it('removes a line at zero and keeps the note when the quantity changes', () => {
    let cart = addToCart({}, bread, [], 1, 'warm')
    cart = addToCart(cart, bread, [], 1)
    expect(findLine(cart, bread, [])).toMatchObject({ quantity: 2, note: 'warm' })
    expect(addToCart(cart, bread, [], -2)).toEqual({})
  })

  it('sends the chosen portion with the order', () => {
    const cart = addToCart(addToCart({}, qurutob, [four], 2, 'no onion'), bread, [], 1)
    expect(orderItems(cart)).toEqual([
      { product_id: 'qurutob', quantity: 2, modifier_ids: ['four'], note: 'no onion' },
      { product_id: 'bread', quantity: 1, modifier_ids: [], note: undefined },
    ])
  })
})

describe('cart saved on the phone', () => {
  it('comes back with its portions', () => {
    const cart = addToCart(addToCart({}, qurutob, [four], 2, 'no onion'), bread, [], 1)
    expect(restoreCart(storeCart(cart), products)).toEqual(cart)
  })

  it('reads carts saved before portions existed', () => {
    expect(restoreCart({ bread: { productId: 'bread', quantity: 2 } }, products)).toEqual(addToCart({}, bread, [], 2))
  })

  it('drops what can no longer be ordered: a removed dish, a removed portion, a missing choice', () => {
    expect(restoreCart({
      a: { productId: 'gone', quantity: 1 },
      b: { productId: 'qurutob', quantity: 1, modifierIds: ['gone'] },
      c: { productId: 'qurutob', quantity: 1 },
    }, products)).toEqual({})
  })
})
