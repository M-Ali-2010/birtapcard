import type { PublicModifierGroup, PublicProduct } from '@/lib/restaurant/types'

/**
 * The plate as a table: how many tea bowls stand around the big one, where they stand, how large the
 * bowl is. Lengths are in plate radii, so the scene scales with the screen.
 */

/** Must match the tilt of .qu-plate in qurutob.css. */
const TILT = (54 * Math.PI) / 180
const PERSPECTIVE = 7
const MAX_GUESTS = 10

/** "4–5 порций" feeds up to five. Weights and unknown words feed nobody in particular. */
export function guestsFor(sizeName: string): number {
  const match = /(\d+)(?:\s*[–-]\s*(\d+))?\s*(?:порц|перс|чел|kishi|porsiya)/iu.exec(sizeName)
  return match ? Math.min(Number(match[2] ?? match[1]), MAX_GUESTS) : 0
}

/** Clockwise from the far side of the table: 180 is the near edge. */
export function seatAngles(guests: number): number[] {
  if (guests <= 1) return guests === 1 ? [180] : []
  const spread = Math.min(220, 110 + 20 * (guests - 1))
  return Array.from({ length: guests }, (_, seat) => 180 - spread / 2 + (spread * seat) / (guests - 1))
}

/** Where a point of the plate lands on the screen: from the centre, x to the right and y down. */
export function onTable(radius: number, degrees: number): { x: number; y: number; scale: number } {
  const angle = (degrees * Math.PI) / 180
  const forward = -radius * Math.cos(angle)
  const scale = PERSPECTIVE / (PERSPECTIVE - forward * Math.sin(TILT))
  const round = (value: number) => Math.round(value * 1e4) / 1e4 + 0
  return { x: round(radius * Math.sin(angle) * scale), y: round(forward * Math.cos(TILT) * scale), scale: round(scale) }
}

export function bowlScale(guests: number): number {
  return guests ? Math.min(0.76 + (0.28 * (guests - 1)) / 6, 1.05) : 0.9
}

/** The dish's sizes when choosing one is all the guest has to do. Anything else needs the dish sheet. */
export function sizeGroup(product: PublicProduct): PublicModifierGroup | null {
  const [group, ...others] = product.product_modifier_groups
  return group && !others.length && group.required && group.max_select === 1 ? group : null
}

/** "4–5 порций" → "4–5" for the picker, where the heading already says "portions". */
export function sizeLabel(name: string): string {
  return /^([\d–-]+)\s*порц/u.exec(name)?.[1] ?? name
}

const OWN_PHOTO = /^\/venues\/qurutob\/[\w-]+\.webp$/

export type PhotoKind = 'whole' | 'photo' | 'none'

/** Our photos are dishes without a background and stand on the table. Anything the venue uploads later is a plain rectangle. */
export function photoKind(url: string | null): PhotoKind {
  if (!url) return 'none'
  return OWN_PHOTO.test(url) ? 'whole' : 'photo'
}

const inSize = (url: string, size: string) => (OWN_PHOTO.test(url) ? url.replace('.webp', `-${size}.webp`) : url)

/** 460 px wide, for the list and the set table. */
export const smallPhoto = (url: string) => inSize(url, 'sm')

/** 180 px wide, for buttons. */
export const tinyPhoto = (url: string) => inSize(url, 'xs')

const BOWL = /^\/venues\/qurutob\/(qurutob-\w+|shakarob)\.webp$/

/** The bowl on the big plate: phones do not need the picture made for a computer. */
export function bowlPhoto(url: string): { src: string; srcSet?: string; sizes?: string } {
  if (!BOWL.test(url)) return { src: url }
  return { src: url, srcSet: `${inSize(url, 'md')} 760w, ${url} 1040w`, sizes: '(min-width: 960px) 33vw, 62vw' }
}

/** "Qurutob samsali" → the word set behind the bowl and the words beside it. */
export function splitName(name: string): [main: string, rest: string] {
  const [main = '', ...rest] = name.trim().split(/\s+/)
  return [main, rest.join(' ')]
}

/**
 * What flies up when a bowl lands: only what that dish's photo or its list of ingredients shows. The last
 * two are drawn large and out of focus, so they are things a guest knows by colour alone.
 */
const GARNISH: Record<string, readonly string[]> = {
  'qurutob-meat': ['chili-1', 'tomato-1', 'leaf-3', 'beef', 'onion-1', 'basil-1'],
  'qurutob-samsa': ['samsa-1', 'tomato-2', 'basil-2', 'samsa-2', 'chili-2', 'leaf-1'],
  'qurutob-mix': ['samsa-2', 'tomato-1', 'leaf-1', 'beef', 'cucumber-1', 'basil-1'],
  'qurutob-shakarob': ['onion-1', 'tomato-2', 'basil-2', 'beef', 'cucumber-1', 'leaf-3'],
}

export function garnishFor(slug: string): readonly string[] {
  return GARNISH[slug] ?? []
}

/** How wide a word is in the display face, in em and a little generous: the name fills the screen from edge to edge. */
export function nameWidth(word: string): number {
  const width = (letter: string) => {
    if (/[ilIj1.,'‘’!]/.test(letter)) return 0.31
    if (/[trfsгт]/.test(letter)) return 0.46
    if (/[mwшщжюфым]/.test(letter)) return 0.84
    if (/[MWШЩЖЮФМЫ]/.test(letter)) return 0.98
    return letter === letter.toUpperCase() && letter !== letter.toLowerCase() ? 0.74 : 0.57
  }
  return Math.round([...word].reduce((sum, letter) => sum + width(letter), 0) * 100) / 100
}

export type Place = { x: number; y: number; size: number }

const SPREADS: Record<number, [size: number, ...places: [x: number, y: number][]]> = {
  1: [0.58, [0, 0]],
  2: [0.47, [-0.22, 0], [0.22, 0.02]],
  3: [0.42, [0, -0.14], [-0.24, 0.07], [0.24, 0.07]],
  4: [0.38, [-0.2, -0.13], [0.2, -0.13], [-0.23, 0.1], [0.23, 0.1]],
  5: [0.35, [0, -0.17], [-0.29, -0.04], [0.29, -0.04], [-0.16, 0.13], [0.16, 0.13]],
  6: [0.32, [-0.18, -0.16], [0.18, -0.16], [-0.33, 0], [0.33, 0], [-0.16, 0.14], [0.16, 0.14]],
  7: [0.3, [-0.18, -0.17], [0.18, -0.17], [-0.34, -0.01], [0, 0], [0.34, -0.01], [-0.18, 0.15], [0.18, 0.15]],
  8: [0.28, [0, -0.2], [-0.24, -0.13], [0.24, -0.13], [-0.37, 0.02], [0.37, 0.02], [-0.22, 0.15], [0.22, 0.15], [0, 0.19]],
}

/** Where the dishes of an order stand on the plate, in plate widths from its middle, the farthest first. */
export function spreadTable(count: number): Place[] {
  if (count < 1) return []
  const [size, ...places] = SPREADS[Math.min(count, 8)]
  return places.map(([x, y]) => ({ x, y, size }))
}
