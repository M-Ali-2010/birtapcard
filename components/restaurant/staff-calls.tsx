'use client'

import { Icon } from '@/components/ui/icons'
import { CALL_LATE_MS, CALL_WISHES, type StaffCall } from '@/lib/restaurant/waiter-calls'

function waited(createdAt: string): string {
  const minutes = Math.floor((Date.now() - new Date(createdAt).getTime()) / 60_000)
  return minutes < 1 ? 'только что' : `${minutes} мин`
}

/** Tables that called the waiter, on top of the orders: one tap to take the call, one to close it. */
export default function StaffCalls({ calls, busy, onAnswer }: {
  calls: StaffCall[]
  busy: boolean
  onAnswer: (call: StaffCall, status: 'in_progress' | 'resolved') => void
}) {
  if (!calls.length) return null
  return (
    <section className="ra-calls" aria-label="Вызовы со столов" aria-live="polite">
      {calls.map((call) => {
        const taken = call.status === 'in_progress'
        const late = !taken && Date.now() - new Date(call.created_at).getTime() > CALL_LATE_MS
        return (
          <article key={call.id} className={`ra-call ${taken ? 'is-taken' : ''} ${late ? 'is-late' : ''}`}>
            <span className="ra-call-bell" aria-hidden="true"><Icon name={taken ? 'check' : 'bell'} size={20} /></span>
            <p>
              <strong>Стол {call.dining_tables?.table_number ?? '—'}</strong>
              <span>{CALL_WISHES[call.kind]}</span>
              <small>{taken ? 'вы идёте' : waited(call.created_at)}</small>
            </p>
            <button type="button" disabled={busy} onClick={() => onAnswer(call, taken ? 'resolved' : 'in_progress')}>
              {taken ? 'Готово' : 'Иду'}
            </button>
          </article>
        )
      })}
    </section>
  )
}
