import type { ReactNode } from 'react'
import { MenuFonts } from '@/components/restaurant/menu-fonts'

export default function Layout({ children }: { children: ReactNode }) {
  return <MenuFonts>{children}</MenuFonts>
}
