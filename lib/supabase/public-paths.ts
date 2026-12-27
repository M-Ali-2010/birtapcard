/** Адреса, которые открываются без входа. Всё, чего здесь нет, требует сессии (lib/supabase/middleware.ts). */

/** Открыты сами и со всем, что под ними: /info и /info/…, но не /information */
const PUBLIC_SECTIONS = [
  '/r', // экран после скана карточки
  '/scan-error',
  '/info', // презентация для клиентов
  '/pdp',
  '/restaurant', // меню и заказ гостя; кабинет ресторана — /restaurant-admin
  '/diamond-infinity', // прайс клиники для пациентов
  '/shoes-master', // короткие ссылки на экран карточки Shoes Master
  '/shoes-master-n1',
  '/tma', // Telegram Mini App: у открывшего есть Telegram, но нет сессии кабинета
]

/**
 * Серверные API без сессии пользователя: их вызывают Telegram, cron, Mini App и страницы гостя.
 * Каждый защищён своим секретом, подписью или проверкой внутри; редирект на /login их просто ломает.
 */
const PUBLIC_API = [
  '/api/telegram/webhook',
  '/api/cron',
  '/api/track',
  '/api/restaurant/public',
  '/api/tma',
]

/** Манифест браузер запрашивает без cookies, поэтому за входом он не работает ни у кого */
const PUBLIC_FILES = ['/manifest.webmanifest']

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_FILES.includes(pathname) ||
    [...PUBLIC_SECTIONS, ...PUBLIC_API].some(path => pathname === path || pathname.startsWith(path + '/'))
}
