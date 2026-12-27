/**
 * One id per distinct order. When the connection drops, the guest cannot know whether the kitchen got
 * the order; retrying the same cart sends the same id, and the server answers with the first order
 * instead of cooking everything twice.
 */

type OrderRequest = { id: string; fingerprint: string; at: number }

const TTL_MS = 30 * 60 * 1000

/** Kept in memory too: storage can be blocked in private mode and in-app browsers. */
const inMemory = new Map<string, OrderRequest>()

const storageKey = (slug: string, table: string) => `rm:v1:order-request:${slug}:${table}`

function read(key: string): OrderRequest | undefined {
  try {
    const saved = window.sessionStorage.getItem(key)
    if (saved) return JSON.parse(saved) as OrderRequest
  } catch {
    // Blocked or damaged storage: the copy in memory is enough for this visit.
  }
  return inMemory.get(key)
}

function newUuid(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  // Older phones, and pages opened over plain http, have no randomUUID.
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-')
}

export function getOrderRequestId(slug: string, table: string, order: unknown, now = Date.now()): string {
  const key = storageKey(slug, table)
  const fingerprint = JSON.stringify(order)
  const saved = read(key)
  if (saved && saved.fingerprint === fingerprint && now - saved.at < TTL_MS) return saved.id

  const request: OrderRequest = { id: newUuid(), fingerprint, at: now }
  inMemory.set(key, request)
  try {
    window.sessionStorage.setItem(key, JSON.stringify(request))
  } catch {
    // See read().
  }
  return request.id
}

/** Call once the order is placed: the same dishes ordered again are a new order. */
export function forgetOrderRequest(slug: string, table: string): void {
  const key = storageKey(slug, table)
  inMemory.delete(key)
  try {
    window.sessionStorage.removeItem(key)
  } catch {
    // See read().
  }
}
