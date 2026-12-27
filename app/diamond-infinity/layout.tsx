import type { ReactNode } from 'react'
import { MenuFonts } from '@/components/restaurant/menu-fonts'

/** The clinic's brand book sets its pages in Cormorant Garamond and Manrope. */
export default function Layout({ children }: { children: ReactNode }) {
  return <MenuFonts>{children}</MenuFonts>
}
