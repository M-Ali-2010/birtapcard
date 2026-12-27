import { KNOWN_ALLERGENS, type AllergenId } from './types'

/**
 * Venues enter allergens as ids ("milk") or as words in their own language ("молоко"). The filter must
 * understand both: a dish it fails to recognise would be shown to a guest who asked not to see it.
 */
const NAMES: Record<AllergenId, readonly string[]> = {
  milk: ['milk', 'dairy', 'lactose', 'молоко', 'молочные продукты', 'лактоза', 'sut'],
  gluten: ['gluten', 'wheat', 'глютен', 'пшеница', 'kleykovina', 'bugdoy'],
  nuts: ['nuts', 'nut', 'орехи', 'орех', 'yongoq'],
  eggs: ['eggs', 'egg', 'яйца', 'яйцо', 'tuxum'],
  fish: ['fish', 'рыба', 'baliq'],
  spicy: ['spicy', 'острое', 'острый', 'achchiq'],
}

const ID_BY_NAME = new Map(KNOWN_ALLERGENS.flatMap(({ id }) => NAMES[id].map((name) => [name, id] as const)))

type WithAllergens = { allergens: string[] | null }

export function readAllergens(raw: string[] | null): { known: AllergenId[]; other: string[] } {
  const known = new Set<AllergenId>()
  const other: string[] = []
  for (const entry of raw ?? []) {
    const id = ID_BY_NAME.get(entry.toLowerCase().replace(/[ʻʼ’‘`']/g, '').trim())
    if (id) known.add(id)
    else if (entry.trim()) other.push(entry.trim())
  }
  return { known: [...known], other }
}

export function isExcludedByAllergens(dish: WithAllergens, excluded: readonly string[]): boolean {
  return excluded.length > 0 && readAllergens(dish.allergens).known.some((id) => excluded.includes(id))
}

/** False when no dish has allergens filled in. "Gluten-free" would then show the whole menu, bread included. */
export function listsAllergens(categories: readonly { menu_products: readonly WithAllergens[] }[]): boolean {
  return categories.some((category) => category.menu_products.some((dish) => (dish.allergens?.length ?? 0) > 0))
}
