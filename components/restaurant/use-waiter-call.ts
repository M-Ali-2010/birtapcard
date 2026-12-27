'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { callPhase, type CallKind, type CallPhase, type GuestCall } from '@/lib/restaurant/waiter-calls'

const POLL_MS = 4000
const TIMEOUT_MS = 10_000
/** How long the card stays after the last change; the button keeps showing the state. */
const CARD_MS = 7000

export type WaiterCall = {
  /** Somebody will get the call. Otherwise the button is not shown at all. */
  available: boolean
  phase: CallPhase
  /** What the waiter was asked for. */
  kind: CallKind
  sending: boolean
  failed: boolean
  /** The card with the state of the call is on the screen. */
  open: boolean
  send: (kind: CallKind) => Promise<void>
  cancel: () => Promise<void>
  show: () => void
  hide: () => void
}

/** `at`: when this phone first saw the call. The phone's own clock, which may differ from the server's. */
type Followed = GuestCall & { at: number }

const storageKey = (slug: string, table: string) => `rm:v1:call:${slug}:${table}`

function remember(key: string, call: Followed | null) {
  try {
    if (call) window.sessionStorage.setItem(key, JSON.stringify({ id: call.id, at: call.at }))
    else window.sessionStorage.removeItem(key)
  } catch {
    // Storage blocked: the call is followed until the page is closed.
  }
}

function request(path: string, init: RequestInit = {}) {
  return fetch('/api/restaurant/public/calls' + path, {
    cache: 'no-store', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'Content-Type': 'application/json' }, ...init,
  })
}

/** Calls the waiter to this table and follows the answer, also after the page was opened again. */
export function useWaiterCall(slug: string | undefined, table: string | undefined, available: boolean): WaiterCall {
  const [call, setCall] = useState<Followed | null>(null)
  const [now, setNow] = useState(0)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [open, setOpen] = useState(false)
  const key = available && slug && table ? storageKey(slug, table) : null
  const id = call?.id

  const phase = callPhase(call && { status: call.status, created_at: new Date(call.at).toISOString() }, now)

  const follow = useCallback((next: Followed | null) => {
    if (key) remember(key, next)
    setNow(Date.now())
    setCall(next)
  }, [key])

  const check = useCallback(async (callId: string, at: number) => {
    try {
      const response = await request('/' + callId)
      if (response.status === 404) return follow(null)
      if (!response.ok) return setNow(Date.now())
      const fresh: GuestCall = await response.json()
      follow(fresh.status === 'pending' || fresh.status === 'in_progress' ? { ...fresh, at } : null)
    } catch {
      setNow(Date.now()) // No connection for a moment: the last known state stays.
    }
  }, [follow])

  useEffect(() => {
    if (!key) return
    try {
      const saved = JSON.parse(window.sessionStorage.getItem(key) ?? 'null') as { id: string; at: number } | null
      if (saved?.id) check(saved.id, saved.at)
    } catch {
      // Blocked or damaged storage: there is no call to continue.
    }
  }, [key, check])

  const at = call?.at
  useEffect(() => {
    if (!id || at === undefined || phase === 'none') return
    const look = () => { if (!document.hidden) check(id, at) }
    const timer = setInterval(look, POLL_MS)
    document.addEventListener('visibilitychange', look)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', look)
    }
  }, [id, at, phase, check])

  // News brings the card back: the waiter is coming, or nobody answers.
  const last = useRef<CallPhase>('none')
  useEffect(() => {
    if (last.current !== 'none' && phase !== last.current && (phase === 'coming' || phase === 'late')) {
      setOpen(true)
      try {
        navigator.vibrate?.(phase === 'coming' ? [20, 70, 20] : 12)
      } catch {
        // No vibration on this phone.
      }
    }
    if (last.current !== 'none' && phase === 'none') setOpen(false)
    last.current = phase
  }, [phase])

  const kind = call?.kind ?? 'waiter'
  useEffect(() => {
    if (!open || sending || failed || phase === 'late') return
    const timer = setTimeout(() => setOpen(false), CARD_MS)
    return () => clearTimeout(timer)
  }, [open, sending, failed, phase, kind])

  async function send(next: CallKind) {
    if (!key || sending) return
    setOpen(true)
    setSending(true)
    setFailed(false)
    try {
      const response = await request('', { method: 'POST', body: JSON.stringify({ slug, table, kind: next }) })
      if (!response.ok) throw new Error('not sent')
      const sent: GuestCall = await response.json()
      follow({ ...sent, at: sent.id === id && at !== undefined ? at : Date.now() })
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  async function cancel() {
    if (!id) return
    follow(null)
    setOpen(false)
    await request('/' + id, { method: 'PATCH', body: JSON.stringify({ action: 'cancel' }) }).catch(() => {})
  }

  return {
    available: key !== null, phase, kind, sending, failed, open, send, cancel,
    show: () => setOpen(true),
    hide: () => { setOpen(false); setFailed(false) },
  }
}
