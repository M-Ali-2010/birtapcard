import type { ReactNode } from 'react'
import { Cormorant_Garamond, Manrope, Unbounded } from 'next/font/google'

const menuDisplay = Cormorant_Garamond({
  subsets: ['latin', 'cyrillic'],
  weight: ['500', '600', '700'],
  variable: '--font-menu-display',
  display: 'swap',
})

const menuSans = Manrope({
  subsets: ['latin', 'cyrillic'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-menu-sans',
  display: 'swap',
})

// Mant Uyg'ur guest menu display face. Not preloaded: only that venue's pages use it.
const mantDisplay = Unbounded({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-mant-display',
  display: 'swap',
  preload: false,
})

/** Typefaces of the venue themes. They load with the pages that use them and nowhere else. */
export function MenuFonts({ children }: { children: ReactNode }) {
  return (
    <div className={`${menuDisplay.variable} ${menuSans.variable} ${mantDisplay.variable}`} style={{ display: 'contents' }}>
      {children}
    </div>
  )
}
