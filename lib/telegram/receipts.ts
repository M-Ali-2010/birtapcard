/**
 * lib/telegram/receipts.ts
 *
 * Решение по заявке на оплату: подтвердить или отклонить.
 *
 * Карточка блокируется по branches.paid_until (lib/scan-lock.ts), поэтому подтверждение
 * продлевает точки заведения, а не только запись в subscriptions. Заявку забираем одним
 * условным обновлением: повторное нажатие или второй администратор ничего не изменят.
 */

import type { SupabaseClient } from '@supabase/supabase-js'

/** Прибавить месяцы; 31 января + 1 месяц = 28 февраля, а не 3 марта */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date)
  const day = result.getUTCDate()
  result.setUTCDate(1)
  result.setUTCMonth(result.getUTCMonth() + months)
  const lastDay = new Date(Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0)).getUTCDate()
  result.setUTCDate(Math.min(day, lastDay))
  return result
}

/** Новый срок: от конца текущего, если он ещё не прошёл (ранняя оплата не сгорает), иначе от сегодня */
export function extendTerm(current: string | null, months: number, now: Date): string {
  const from = current && new Date(current) > now ? new Date(current) : now
  return addMonths(from, months).toISOString()
}

type Refusal = { ok: false; reason: 'not-found' | 'already-decided' | 'error' }

export type Approval = {
  ok: true
  userId: string | null
  /** Точки с новым сроком */
  extended: { name: string; until: string }[]
  /** Что продлить не вышло: администратор делает это руками */
  failed: string[]
}

async function decide(
  supabase: SupabaseClient, receiptId: string, status: 'approved' | 'rejected', now: Date,
): Promise<{ ok: true; receipt: { company_id: string; user_id: string | null; months: number } } | Refusal> {
  const { data, error } = await supabase
    .from('payment_receipts')
    .update({ status, reviewed_at: now.toISOString() })
    .eq('id', receiptId)
    .eq('status', 'pending_review')
    .select('company_id, user_id, months')
    .maybeSingle()
  if (error) {
    console.error('payment_receipts update error:', error)
    return { ok: false, reason: 'error' }
  }
  if (data) return { ok: true, receipt: data }

  const { data: existing } = await supabase.from('payment_receipts').select('id').eq('id', receiptId).maybeSingle()
  return { ok: false, reason: existing ? 'already-decided' : 'not-found' }
}

export async function approveReceipt(supabase: SupabaseClient, receiptId: string, now: Date): Promise<Approval | Refusal> {
  const decision = await decide(supabase, receiptId, 'approved', now)
  if (!decision.ok) return decision
  const { company_id: companyId, months, user_id: userId } = decision.receipt

  const extended: Approval['extended'] = []
  const failed: string[] = []

  // paid_until = null значит «без срока»: такую карточку не блокируют, и срок ей не нужен
  const { data: branches, error: readError } = await supabase
    .from('branches').select('id, name, paid_until').eq('company_id', companyId).not('paid_until', 'is', null).order('name')
  if (readError) failed.push('все точки заведения')

  for (const branch of branches ?? []) {
    const until = extendTerm(branch.paid_until, months, now)
    const { error } = await supabase.from('branches').update({ paid_until: until }).eq('id', branch.id)
    if (error) {
      console.error('branches paid_until update error:', error)
      failed.push(branch.name)
    } else {
      extended.push({ name: branch.name, until })
    }
  }

  const { data: subscription } = await supabase
    .from('subscriptions').select('id, ends_at').eq('company_id', companyId)
    .order('created_at', { ascending: false }).limit(1).maybeSingle()
  const values = { status: 'active', ends_at: extendTerm(subscription?.ends_at ?? null, months, now) }
  const { error: subscriptionError } = subscription
    ? await supabase.from('subscriptions').update(values).eq('id', subscription.id)
    : await supabase.from('subscriptions').insert({ company_id: companyId, ...values })
  if (subscriptionError) {
    console.error('subscriptions save error:', subscriptionError)
    failed.push('запись о подписке')
  }

  return { ok: true, userId, extended, failed }
}

export async function rejectReceipt(
  supabase: SupabaseClient, receiptId: string, now: Date,
): Promise<{ ok: true; userId: string | null } | Refusal> {
  const decision = await decide(supabase, receiptId, 'rejected', now)
  return decision.ok ? { ok: true, userId: decision.receipt.user_id } : decision
}
