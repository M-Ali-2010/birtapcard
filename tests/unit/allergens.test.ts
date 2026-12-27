import { describe, expect, it } from 'vitest'
import { isExcludedByAllergens, listsAllergens, readAllergens } from '@/lib/restaurant/allergens'

describe('allergens entered by venues', () => {
  it('reads ids and everyday names in three languages', () => {
    expect(readAllergens(['молоко', 'Глютен', 'яйцо', 'рыба']).known).toEqual(['milk', 'gluten', 'eggs', 'fish'])
    expect(readAllergens(['sut', 'yong‘oq', 'achchiq']).known).toEqual(['milk', 'nuts', 'spicy'])
    expect(readAllergens(['milk', 'молоко', 'eggs']).known).toEqual(['milk', 'eggs'])
  })

  it('keeps what it does not recognise instead of hiding it', () => {
    expect(readAllergens(['кунжут', 'milk'])).toEqual({ known: ['milk'], other: ['кунжут'] })
    expect(readAllergens(null)).toEqual({ known: [], other: [] })
  })

  it('hides a dish that contains an excluded allergen, whatever language it was entered in', () => {
    expect(isExcludedByAllergens({ allergens: ['молоко'] }, ['milk'])).toBe(true)
    expect(isExcludedByAllergens({ allergens: ['молоко'] }, ['gluten'])).toBe(false)
    expect(isExcludedByAllergens({ allergens: [] }, ['gluten'])).toBe(false)
  })

  it('knows when a venue has not filled in allergens at all, so the filter would only mislead', () => {
    const menu = (...lists: string[][]) => [{ menu_products: lists.map((allergens) => ({ allergens })) }]
    expect(listsAllergens(menu([], []))).toBe(false)
    expect(listsAllergens(menu([], ['gluten']))).toBe(true)
  })
})
