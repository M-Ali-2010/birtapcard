import { type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

export async function proxy(request: NextRequest) {
  return await updateSession(request)
}

export const config = {
  matcher: [
    // Каталог услуг (/, /uz, /en, визитки, открытки, /site/…) и файлы отдаются сразу, без проверки входа
    '/((?!$|(?:uz|en|ali|alim|plov)$|(?:otkritka|tabrik)(?:/(?:ng|dr|love|rahmat))?$|site/|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|html|txt|xml)$).*)',
    // Первая страница старого адреса по-прежнему ведёт в кабинет
    { source: '/', missing: [{ type: 'host', value: '(?:www\\.)?birtapcard\\.uz' }] },
  ],
}