/**
 * Адрес для всех новых ссылок: QR-коды, NFC-метки, кнопки бота, подписи на экранах гостя.
 * Уже напечатанные коды ведут на birtapcard.vercel.app, и он продолжает работать.
 */
export const HOME_URL = 'https://birtapcard.uz'

/** NEXT_PUBLIC_SITE_URL побеждает, если там не старый адрес Vercel: печатать его на новых кодах уже незачем. */
export function siteUrl(configured: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  const address = (configured ?? '').trim().replace(/\/+$/, '')
  return !address || /^https?:\/\/birtapcard\.vercel\.app$/i.test(address) ? HOME_URL : address
}

/** Коды, которые делают прямо в кабинете: на своём компьютере остаётся локальный адрес, в остальных случаях наш домен. */
export function linkOrigin(origin: string, configured: string | undefined = process.env.NEXT_PUBLIC_SITE_URL): string {
  return /^https?:\/\/(localhost|[\d.]+|\[[\da-f:]+\]|[^/]+\.local)(:\d+)?$/i.test(origin) ? origin : siteUrl(configured)
}
