import type { MenuLanguage } from '@/lib/restaurant/menu-language'

/** Words only this menu needs. Everything shared with other venues comes from MENU_COPY. */
export const QURUTOB_COPY: Record<MenuLanguage, {
  tagline: string
  welcome: string
  portions: string
  details: string
  search: string
  closeSearch: string
  toTop: string
  bowls: string
  everythingExcluded: string
  sent: string
  enjoy: string
}> = {
  uz: {
    tagline: 'Parvina Usmanovnadan asl ta’m',
    welcome: 'Xush kelibsiz!',
    portions: 'Necha porsiya?',
    details: 'Taom haqida',
    search: 'Qidiruv va allergenlar',
    closeSearch: 'Qidiruvni yopish',
    toTop: 'Qurutobga qaytish',
    bowls: 'Qurutob turlari',
    everythingExcluded: 'Har bir qurutobda siz istisno qilgan masalliq bor.',
    sent: 'Buyurtma yuborildi',
    enjoy: 'Yoqimli ishtaha!',
  },
  ru: {
    tagline: 'Оригинальный вкус от Парвины Усмановны',
    welcome: 'Добро пожаловать!',
    portions: 'Сколько порций?',
    details: 'О блюде',
    search: 'Поиск и аллергены',
    closeSearch: 'Закрыть поиск',
    toTop: 'Вернуться к курутобу',
    bowls: 'Виды курутоба',
    everythingExcluded: 'В каждом курутобе есть то, что вы исключили.',
    sent: 'Заказ отправлен',
    enjoy: 'Приятного аппетита!',
  },
  en: {
    tagline: 'Original taste by Parvina Usmanovna',
    welcome: 'Welcome!',
    portions: 'How many portions?',
    details: 'About the dish',
    search: 'Search and allergens',
    closeSearch: 'Close search',
    toTop: 'Back to qurutob',
    bowls: 'Kinds of qurutob',
    everythingExcluded: 'Every qurutob contains something you excluded.',
    sent: 'Order sent',
    enjoy: 'Enjoy your meal!',
  },
}
