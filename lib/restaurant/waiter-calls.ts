/** A guest taps "Call the waiter" at the table; the staff see it on the orders screen and answer. */

/** What the guest needs. `waiter` is the plain call, the others tell the staff what to bring at once. */
export const CALL_KINDS = ['waiter', 'bill', 'water', 'cutlery'] as const
export type CallKind = (typeof CALL_KINDS)[number]
export type CallStatus = 'pending' | 'in_progress' | 'resolved' | 'cancelled'

export type GuestCall = { id: string; kind: CallKind; status: CallStatus; created_at: string }
export type StaffCall = GuestCall & { dining_tables: { table_number: string } | null }

/** What a guest may see: nothing about the venue or other tables. */
export const GUEST_CALL_COLUMNS = 'id, kind, status, created_at'
export const forGuest = ({ id, kind, status, created_at }: GuestCall): GuestCall => ({ id, kind, status, created_at })

/** Older calls are forgotten: the table gets a fresh one, the staff no longer see the old one. */
export const CALL_LIVES_MS = 30 * 60_000
/** From here on the guest is told that nobody has answered yet. */
export const CALL_LATE_MS = 3 * 60_000
/** Calls one table can make while the earlier ones are remembered. */
export const CALLS_PER_TABLE = 12

export const CALL_WISHES: Record<CallKind, string> = {
  waiter: 'зовёт официанта',
  bill: 'просит счёт',
  water: 'просит воду',
  cutlery: 'просит приборы',
}

export function isCallKind(value: unknown): value is CallKind {
  return CALL_KINDS.includes(value as CallKind)
}

/** The start of the period in which calls still count. */
export function callsSince(now = Date.now()): string {
  return new Date(now - CALL_LIVES_MS).toISOString()
}

export type CallPhase = 'none' | 'waiting' | 'late' | 'coming'

export function callPhase(call: Pick<GuestCall, 'status' | 'created_at'> | null, now: number): CallPhase {
  if (!call) return 'none'
  const age = now - new Date(call.created_at).getTime()
  if (age > CALL_LIVES_MS) return 'none'
  if (call.status === 'in_progress') return 'coming'
  if (call.status === 'pending') return age > CALL_LATE_MS ? 'late' : 'waiting'
  return 'none'
}

/** Ids of calls that came in since the last look. `seen` is null on the first load: those are not news. */
export function findNewCalls(seen: ReadonlySet<string> | null, calls: readonly Pick<GuestCall, 'id' | 'status'>[]): string[] {
  if (!seen) return []
  return calls.filter((call) => call.status === 'pending' && !seen.has(call.id)).map((call) => call.id)
}
