import type { PublicCategory, PublicProduct, PublicRestaurantMenu } from '@/lib/restaurant/types'
// Relative import so the unit tests (plain vitest, no path aliases) can load this module.
import { MEAL_LABELS, WEEKDAYS, type MealKind } from './weekly-menu'

/**
 * Built-in copy of a weekly-view venue's menu, shown only when the database returns nothing usable
 * (query error, venue hidden or missing, every dish deleted). The admin panel stays the source of
 * truth: as soon as the database has dishes again, the page shows them instead of this copy.
 *
 * Diamond Infinity: copied from the menu entered in the admin panel on 2026-12-17.
 */

type Dish = { name: string; description?: string }
type DayMenu = Partial<Record<MealKind, Dish[]>>
type FallbackVenue = { name: string; days: Record<string, DayMenu> }

const FALLBACK_VENUES: Record<string, FallbackVenue> = {
  'diamond-infinity': {
    name: 'Diamond Infinity',
    days: {
      mon: {
        breakfast: [
          { name: 'Омлет' },
          { name: 'Баурсаки' },
        ],
        lunch: [{ name: 'Борщ' }],
        dinner: [{ name: 'Кавоб' }],
      },
      tue: {
        breakfast: [{ name: 'Овсяная Каша' }],
        lunch: [{ name: 'Мастава' }],
        dinner: [{ name: 'Димлама' }],
      },
      wed: {
        breakfast: [{ name: 'Панкейки со сметаной' }],
        lunch: [{ name: 'Суп из костей' }],
        dinner: [{ name: 'Самбуса' }],
      },
      thu: {
        breakfast: [{ name: 'Каша манная' }],
        lunch: [{ name: 'Ош' }],
        dinner: [{ name: 'Щи' }],
      },
      fri: {
        breakfast: [{ name: 'Шакшука' }],
        lunch: [{ name: 'Ошу-орд' }],
        dinner: [{ name: 'Голубцы' }],
      },
      sat: {
        breakfast: [{ name: 'Рисовая каша' }],
        lunch: [
          { name: 'Котлеты' },
          { name: 'Гуляш' },
        ],
        sides: [{ name: 'Гречка, Макароны, Пюре и Рис' }],
        dinner: [{ name: 'Тефтели' }],
      },
      sun: {
        breakfast: [
          {
            name: 'Блинчики с мясом либо творогом',
            description: 'На выбор "Блинчики с Мясом" либо "Блинчики с Творогом"',
          },
        ],
        lunch: [{ name: 'Куриный суп' }],
        dinner: [{ name: 'Чебуреки' }],
      },
    },
  },
}

const MEAL_ORDER: MealKind[] = ['breakfast', 'lunch', 'sides', 'snack', 'dinner', 'other']

function fallbackCategories(slug: string, venue: FallbackVenue): PublicCategory[] {
  const categories: PublicCategory[] = []
  for (const day of WEEKDAYS) {
    const dayMenu = venue.days[day.key] ?? {}
    for (const meal of MEAL_ORDER) {
      const dishes = dayMenu[meal]
      if (!dishes?.length) continue
      const categoryId = `fallback-${slug}-${day.key}-${meal}`
      categories.push({
        id: categoryId,
        name: `${day.name}: ${MEAL_LABELS[meal]}`,
        slug: `${day.key}-${meal}`,
        description: null,
        sort_order: categories.length,
        menu_products: dishes.map((dish, index): PublicProduct => ({
          id: `${categoryId}-${index}`,
          category_id: categoryId,
          name: dish.name,
          slug: `${day.key}-${meal}-${index}`,
          description: dish.description ?? null,
          ingredients: null,
          allergens: [],
          portion: null,
          image_url: null,
          price_uzs: 0,
          preparation_minutes: null,
          is_popular: false,
          is_new: false,
          available: true,
          product_modifier_groups: [],
        })),
      })
    }
  }
  return categories
}

export function getWeeklyFallbackMenu(slug: string, tableNumber: string): PublicRestaurantMenu | null {
  const venue = FALLBACK_VENUES[slug]
  if (!venue) return null
  return {
    restaurant: {
      id: `fallback-${slug}`,
      name: venue.name,
      slug,
      description: null,
      logo_url: null,
      cover_url: null,
      address: null,
      phone: null,
      currency: 'UZS',
    },
    table: { id: `fallback-${slug}-table`, table_number: tableNumber },
    calls: false,
    categories: fallbackCategories(slug, venue),
  }
}
