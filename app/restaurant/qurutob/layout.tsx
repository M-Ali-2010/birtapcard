import type { ReactNode } from 'react'
import { displayFont, textFont } from '@/components/restaurant/qurutob/fonts'
import '@/components/restaurant/qurutob/qurutob.css'

/** Qurutob.uz has a page of its own instead of a theme, so its fonts and styles load for its guests only. */
export default function QurutobLayout({ children }: { children: ReactNode }) {
  return <div className={`qu ${displayFont.variable} ${textFont.variable}`}>{children}</div>
}
