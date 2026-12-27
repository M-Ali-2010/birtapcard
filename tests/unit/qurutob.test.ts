import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { bowlPhoto, smallPhoto, tinyPhoto } from '../../components/restaurant/qurutob/table'
import { listsAllergens, readAllergens } from '../../lib/restaurant/allergens'
import {
  getMenuCategoryName, getMenuProductDescription, getMenuProductName, localizeMenuOption, localizeMenuPortion,
} from '../../lib/restaurant/menu-language'
import type { PublicCategory, PublicProduct } from '../../lib/restaurant/types'
import { getVenueProfile } from '../../lib/restaurant/venue-profiles'

const ROOT = join(__dirname, '..', '..')
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8')

type Text = Record<'ru' | 'uz' | 'en', string>
type Dish = {
  category: string
  slug: string
  name: Text
  description: Text | null
  price_uzs: number
  portion: string | null
  sizes: { name: string; price_uzs: number }[]
  allergens: string[]
  image_url: string | null
  sort_order: number
}
const importDoc = JSON.parse(read('docs/restaurant-imports/qurutob.json')) as {
  restaurant: { slug: string; name: string; logo_url: string; description: Text }
  categories: { slug: string; name: Text; sort_order: number }[]
  products: Dish[]
}
const seedSql = read('supabase/migrations/20261227100000_qurutob_menu.sql')

/** Typed from the three printed menu pages, independently of the import file. */
const PRINTED: Record<string, [string, number][]> = {
  'Курутоб': [['1 порция', 70_000], ['2 порции', 120_000], ['3 порции', 160_000], ['4–5 порций', 200_000], ['6–7 порций', 300_000]],
  'Курутоб с самсой': [['1 порция', 70_000], ['2 порции', 120_000], ['3 порции', 160_000], ['4–5 порций', 200_000], ['6–7 порций', 300_000]],
  'Курутоб МИКС': [['1 порция', 70_000], ['2 порции', 120_000], ['3 порции', 160_000], ['4–5 порций', 200_000], ['6–7 порций', 300_000]],
  'Шакароб': [['1 порция', 70_000], ['2 порции', 120_000], ['3 порции', 160_000], ['4–5 порций', 200_000], ['6–7 порций', 300_000]],
  'Рулетики из баклажанов': [['', 50_000]],
  'Капрезе': [['', 45_000]],
  'Салат из хрустящих баклажанов': [['', 50_000]],
  'Руккола с мясом': [['', 55_000]],
  'Стейк-салат': [['', 50_000]],
  'Греческий салат': [['', 45_000]],
  'Тайский салат': [['', 50_000]],
  'Салат от шефа': [['', 45_000]],
  'Салат «Цезарь»': [['', 45_000]],
  'Мужской каприз': [['', 55_000]],
  'Салат «Мажнунтол»': [['', 50_000]],
  'Салат «Манхэттен»': [['', 50_000]],
  'Мулатка': [['', 50_000]],
  'Вагури': [['500 г', 300_000]],
  'Жиз из баранины': [['500 г', 110_000], ['1 кг', 220_000]],
  'Мясо по-кутаисски': [['500 г', 180_000], ['1 кг', 360_000]],
  'Котлета с сыром на гриле': [['300 г', 80_000], ['600 г', 150_000]],
  'Куриные крылышки': [['500 г', 50_000], ['1 кг', 100_000]],
  'Курица на шпажках': [['2 шт', 50_000]],
  'Мясо с картошкой фри': [['', 70_000]],
  'Наггетсы с сыром и фри': [['', 50_000]],
  'Куриный стейк с овощами': [['300 г', 60_000]],
  'Стейк говяжий с овощами': [['250 г', 120_000], ['500 г', 240_000]],
  'T-Bone стейк': [['500 г', 300_000]],
  'Хачапури по-аджарски': [['250 г', 95_000], ['350 г', 120_000]],
  'Пицца «Пепперони»': [['', 80_000]],
  'Пицца «Маргарита»': [['', 70_000]],
  'Пицца MIX': [['', 90_000]],
  'Хлеб ассорти': [['', 35_000]],
}

function asProduct(dish: Dish): PublicProduct {
  return {
    id: dish.slug, category_id: dish.category, name: dish.name.ru, slug: dish.slug, description: dish.description?.ru ?? null,
    ingredients: null, allergens: dish.allergens, portion: dish.portion, image_url: dish.image_url, price_uzs: dish.price_uzs,
    preparation_minutes: null, is_popular: false, is_new: false, available: true, product_modifier_groups: [],
  }
}

describe('Qurutob import', () => {
  it('has every dish and price of the printed menu', () => {
    const imported = Object.fromEntries(importDoc.products.map((dish) => [
      dish.name.ru,
      dish.sizes.length ? dish.sizes.map((size) => [size.name, size.price_uzs]) : [[dish.portion ?? '', dish.price_uzs]],
    ]))
    expect(imported).toEqual(PRINTED)
  })

  it('prices a dish from its smallest size, so no size needs a discount the database refuses', () => {
    for (const dish of importDoc.products.filter((entry) => entry.sizes.length)) {
      const prices = dish.sizes.map((size) => size.price_uzs)
      expect(dish.price_uzs, dish.slug).toBe(Math.min(...prices))
      expect(prices, dish.slug).toEqual([...prices].sort((a, b) => a - b))
      expect(dish.sizes.length, `${dish.slug}: one size is a portion, not a choice`).toBeGreaterThan(1)
    }
  })

  it('reads in Uzbek and English without leftovers in Cyrillic', () => {
    const cyrillic = /[а-яё]/i
    for (const category of importDoc.categories) {
      const row = { ...category, id: category.slug, name: category.name.ru, description: null, menu_products: [] } as PublicCategory
      for (const language of ['uz', 'en'] as const) expect(getMenuCategoryName(row, language), category.slug).toBe(category.name[language])
    }
    for (const dish of importDoc.products) {
      for (const language of ['uz', 'en'] as const) {
        const texts = [
          getMenuProductName(asProduct(dish), language),
          getMenuProductDescription(asProduct(dish), language) ?? '',
          localizeMenuPortion(dish.portion, language) ?? '',
          localizeMenuOption('Порция', language),
          ...dish.sizes.map((size) => localizeMenuOption(size.name, language)),
        ]
        for (const text of texts) expect(cyrillic.test(text), `${dish.slug}, ${language}: ${text}`).toBe(false)
        expect(texts[0], dish.slug).toBe(dish.name[language])
      }
    }
  })

  it('has a photo in every size for every dish but the pizzas, which the venue has not photographed', () => {
    for (const dish of importDoc.products) {
      if (dish.category === 'qurutob-pizza') {
        expect(dish.image_url, dish.slug).toBeNull()
        continue
      }
      expect(existsSync(join(ROOT, 'public', dish.image_url!)), dish.slug).toBe(true)
      const sizes = [smallPhoto(dish.image_url!), tinyPhoto(dish.image_url!), bowlPhoto(dish.image_url!).srcSet?.split(' ')[0] ?? dish.image_url!]
      for (const url of sizes) expect(existsSync(join(ROOT, 'public', url)), url).toBe(true)
    }
    expect(existsSync(join(ROOT, 'public', importDoc.restaurant.logo_url))).toBe(true)
  })

  it('warns about bread and dairy in every qurutob, and uses allergens the filter knows', () => {
    for (const dish of importDoc.products) {
      expect(readAllergens(dish.allergens).other, dish.slug).toEqual([])
      if (dish.category === 'qurutob-bowls') expect(dish.allergens, dish.slug).toEqual(expect.arrayContaining(['gluten', 'milk']))
    }
    expect(listsAllergens([{ menu_products: importDoc.products }])).toBe(true)
  })

  it('keeps slugs unique and prefixed with the venue', () => {
    const slugs = [...importDoc.categories, ...importDoc.products].map((entry) => entry.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(slugs.filter((slug) => !slug.startsWith('qurutob-'))).toEqual([])
  })
})

describe('Qurutob seed', () => {
  const quoted = (value: string) => `'${value.replaceAll("'", "''")}'`

  it('contains every category, dish and size of the import', () => {
    for (const category of importDoc.categories) expect(seedSql).toContain(`(${quoted(category.name.ru)}, ${quoted(category.slug)}, ${category.sort_order})`)
    for (const dish of importDoc.products) {
      expect(seedSql, dish.slug).toContain(`(${quoted(dish.category)}, ${quoted(dish.name.ru)}, ${quoted(dish.slug)}, `)
      expect(seedSql, dish.slug).toContain(`, ${dish.price_uzs}, ${dish.sort_order})`)
      dish.sizes.forEach((size, index) => {
        expect(seedSql, dish.slug).toContain(`(${quoted(dish.slug)}, ${quoted(size.name)}, ${size.price_uzs - dish.price_uzs}, ${index})`)
      })
    }
  })

  it('creates the venue only once, as a draft', () => {
    expect(seedSql).toMatch(/if exists \(select 1 from public\.restaurants where slug = 'qurutob'\)/)
    expect(seedSql).toMatch(/is_published, active\)\s+values \('Qurutob\.uz', 'qurutob', .*, false, true\)/)
  })
})

describe('Qurutob profile', () => {
  it('opens in Uzbek, like the printed menu, with Russian and English to switch to', () => {
    const profile = getVenueProfile('qurutob')
    expect(profile.languages).toEqual(['uz', 'ru', 'en'])
    expect(profile.defaultLanguage).toBe('uz')
    expect(profile.description).toEqual({ uz: importDoc.restaurant.description.uz, en: importDoc.restaurant.description.en })
  })
})
