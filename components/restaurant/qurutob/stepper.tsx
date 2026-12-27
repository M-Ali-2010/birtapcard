'use client'

import { Icon } from '@/components/ui/icons'
import type { GuestMenu } from '@/components/restaurant/use-guest-menu'

export function Stepper({ label, count, copy, onChange }: {
  label: string
  count: number
  copy: GuestMenu['copy']
  onChange: (delta: number) => void
}) {
  return (
    <div className="qu-stepper" role="group" aria-label={`${label}, ${count}`}>
      <button type="button" aria-label={`${copy.remove}: ${label}`} onClick={() => onChange(-1)}>
        <Icon name="minus" size={18} />
      </button>
      <span aria-live="polite">{count}</span>
      <button type="button" aria-label={`${copy.add}: ${label}`} onClick={() => onChange(1)}>
        <Icon name="plus" size={18} />
      </button>
    </div>
  )
}
