import { Commissioner, El_Messiri } from 'next/font/google'

/** El Messiri is the face of the printed menu's headings; it has Cyrillic, which the logo lettering lacks. */
export const displayFont = El_Messiri({ subsets: ['latin', 'cyrillic'], variable: '--qu-display', display: 'swap' })

export const textFont = Commissioner({ subsets: ['latin', 'cyrillic'], variable: '--qu-text', display: 'swap' })
