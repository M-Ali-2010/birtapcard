'use client'

import { useEffect, useState, type RefObject } from 'react'
import { Icon } from '@/components/ui/icons'
import { buzz } from '@/components/restaurant/use-guest-menu'
import type { WaiterCall } from '@/components/restaurant/use-waiter-call'
import { MENU_COPY, type MenuLanguage } from '@/lib/restaurant/menu-language'
import styles from './waiter-call.module.css'

const WISHES = ['bill', 'water', 'cutlery'] as const

/** True once the element has left the screen: a round button then takes over from the one inside it. */
export function useOutOfView(element: RefObject<Element | null>): boolean {
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (!element.current) return
    const observer = new IntersectionObserver(([entry]) => setGone(!entry.isIntersecting))
    observer.observe(element.current)
    return () => observer.disconnect()
  }, [element])
  return gone
}

/** The button: one tap calls the waiter, then it shows how the call is going. */
export function CallTrigger({ call, language, look, className = '' }: {
  call: WaiterCall
  language: MenuLanguage
  look: 'pill' | 'bell'
  className?: string
}) {
  if (!call.available) return null
  const { callWaiter, call: words } = MENU_COPY[language]
  const text = call.phase === 'none' ? callWaiter : words[call.phase]
  return (
    <button
      type="button"
      className={`${look === 'pill' ? styles.pill : styles.bell} ${className}`}
      data-phase={call.sending && call.phase === 'none' ? 'waiting' : call.phase}
      aria-label={look === 'bell' ? text : undefined}
      onClick={() => {
        buzz(12)
        if (call.phase === 'none') call.send('waiter')
        else call.show()
      }}
    >
      <Mark phase={call.phase} />
      {look === 'pill' && <span>{text}</span>}
    </button>
  )
}

/** The same button without words, always at hand in the corner. */
export function FloatingCall({ call, language }: { call: WaiterCall; language: MenuLanguage }) {
  if (!call.available || call.open) return null
  return <div className={styles.floating}><CallTrigger call={call} language={language} look="bell" /></div>
}

/** What happens with the call, what to bring, and a way back from a tap made by mistake. */
export function CallCard({ call, language, table }: { call: WaiterCall; language: MenuLanguage; table: string }) {
  if (!call.available || !call.open) return null
  const copy = MENU_COPY[language]
  const words = copy.call
  const { phase, failed } = call
  const state = phase === 'none' ? 'waiting' : phase
  const [title, hint] = failed ? [words.failed, words.failedHint] : [words[state], words[`${state}Hint`]]
  return (
    <section className={styles.card} data-phase={failed ? 'failed' : state} aria-label={copy.callWaiter} lang={language}>
      <span className={styles.mark}><Mark phase={failed ? 'late' : state} /></span>
      <div className={styles.text} role="status">
        <strong key={title}>{title}</strong>
        <span>{copy.table} {table}. {hint}</span>
      </div>
      <button type="button" className={styles.close} onClick={call.hide} aria-label={copy.close}><Icon name="close" size={18} /></button>
      {failed ? (
        <div className={styles.row}><button type="button" className={styles.main} disabled={call.sending} onClick={() => call.send(call.kind)}>{words.again}</button></div>
      ) : state !== 'coming' && (
        <div className={styles.row} role="group" aria-label={words.bring}>
          {WISHES.map((wish) => (
            <button key={wish} type="button" className={styles.wish} aria-pressed={call.kind === wish} disabled={call.sending} onClick={() => { buzz(8); call.send(wish) }}>
              {words[wish]}
            </button>
          ))}
          <button type="button" className={styles.cancel} disabled={call.sending || phase === 'none'} onClick={call.cancel}>{words.cancel}</button>
        </div>
      )}
    </section>
  )
}

function Mark({ phase }: { phase: WaiterCall['phase'] }) {
  return <i className={styles.icon} aria-hidden="true"><Icon name={phase === 'coming' ? 'check' : 'bell'} size={20} /></i>
}
