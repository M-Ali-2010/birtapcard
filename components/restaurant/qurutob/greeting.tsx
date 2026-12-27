import { MENU_COPY, type MenuLanguage } from '@/lib/restaurant/menu-language'
import { QURUTOB_COPY } from './copy'

/** The table's number painted on the plate, as on the card the guest has just touched. */
export function PlateNumber({ table }: { table: string }) {
  return (
    <span className="qu-number" style={{ '--long': Math.max(1, table.length) } as React.CSSProperties} aria-hidden="true">
      <span>{table}</span>
    </span>
  )
}

export function Greeting({ table, language }: { table: string; language: MenuLanguage }) {
  return (
    <p className="qu-greeting">
      <strong>{QURUTOB_COPY[language].welcome}</strong>
      <span>{MENU_COPY[language].table} {table}</span>
    </p>
  )
}
