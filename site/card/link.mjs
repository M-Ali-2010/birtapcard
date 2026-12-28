/**
 * Открытка целиком лежит в своей ссылке, после знака #. Браузер не отправляет эту часть на сервер,
 * поэтому имена и пожелание видят только те, у кого есть ссылка.
 * Вид: версия (1 или 2) + данные + две буквы проверки. Русские буквы занимают один байт,
 * чтобы ссылка помещалась и на NFC-карту.
 */
export const LIMITS = { to: 32, from: 32, wish: 200 }
const SEP = '\u001f'

const table = new TextDecoder('windows-1251').decode(Uint8Array.from({ length: 256 }, (_, i) => i))
const codes = new Map([...table].map((c, i) => [c, i]))

/** Чистый текст не длиннее предела; эмодзи не режется пополам. Апострофы становятся узбекскими: oʻ, gʻ и ’. */
export function clean(text, limit, lines = false) {
  let out = ''
  const t = String(text ?? '').replace(/\r\n?/g, '\n').replace(lines ? /[^\P{Cc}\n]/gu : /\p{Cc}+/gu, lines ? '' : ' ').replace(/([oOgG])['`ʻʼ´’]/g, '$1‘').replace(/['`´ʼ]/g, '’').trim()
  for (const c of t) { if (out.length + c.length > limit) break; out += c }
  return out.trim()
}

function check(bytes) {
  let a = 7, b = 3
  for (const x of bytes) { a = (a * 31 + x) % 676; b = (b + a) % 676 }
  return String.fromCharCode(97 + (b % 26), 97 + Math.floor(b / 26))
}

export function pack({ to = '', from = '', wish = '' } = {}) {
  const text = [clean(to, LIMITS.to), clean(from, LIMITS.from), clean(wish, LIMITS.wish, true)].join(SEP)
  const short = [...text].every((c) => codes.has(c))
  const bytes = short ? Uint8Array.from([...text], (c) => codes.get(c)) : new TextEncoder().encode(text)
  let bin = ''
  for (const x of bytes) bin += String.fromCharCode(x)
  return (short ? '1' : '2') + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + check(bytes)
}

/** Возвращает открытку или null, если ссылка повреждена или обрезана. */
export function unpack(hash) {
  const m = /^#?([12])([A-Za-z0-9_-]+)([a-z]{2})$/.exec(String(hash ?? ''))
  if (!m) return null
  try {
    const bytes = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))
    if (check(bytes) !== m[3]) return null
    const parts = (m[1] === '1' ? [...bytes].map((x) => table[x]).join('') : new TextDecoder('utf-8', { fatal: true }).decode(bytes)).split(SEP)
    if (parts.length !== 3) return null
    return { to: clean(parts[0], LIMITS.to), from: clean(parts[1], LIMITS.from), wish: clean(parts[2], LIMITS.wish, true) }
  } catch {
    return null
  }
}
