import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  getMenuCategoryName,
  getMenuProductDescription,
  getMenuProductName,
  getMenuProductNameBySlug,
  localizeMenuOption,
  localizeMenuPortion,
} from '../../lib/restaurant/menu-language'
import { getVenueProfile, resolveVenueLanguage } from '../../lib/restaurant/venue-profiles'
import { MANT_UYGUR_TRANSLATIONS } from '../../lib/restaurant/venues/mant-uygur'
import type { PublicCategory, PublicProduct } from '../../lib/restaurant/types'

const ROOT = join(__dirname, '..', '..')
const importDoc = JSON.parse(readFileSync(join(ROOT, 'docs/restaurant-imports/mant-uygur.json'), 'utf8')) as {
  restaurant: { slug: string; logo_url: string }
  categories: { slug: string; name: Record<'ru' | 'uz' | 'en', string> }[]
  products: {
    category: string
    slug: string
    name: Record<'ru' | 'uz' | 'en', string>
    description: Record<'ru' | 'uz' | 'en', string>
    price_uzs: number
    portion: string | null
    allergens: string[]
    image_url: string
  }[]
}
const seedSql = readFileSync(join(ROOT, 'supabase/migrations/20261218090000_mant_uygur_menu.sql'), 'utf8')
const KNOWN_ALLERGENS = ['milk', 'gluten', 'nuts', 'eggs', 'fish', 'spicy']

function product(slug: string, name: string, description: string | null = null): PublicProduct {
  return {
    id: slug, category_id: '', name, slug, description, ingredients: null, allergens: [], portion: null,
    image_url: null, price_uzs: 0, preparation_minutes: null, is_popular: false, is_new: false, available: true,
    product_modifier_groups: [],
  }
}

describe('venue profiles', () => {
  it('keeps Plov City exactly as before', () => {
    const plov = getVenueProfile('plov-city')
    expect(plov.pageClass).toBe('rm-page--national rm-page--lacquer')
    expect(plov.headClass).toBe('rm-head--waiter-demo')
    expect(plov.languages).toEqual(['uz', 'ru', 'en'])
    expect(plov.defaultLanguage).toBe('uz')
    expect(plov.waiterDemo).toBe(true)
    expect(plov.orderPageClass).toBeNull()
  })

  it('gives Mant Uyg‘ur its theme, three languages and Russian by default', () => {
    const mant = getVenueProfile('mant-uygur')
    expect(mant.pageClass).toBe('rm-page--mant')
    expect(mant.orderPageClass).toBe('ot-page--mant')
    expect(mant.languages).toEqual(['ru', 'uz', 'en'])
    expect(mant.defaultLanguage).toBe('ru')
    expect(mant.waiterDemo).toBe(false)
  })

  it('falls back to the plain Russian-only look for other venues', () => {
    const other = getVenueProfile('bella-italia')
    expect(other.pageClass).toBeNull()
    expect(other.languages).toEqual(['ru'])
    expect(getVenueProfile(null).defaultLanguage).toBe('ru')
  })

  it('only honours a saved language the venue offers', () => {
    expect(resolveVenueLanguage(getVenueProfile('mant-uygur'), 'uz')).toBe('uz')
    expect(resolveVenueLanguage(getVenueProfile('mant-uygur'), 'fr')).toBe('ru')
    expect(resolveVenueLanguage(getVenueProfile('plov-city'), null)).toBe('uz')
    expect(resolveVenueLanguage(getVenueProfile('bella-italia'), 'uz')).toBe('ru')
  })
})

describe('menu translations', () => {
  it('translates Mant Uyg‘ur names and ingredient lists and falls back to Russian', () => {
    const pumpkin = product('mant-uygur-manti-with-pumpkin', 'Манты с тыквой', 'Тыква, лук')
    expect(getMenuProductName(pumpkin, 'uz')).toBe('Qovoqli manti')
    expect(getMenuProductName(pumpkin, 'en')).toBe('Manti with pumpkin')
    expect(getMenuProductName(pumpkin, 'ru')).toBe('Манты с тыквой')
    expect(getMenuProductDescription(pumpkin, 'en')).toMatch(/^Pumpkin, onion/)
    expect(getMenuProductDescription(pumpkin, 'ru')).toBe('Тыква, лук')
    const tea = product('mant-uygur-ice-tea-1-l', 'Айс ти, 1 л')
    expect(getMenuProductDescription(tea, 'uz')).toBeNull()
    expect(getMenuProductName(product('unknown', 'Плов'), 'en')).toBe('Плов')
  })

  it('still translates Plov City', () => {
    expect(getMenuProductNameBySlug('plov-city-item-01', 'Сет на 1 персону', 'uz')).toBe('1 kishilik set')
    const category = { id: 'c', name: 'Сеты', slug: 'sety', description: null, sort_order: 0, menu_products: [] } as PublicCategory
    expect(getMenuCategoryName(category, 'en')).toBe('Sets')
  })

  it('localises portion units', () => {
    expect(localizeMenuPortion('80 г', 'uz')).toBe('80 g')
    expect(localizeMenuPortion('0,5 л', 'en')).toBe('0.5 L')
    expect(localizeMenuPortion('0,5 л', 'uz')).toBe('0,5 l')
    expect(localizeMenuPortion('330 мл', 'en')).toBe('330 ml')
    expect(localizeMenuPortion('80 г', 'ru')).toBe('80 г')
    expect(localizeMenuPortion('Большая порция', 'en')).toBe('Большая порция')
    expect(localizeMenuPortion(null, 'en')).toBeNull()
  })
})

describe('Mant Uyg‘ur import', () => {
  it('has every dish ready for the guest menu', () => {
    expect(importDoc.products).toHaveLength(22)
    const categorySlugs = new Set(importDoc.categories.map((category) => category.slug))
    for (const dish of importDoc.products) {
      expect(dish.slug.startsWith('mant-uygur-'), dish.slug).toBe(true)
      expect(categorySlugs.has(dish.category), dish.slug).toBe(true)
      expect(dish.price_uzs, dish.slug).toBeGreaterThan(0)
      expect(dish.name.ru && dish.name.uz && dish.name.en, dish.slug).toBeTruthy()
      expect(existsSync(join(ROOT, 'public', dish.image_url)), dish.image_url).toBe(true)
      expect(dish.allergens.every((allergen) => KNOWN_ALLERGENS.includes(allergen)), dish.slug).toBe(true)
      expect(MANT_UYGUR_TRANSLATIONS.products[dish.slug]?.uz, dish.slug).toBe(dish.name.uz)
      expect(seedSql.includes(`'${dish.slug}'`), dish.slug).toBe(true)
    }
    expect(existsSync(join(ROOT, 'public', importDoc.restaurant.logo_url))).toBe(true)
    expect(new Set(importDoc.products.map((dish) => dish.slug)).size).toBe(importDoc.products.length)
  })

  it('marks every manti as containing gluten and eggs, so the allergen filter hides them', () => {
    const manti = importDoc.products.filter((dish) => dish.category === 'mant-uygur-manty')
    expect(manti).toHaveLength(9)
    for (const dish of manti) expect(dish.allergens, dish.slug).toEqual(expect.arrayContaining(['gluten', 'eggs']))
  })

  it('leaves the takeaway packaging fee out of the table menu', () => {
    expect(importDoc.products.some((dish) => dish.name.ru.includes('Посуда'))).toBe(false)
  })

  it('creates the venue only once, as a draft', () => {
    expect(seedSql).toMatch(/if exists \(select 1 from public\.restaurants where slug = 'mant-uygur'\)/)
    expect(seedSql).toMatch(/is_published, active\)\s+values \('Mant Uyg''ur', 'mant-uygur', .*, false, true\)/)
  })
})

describe('dish options', () => {
  it('translates portion sizes and weights entered in Russian', () => {
    const inUzbek = ['1 порция', '2 порции', '4–5 порций', '500 г', '1 кг', '2 шт'].map((name) => localizeMenuOption(name, 'uz'))
    expect(inUzbek).toEqual(['1 porsiya', '2 porsiya', '4–5 porsiya', '500 g', '1 kg', '2 dona'])
    expect(localizeMenuOption('1 порция', 'en')).toBe('1 portion')
    expect(localizeMenuOption('6–7 порций', 'en')).toBe('6–7 portions')
    expect(localizeMenuOption('6–7 порций', 'ru')).toBe('6–7 порций')
  })

  it('leaves names it does not know as the venue wrote them', () => {
    expect(localizeMenuOption('Без лука', 'uz')).toBe('Без лука')
  })
})
