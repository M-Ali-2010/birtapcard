import type { ReactNode } from 'react'
import { Plate } from './plate'
import { Wordmark } from './wordmark'

/** The logo itself. The menu starts from exactly this picture and turns the plate into the table. */
export function Splash({ onPlate, below, children }: {
  /** Painted on the plate, such as the table's number. */
  onPlate?: ReactNode
  below?: ReactNode
  /** What went wrong and what to do: the plate stops turning. */
  children?: ReactNode
}) {
  return (
    <main className={'qu-splash' + (children ? ' is-stopped' : '')} aria-busy={!children}>
      <div className="qu-splash-plate">
        <Plate />
        {onPlate}
      </div>
      <Wordmark className="qu-splash-word" label="Qurutob.uz" />
      {below}
      {children && <div className="qu-splash-note" role="alert">{children}</div>}
    </main>
  )
}
