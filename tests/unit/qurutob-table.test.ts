import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  bowlPhoto, bowlScale, garnishFor, guestsFor, nameWidth, onTable, photoKind, seatAngles, sizeGroup, sizeLabel, smallPhoto, splitName, spreadTable, tinyPhoto,
} from '../../components/restaurant/qurutob/table'
import type { PublicModifierGroup, PublicProduct } from '../../lib/restaurant/types'

const group = (names: string[], rules: Partial<PublicModifierGroup> = {}): PublicModifierGroup => ({
  id: names.join(), name: 'Порция', required: true, min_select: 1, max_select: 1, sort_order: 0, ...rules,
  product_modifiers: names.map((name, index) => ({ id: name, name, price_delta_uzs: index * 1000, sort_order: index })),
})
const dish = (...groups: PublicModifierGroup[]) => ({ product_modifier_groups: groups }) as unknown as PublicProduct

describe('guests around the table', () => {
  it('sets a tea bowl for everyone a portion feeds', () => {
    expect(['1 порция', '2 порции', '4–5 порций', '6-7 порций'].map(guestsFor)).toEqual([1, 2, 5, 7])
  })

  it('sets none for a weight or an unknown word, and never crowds the table', () => {
    expect(['500 г', '1 кг', 'Большая', ''].map(guestsFor)).toEqual([0, 0, 0, 0])
    expect(guestsFor('50 порций')).toBe(10)
  })

  it('keeps every tea bowl in front or at the sides, where the big bowl does not hide it', () => {
    for (let count = 1; count <= 10; count++) {
      const angles = seatAngles(count)
      expect(angles).toHaveLength(count)
      expect(new Set(angles).size).toBe(count)
      for (const angle of angles) expect(Math.abs(angle - 180), `${count} guests`).toBeLessThanOrEqual(110)
      expect(angles.reduce((sum, angle) => sum + angle, 0) / count).toBeCloseTo(180)
    }
    expect(seatAngles(0)).toEqual([])
  })

  it('grows the bowl with the company', () => {
    const sizes = [1, 2, 3, 5, 7].map(bowlScale)
    expect(sizes).toEqual([...sizes].sort((a, b) => a - b))
    expect(new Set(sizes).size).toBe(5)
    expect(bowlScale(0)).toBeGreaterThan(sizes[0])
    expect(bowlScale(10)).toBeLessThanOrEqual(1.05)
  })
})

describe('the table in perspective', () => {
  it('leaves the centre where it is and flattens the circle', () => {
    expect(onTable(0, 0)).toEqual({ x: 0, y: 0, scale: 1 })
    const front = onTable(1, 180)
    expect(front.y).toBeGreaterThan(0.5)
    expect(front.y).toBeLessThan(0.8)
  })

  it('draws near things lower and larger than far ones', () => {
    const [near, far] = [onTable(0.8, 180), onTable(0.8, 0)]
    expect(near.scale).toBeGreaterThan(1)
    expect(far.scale).toBeLessThan(1)
    expect(near.y).toBeGreaterThan(-far.y)
  })
})

describe('sizes of a dish', () => {
  it('finds the one required choice that can be added with a single tap', () => {
    expect(sizeGroup(dish(group(['500 г', '1 кг'])))?.product_modifiers.map((size) => size.name)).toEqual(['500 г', '1 кг'])
  })

  it('leaves extras, optional and several choices to the dish sheet', () => {
    expect(sizeGroup(dish())).toBeNull()
    expect(sizeGroup(dish(group(['Сыр'], { required: false, min_select: 0 })))).toBeNull()
    expect(sizeGroup(dish(group(['Сыр', 'Лук'], { max_select: 2 })))).toBeNull()
    expect(sizeGroup(dish(group(['500 г', '1 кг']), group(['Сыр'], { required: false, min_select: 0 })))).toBeNull()
  })

  it('shortens portions to numbers and keeps other names whole', () => {
    expect(['1 порция', '4–5 порций', '500 г'].map(sizeLabel)).toEqual(['1', '4–5', '500 г'])
  })
})

describe('the order set out on the table', () => {
  it('finds room on the plate for every dish, each in a place of its own', () => {
    for (let count = 1; count <= 12; count++) {
      const places = spreadTable(count)
      expect(places).toHaveLength(Math.min(count, 8))
      expect(new Set(places.map(({ x, y }) => `${x},${y}`)).size).toBe(places.length)
      for (const { x, y, size } of places) {
        // The plate is an ellipse 1 wide and 0.6 high around the middle; the middle of a dish stays well inside.
        expect(Math.hypot(x / 0.42, y / 0.26), `${count} dishes`).toBeLessThanOrEqual(1)
        expect(size).toBeGreaterThan(0.2)
      }
    }
    expect(spreadTable(0)).toEqual([])
  })

  it('puts nearer dishes in front of farther ones and makes room by making them smaller', () => {
    const places = spreadTable(6)
    expect(places.map(({ y }) => y)).toEqual([...places.map(({ y }) => y)].sort((a, b) => a - b))
    const sizes = [1, 2, 3, 4, 5, 6, 8].map((count) => spreadTable(count)[0].size)
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a))
  })
})

describe('the name behind the bowl', () => {
  it('sets the first word large and keeps the rest beside it', () => {
    expect(splitName('Qurutob samsali')).toEqual(['Qurutob', 'samsali'])
    expect(splitName('Курутоб с самсой')).toEqual(['Курутоб', 'с самсой'])
    expect(splitName('Shakarob')).toEqual(['Shakarob', ''])
    expect(splitName('  Qurutob   MIX ')).toEqual(['Qurutob', 'MIX'])
  })
})

describe('the size of the name', () => {
  // Widths in em as Chrome draws them in El Messiri bold.
  const DRAWN = { Qurutob: 3.74, Shakarob: 4.11, 'Qurutob.uz': 5.02, 'Курутоб': 3.73, 'Шакароб': 4.13, Vegetarian: 4.71, Milliy: 2.43, 'Фирменный': 5.59, Mix: 1.63 }

  it('never underestimates a word, or it would run off the screen, and wastes little room', () => {
    for (const [word, width] of Object.entries(DRAWN)) {
      expect(nameWidth(word), word).toBeGreaterThanOrEqual(width)
      expect(nameWidth(word), word).toBeLessThan(width * 1.16)
    }
  })
})

describe('what flies around the bowl', () => {
  const files = readdirSync(join(__dirname, '../../public/venues/qurutob/garnish')).map((file) => file.replace('.webp', ''))

  it('shows for each dish only things from its own list of ingredients, and pictures that exist', () => {
    expect(garnishFor('qurutob-samsa').some((name) => name.startsWith('samsa'))).toBe(true)
    expect(garnishFor('qurutob-meat').some((name) => name.startsWith('samsa'))).toBe(false)
    expect(garnishFor('qurutob-shakarob').some((name) => name.startsWith('onion'))).toBe(true)
    for (const slug of ['qurutob-meat', 'qurutob-samsa', 'qurutob-mix', 'qurutob-shakarob']) {
      expect(garnishFor(slug)).toHaveLength(6)
      for (const name of garnishFor(slug)) expect(files, slug).toContain(name)
    }
  })

  it('promises nothing about a dish it does not know', () => {
    expect(garnishFor('a-new-dish')).toEqual([])
  })
})

describe('dish photos', () => {
  it('stands our cut-out dishes on the table and frames anything uploaded later', () => {
    expect(photoKind('/venues/qurutob/greek.webp')).toBe('whole')
    expect(photoKind('/venues/qurutob/shakarob.webp')).toBe('whole')
    expect(photoKind('https://x.supabase.co/storage/v1/object/public/menu/pizza.jpg')).toBe('photo')
    expect(photoKind('/venues/mant-uygur/khanum.webp')).toBe('photo')
    expect(photoKind(null)).toBe('none')
    expect(photoKind('')).toBe('none')
  })

  it('has a small copy only for our own photos', () => {
    expect(smallPhoto('/venues/qurutob/greek.webp')).toBe('/venues/qurutob/greek-sm.webp')
    expect(smallPhoto('https://x.supabase.co/menu/pizza.webp')).toBe('https://x.supabase.co/menu/pizza.webp')
  })

  it('has a tiny picture for the buttons', () => {
    expect(tinyPhoto('/venues/qurutob/greek.webp')).toBe('/venues/qurutob/greek-xs.webp')
    expect(tinyPhoto('https://x.supabase.co/menu/pizza.webp')).toBe('https://x.supabase.co/menu/pizza.webp')
  })

  it('gives phones a lighter picture of the bowls that have one', () => {
    const { src, srcSet } = bowlPhoto('/venues/qurutob/shakarob.webp')
    expect(src).toBe('/venues/qurutob/shakarob.webp')
    expect(srcSet).toBe('/venues/qurutob/shakarob-md.webp 760w, /venues/qurutob/shakarob.webp 1040w')
    expect(bowlPhoto('/venues/qurutob/greek.webp')).toEqual({ src: '/venues/qurutob/greek.webp' })
    expect(bowlPhoto('https://x.supabase.co/menu/bowl.webp')).toEqual({ src: 'https://x.supabase.co/menu/bowl.webp' })
  })
})
