/**
 * lib/telegram/bot.ts
 *
 * Core Telegram Bot API wrapper.
 * All bot interactions go through this module — single source of truth.
 * Supports: sendMessage, sendPhoto, editMessage, answerCallback,
 *           forwardMessage, sendFileById, buildInlineKeyboard.
 */

const TELEGRAM_API = 'https://api.telegram.org'

function botUrl(method: string): string {
  const token = process.env.TELEGRAM_BOT_TOKEN
  if (!token) throw new Error('TELEGRAM_BOT_TOKEN is not set')
  return `${TELEGRAM_API}/bot${token}/${method}`
}

export interface InlineButton {
  text: string
  callback_data?: string
  url?: string
  web_app?: { url: string }
}

export interface ReplyKeyboardButton {
  text: string
  /** Кнопка «поделиться номером» — Telegram пришлёт msg.contact */
  request_contact?: boolean
  web_app?: { url: string }
}

export interface ReplyMarkup {
  inline_keyboard?: InlineButton[][]
  keyboard?: ReplyKeyboardButton[][]
  resize_keyboard?: boolean
  persistent?: boolean
  remove_keyboard?: boolean
  one_time_keyboard?: boolean
}

/**
 * Экранирование текста, пришедшего от пользователя (название заведения,
 * город, username). Незакрытая * или _ в чужом тексте роняет разбор Markdown,
 * и Telegram отклоняет всё сообщение целиком — заявка просто не дойдёт.
 */
export function escapeMd(text: string): string {
  return text.replace(/([_*`\[\]])/g, '\\$1')
}

export interface SendMessageOptions {
  parse_mode?: 'Markdown' | 'HTML'
  reply_markup?: ReplyMarkup
  disable_web_page_preview?: boolean
}

/** Send a plain or formatted text message */
export async function sendMessage(
  chatId: number | string,
  text: string,
  options: SendMessageOptions = {}
): Promise<{ ok: boolean; result?: { message_id: number }; error?: string }> {
  try {
    const res = await fetch(botUrl('sendMessage'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: options.parse_mode ?? 'Markdown',
        reply_markup: options.reply_markup,
        disable_web_page_preview: options.disable_web_page_preview ?? true,
      }),
    })
    const json = await res.json()
    if (!json.ok) {
      // Последняя линия обороны: если разметка всё же не разобралась,
      // отправляем тем же текстом, но без parse_mode — сообщение важнее вёрстки.
      if (typeof json.description === 'string' && json.description.includes('parse entities')) {
        const plain = await fetch(botUrl('sendMessage'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            reply_markup: options.reply_markup,
            disable_web_page_preview: options.disable_web_page_preview ?? true,
          }),
        })
        const retry = await plain.json()
        if (retry.ok) return { ok: true, result: retry.result }
      }
      return { ok: false, error: json.description }
    }
    return { ok: true, result: json.result }
  } catch (err) {
    return { ok: false, error: String(err) }
  }
}

/** Edit an existing message text */
export async function editMessage(
  chatId: number | string,
  messageId: number,
  text: string,
  options: SendMessageOptions = {}
): Promise<boolean> {
  try {
    const res = await fetch(botUrl('editMessageText'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        message_id: messageId,
        text,
        parse_mode: options.parse_mode ?? 'Markdown',
        reply_markup: options.reply_markup,
        disable_web_page_preview: true,
      }),
    })
    const json = await res.json()
    return json.ok === true
  } catch {
    return false
  }
}

/**
 * Delete a message. В личном чате бот может удалять и входящие сообщения —
 * так из переписки убирают введённый пароль.
 */
export async function deleteMessage(chatId: number | string, messageId: number): Promise<boolean> {
  try {
    const res = await fetch(botUrl('deleteMessage'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, message_id: messageId }),
    })
    const json = await res.json()
    return json.ok === true
  } catch {
    return false
  }
}

/** Answer a callback query (dismiss the loading spinner on inline buttons) */
export async function answerCallback(
  callbackQueryId: string,
  text?: string,
  showAlert = false
): Promise<void> {
  await fetch(botUrl('answerCallbackQuery'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ callback_query_id: callbackQueryId, text, show_alert: showAlert }),
  })
}

/** Send a photo with an optional caption */
export async function sendPhoto(
  chatId: number | string,
  photoUrl: string,
  caption?: string,
  options: SendMessageOptions = {}
): Promise<{ ok: boolean; result?: { message_id: number } }> {
  try {
    const res = await fetch(botUrl('sendPhoto'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        photo: photoUrl,
        caption,
        parse_mode: 'Markdown',
        reply_markup: options.reply_markup,
      }),
    })
    const json = await res.json()
    return { ok: json.ok === true, result: json.result }
  } catch {
    return { ok: false }
  }
}

/** Send a document (file) — used for CSV/Excel/PDF report exports */
export async function sendDocument(
  chatId: number | string,
  filename: string,
  content: string | Buffer,
  caption?: string
): Promise<{ ok: boolean; result?: { message_id: number } }> {
  try {
    const form = new FormData()
    form.append('chat_id', String(chatId))
    if (caption) {
      form.append('caption', caption)
      form.append('parse_mode', 'Markdown')
    }
    // Buffer → Uint8Array: Blob не принимает Buffer<ArrayBufferLike> по типам TS
    const part = typeof content === 'string' ? content : new Uint8Array(content)
    const blob = new Blob([part], { type: 'application/octet-stream' })
    form.append('document', blob, filename)

    const res = await fetch(botUrl('sendDocument'), { method: 'POST', body: form })
    const json = await res.json()
    return { ok: json.ok === true, result: json.result }
  } catch {
    return { ok: false }
  }
}

/**
 * Прислать файл, который уже лежит у Telegram, по его file_id: сначала как фото, иначе как документ.
 * Ссылку через getFile не строим намеренно: внутри неё токен бота, и сохранить или показать
 * её значит отдать бота любому, кто её увидит.
 */
export async function sendFileById(chatId: number | string, fileId: string): Promise<{ ok: boolean; error?: string }> {
  const asPhoto = await call('sendPhoto', { chat_id: chatId, photo: fileId })
  return asPhoto.ok ? asPhoto : call('sendDocument', { chat_id: chatId, document: fileId })
}

/**
 * Set webhook URL. Если задан TELEGRAM_WEBHOOK_SECRET, Telegram будет слать его
 * в заголовке x-telegram-bot-api-secret-token — и /api/telegram/webhook отбросит
 * всё, что пришло без него.
 */
export async function setWebhook(url: string): Promise<{ ok: boolean; description?: string }> {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET
  const res = await fetch(botUrl('setWebhook'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      url,
      drop_pending_updates: true,
      allowed_updates: ['message', 'callback_query'],
      ...(secret ? { secret_token: secret } : {}),
    }),
  })
  const json = await res.json()
  return { ok: json.ok === true, description: json.description }
}

export type WebhookInfo = {
  url: string
  has_custom_certificate: boolean
  pending_update_count: number
  last_error_date?: number
  last_error_message?: string
}

/** Текущее состояние вебхука — чтобы показать в кабинете */
export async function getWebhookInfo(): Promise<WebhookInfo | null> {
  const res = await fetch(botUrl('getWebhookInfo'))
  const json = await res.json()
  return json.ok ? (json.result as WebhookInfo) : null
}

// ─── Настройка профиля бота (то, что обычно делают руками в BotFather) ──────

export interface BotCommand { command: string; description: string }

/** Область видимости набора команд */
export type CommandScope =
  | { type: 'default' }
  | { type: 'all_private_chats' }
  | { type: 'chat'; chat_id: number | string }

async function call(method: string, body: Record<string, unknown>): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch(botUrl(method), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const json = await res.json()
    return json.ok ? { ok: true } : { ok: false, error: json.description }
  } catch (e) {
    return { ok: false, error: String(e) }
  }
}

export const setMyName = (name: string) => call('setMyName', { name })
export const setMyShortDescription = (short_description: string) => call('setMyShortDescription', { short_description })
export const setMyDescription = (description: string) => call('setMyDescription', { description })
export const setMyCommands = (commands: BotCommand[], scope?: CommandScope) =>
  call('setMyCommands', { commands, ...(scope ? { scope } : {}) })
export const setChatMenuButton = () => call('setChatMenuButton', { menu_button: { type: 'commands' } })

let cachedUsername: string | null = null

/** Имя бота для ссылок t.me/<имя>?start=… — из TELEGRAM_BOT_USERNAME или через getMe (запоминается) */
export async function getBotUsername(): Promise<string | null> {
  const fromEnv = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, '').trim()
  if (fromEnv) return fromEnv
  if (cachedUsername) return cachedUsername
  try {
    const res = await fetch(botUrl('getMe'))
    const json = await res.json()
    if (json.ok && json.result?.username) cachedUsername = String(json.result.username)
  } catch {
    // без имени бота ссылку-приглашение собрать нельзя — вызывающий покажет подсказку
  }
  return cachedUsername
}

/** Build inline keyboard from 2D array shorthand */
export function keyboard(rows: InlineButton[][]): { inline_keyboard: InlineButton[][] } {
  return { inline_keyboard: rows }
}