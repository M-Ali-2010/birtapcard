/**
 * lib/telegram/init-data.ts
 *
 * Кто открыл Mini App. Верить можно только строке initData, подписанной ботом: telegram_id из
 * тела запроса или initDataUnsafe подставит кто угодно.
 * Правила подписи: https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

const MAX_AGE_MS = 24 * 60 * 60 * 1000

export type LaunchUser = { id: number; first_name?: string; last_name?: string; username?: string }
export type LaunchCheck = { ok: true; user: LaunchUser } | { ok: false; reason: 'invalid' | 'expired' }

const INVALID: LaunchCheck = { ok: false, reason: 'invalid' }

export function verifyInitData(initData: string, botToken: string, now: Date): LaunchCheck {
  const fields = new URLSearchParams(initData)
  const hash = fields.get('hash') ?? ''
  fields.delete('hash')
  if (!/^[0-9a-f]{64}$/.test(hash)) return INVALID

  const signed = [...fields].map(([key, value]) => `${key}=${value}`).sort().join('\n')
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest()
  const expected = createHmac('sha256', secret).update(signed).digest()
  if (!timingSafeEqual(expected, Buffer.from(hash, 'hex'))) return INVALID

  const openedAt = Number(fields.get('auth_date')) * 1000
  if (!(now.getTime() - openedAt < MAX_AGE_MS)) return { ok: false, reason: 'expired' }

  try {
    const user = JSON.parse(fields.get('user') ?? '') as LaunchUser
    return Number.isSafeInteger(user?.id) ? { ok: true, user } : INVALID
  } catch {
    return INVALID
  }
}
