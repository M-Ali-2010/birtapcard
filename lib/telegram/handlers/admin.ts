/**
 * lib/telegram/handlers/admin.ts
 *
 * Кнопки super_admin под заявкой на оплату: подтвердить, отклонить, посмотреть чек.
 * Что именно меняется в базе, описано в lib/telegram/receipts.ts.
 */

import { sendMessage, sendFileById, answerCallback, escapeMd } from '@/lib/telegram/bot'
import { db, findProfile } from '@/lib/telegram/db'
import { approveReceipt, rejectReceipt } from '@/lib/telegram/receipts'

const REFUSAL_TEXT = {
  'not-found': '❌ Заявка не найдена',
  'already-decided': '⚠️ Эта заявка уже обработана',
  error: '❌ Не получилось сохранить, попробуйте ещё раз',
}

function longDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: '2-digit', month: 'long', year: 'numeric', timeZone: 'Asia/Tashkent',
  })
}

async function isAdmin(callbackId: string, telegramId: number): Promise<boolean> {
  const profile = await findProfile(telegramId)
  if (profile?.role === 'super_admin') return true
  await answerCallback(callbackId, '⛔ Нет доступа', true)
  return false
}

async function clientChat(userId: string | null): Promise<number | null> {
  if (!userId) return null
  const { data } = await db().from('telegram_accounts').select('telegram_id').eq('user_id', userId).maybeSingle()
  return data?.telegram_id ? Number(data.telegram_id) : null
}

export async function handleAdminApprove(callbackId: string, adminTelegramId: number, receiptId: string) {
  if (!(await isAdmin(callbackId, adminTelegramId))) return

  const result = await approveReceipt(db(), receiptId, new Date())
  if (!result.ok) {
    await answerCallback(callbackId, REFUSAL_TEXT[result.reason], true)
    return
  }

  await answerCallback(callbackId, result.failed.length ? '⚠️ Подтверждено, но продлено не всё' : '✅ Оплата подтверждена')

  const cards = result.extended.map(card => `🏪 ${escapeMd(card.name)}: до *${longDate(card.until)}*`)
  await sendMessage(adminTelegramId, [
    '✅ *Оплата подтверждена*',
    '',
    ...(cards.length ? cards : ['Карточек со сроком у заведения нет, продлена только запись о подписке.']),
    ...(result.failed.length
      ? ['', `⚠️ Не удалось продлить: ${escapeMd(result.failed.join(', '))}. Продлите вручную в «💳 Подписки».`]
      : []),
  ].join('\n'))

  const chat = await clientChat(result.userId)
  if (chat) {
    await sendMessage(chat, ['✅ *Оплата подтверждена!*', '', ...cards, ...(cards.length ? [''] : []), 'Спасибо за оплату!'].join('\n'))
  }
}

export async function handleAdminReject(callbackId: string, adminTelegramId: number, receiptId: string) {
  if (!(await isAdmin(callbackId, adminTelegramId))) return

  const result = await rejectReceipt(db(), receiptId, new Date())
  if (!result.ok) {
    await answerCallback(callbackId, REFUSAL_TEXT[result.reason], true)
    return
  }

  await answerCallback(callbackId, '❌ Заявка отклонена')

  const chat = await clientChat(result.userId)
  if (chat) {
    await sendMessage(chat,
      `❌ *Оплата не подтверждена*\n\n` +
      `К сожалению, мы не смогли подтвердить вашу оплату.\n\n` +
      `Пожалуйста, попробуйте снова или свяжитесь с поддержкой.`,
      {
        reply_markup: { inline_keyboard: [[{ text: '💳 Попробовать снова', callback_data: 'pay_start' }]] },
      }
    )
  }
}

/** «🖼 Открыть чек»: файл приходит в чат по file_id, ссылки на него нигде нет */
export async function handleReceiptView(callbackId: string, chatId: number, adminTelegramId: number, receiptId: string) {
  if (!(await isAdmin(callbackId, adminTelegramId))) return

  const { data } = await db().from('payment_receipts').select('receipt_file_id').eq('id', receiptId).maybeSingle()
  if (!data?.receipt_file_id) {
    await answerCallback(callbackId, '⚠️ Файла чека нет', true)
    return
  }
  const sent = await sendFileById(chatId, data.receipt_file_id)
  await answerCallback(callbackId, sent.ok ? undefined : '❌ Telegram не отдал файл', !sent.ok)
}
