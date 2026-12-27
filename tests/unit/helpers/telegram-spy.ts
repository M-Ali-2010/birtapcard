import { vi } from 'vitest'

type Button = { text: string; url?: string; callback_data?: string; web_app?: { url: string } }
export type TelegramCall = {
  method: string
  body: {
    chat_id?: number | string
    text?: string
    photo?: string
    document?: string
    callback_query_id?: string
    reply_markup?: { inline_keyboard?: Button[][]; keyboard?: Button[][] }
  }
}

/**
 * Replaces `fetch` with a stand-in for the Bot API and records every call. It applies the one server
 * rule our code has broken before: a button with an unsupported link rejects the whole message.
 */
export function spyOnTelegram() {
  const calls: TelegramCall[] = []
  vi.stubGlobal('fetch', async (url: string, init?: { body?: string }) => {
    const body = init?.body ? JSON.parse(init.body) : {}
    calls.push({ method: url.split('/').at(-1) ?? '', body })
    const links = (body.reply_markup?.inline_keyboard ?? []).flat().map((button: Button) => button.url).filter(Boolean)
    if (links.some((link: string) => !/^(https?|tg):\/\//.test(link))) {
      return Response.json({ ok: false, description: 'Bad Request: inline keyboard button URL is invalid' })
    }
    const file = url.endsWith('/getFile') ? { file_path: 'photos/receipt.jpg' } : { message_id: calls.length }
    return Response.json({ ok: true, result: file })
  })
  return {
    calls,
    sentTo: (chat: number) => calls.filter((call) => call.body.chat_id === chat),
    buttons: () => calls.flatMap((call) => (call.body.reply_markup?.inline_keyboard ?? []).flat()),
    lowerKeyboard: () => calls.flatMap((call) => (call.body.reply_markup?.keyboard ?? []).flat()),
  }
}
