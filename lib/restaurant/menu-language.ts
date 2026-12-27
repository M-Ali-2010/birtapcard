import type { PublicCategory, PublicProduct, RestaurantOrderStatus } from './types'
import { MANT_UYGUR_TRANSLATIONS } from './venues/mant-uygur'
import { QURUTOB_TRANSLATIONS } from './venues/qurutob'

export const MENU_COPY = {
  uz: {
    choose: 'Tanlash', portionSize: 'Porsiya', allergensUnknown: 'Allergenlar ko‘rsatilmagan, ofitsiantdan so‘rang',
    language: 'Tilni tanlang', menu: 'Menyu', table: 'Stol', offline: 'Internetga ulanmagan. Menyuni ko‘rishda davom etishingiz mumkin.',
    callWaiter: 'Ofitsiantni chaqirish',
    call: {
      waiting: 'Ofitsiantni chaqirdik', waitingHint: 'Javobini kutyapmiz', coming: 'Ofitsiant kelyapti', comingHint: 'U chaqiruvingizni ko‘rdi',
      late: 'Hali hech kim javob bermadi', lateHint: 'Iltimos, ofitsiantni o‘zingiz chaqiring', failed: 'Chaqiruv yuborilmadi', failedHint: 'Internetni tekshirib, qayta urinib ko‘ring',
      bring: 'Nima olib kelsin?', bill: 'Hisob', water: 'Suv', cutlery: 'Qoshiq-vilka', cancel: 'Bekor qilish', again: 'Qayta urinish',
    },
    orderStatus: 'Buyurtma holati', myOrders: 'Buyurtmalarim', search: 'Taom yoki masalliqni qidiring', clearSearch: 'Qidiruvni tozalash',
    allergens: 'Allergenlar:', categories: 'Taom toifalari', popular: 'Mashhur', fresh: 'Yangi', add: 'Buyurtmaga', remove: 'Olib tashlash',
    noResults: 'Hech narsa topilmadi', emptyMenu: 'Menyu tez orada yangilanadi', trySearch: 'Qidiruv so‘zini o‘zgartiring yoki allergen filtrlarini olib tashlang.',
    noDishes: 'Hozircha menyuda taom yo‘q.', resetFilters: 'Filtrlarni tozalash', allergenNotice: 'Mahsulotlarga allergiyangiz yoki ta’sirchanligingiz bo‘lsa, iltimos, ofitsiantga ayting.',
    quickOrder: 'Stoldan qulay buyurtma', removed: 'Olib tashlandi', undo: 'Qaytarish', openOrder: 'Buyurtmani ko‘rish',
    clearConfirm: 'Buyurtmadagi barcha taomlarni olib tashlaysizmi?', cartTitle: 'Buyurtmangiz', item: 'taom', items: 'taom',
    clear: 'Tozalash', clearCart: 'Buyurtmani tozalash', closeCart: 'Buyurtmani yopish', cartEmpty: 'Buyurtmada hozircha taom yo‘q.', backToMenu: 'Menyuga qaytish',
    each: 'dona', orderNote: 'Buyurtma uchun izoh', orderNotePlaceholder: 'Masalan, barcha taomlarni bir vaqtda olib keling',
    retry: 'Qayta urinish', orderSentTo: 'Buyurtma quyidagi stol uchun:', total: 'Jami', sending: 'Oshxonaga yuborilmoqda…',
    sendOrder: 'Buyurtmani yuborish', paymentNote: 'To‘lov taomlar tortilgach ofitsiantga yoki kassada amalga oshiriladi',
    close: 'Yopish', portion: 'Porsiya', preparation: 'Tayyorlanishi', ingredients: 'Masalliqlar', containsAllergens: 'Allergenlar',
    dishNote: 'Taomga istak', dishNotePlaceholder: 'Masalan, ko‘katlarsiz yoki sousni alohida bering', addAtPrice: 'Buyurtmaga qo‘shish',
    myOrdersTitle: 'Shu stoldagi buyurtmalarim', order: 'Buyurtma', openOrderDetails: 'Buyurtma tafsilotlarini ochish',
    emptyError: 'Buyurtmani yuborib bo‘lmadi. Qayta urinib ko‘ring.', connectionError: 'Aloqa sust yoki server javob bermayapti. Internetni tekshirib, qayta urinib ko‘ring.',
    loadingOrder: 'Buyurtma yuklanmoqda…', orderNotFound: 'Buyurtma topilmadi', checkLink: 'Havolani tekshiring', retryOrder: 'Qayta urinish',
    restaurant: 'Restoran', served: 'Tortildi', cancelledOrder: 'Buyurtma bekor qilindi', cancelOrder: 'Buyurtmani bekor qilish',
    confirmCancel: 'Buyurtmani bekor qilasizmi?', yes: 'Ha', no: 'Yo‘q', rateOrder: 'Buyurtmani baholang',
    reviewPlaceholder: 'Izoh (ixtiyoriy)', sendingReview: 'Yuborilmoqda…', submitReview: 'Yuborish', thanksReview: 'Fikringiz uchun rahmat!',
    orderAgain: 'Yana buyurtma berish', paymentHint: 'Ofitsiantga yoki kassada to‘lang',
    statuses: { new: 'Yangi', accepted: 'Qabul qilindi', preparing: 'Tayyorlanmoqda', ready: 'Tayyor', delivered: 'Yetkazildi', completed: 'Yakunlandi', cancelled: 'Bekor qilindi' },
    allergensById: { milk: 'Sutsiz', gluten: 'Glutensiz', nuts: 'Yong‘oqsiz', eggs: 'Tuxumsiz', fish: 'Baliqsiz', spicy: 'Achchiqsiz' },
    allergenNames: { milk: 'sut', gluten: 'gluten', nuts: 'yong‘oq', eggs: 'tuxum', fish: 'baliq', spicy: 'achchiq' },
  },
  ru: {
    choose: 'Выбрать', portionSize: 'Порция', allergensUnknown: 'Аллергены не указаны, уточните у официанта',
    language: 'Выберите язык', menu: 'Меню', table: 'Стол', offline: 'Нет подключения к интернету. Меню доступно для просмотра.',
    callWaiter: 'Позвать официанта',
    call: {
      waiting: 'Позвали официанта', waitingHint: 'Ждём его ответа', coming: 'Официант идёт к вам', comingHint: 'Он увидел ваш вызов',
      late: 'Пока никто не ответил', lateHint: 'Пожалуйста, позовите официанта голосом', failed: 'Вызов не отправился', failedHint: 'Проверьте интернет и попробуйте ещё раз',
      bring: 'Что принести?', bill: 'Счёт', water: 'Вода', cutlery: 'Приборы', cancel: 'Отменить', again: 'Повторить',
    },
    orderStatus: 'Статус заказа', myOrders: 'Мои заказы', search: 'Найти блюдо или ингредиент', clearSearch: 'Очистить поиск',
    allergens: 'Исключить:', categories: 'Категории меню', popular: 'Хит', fresh: 'Новинка', add: 'В заказ', remove: 'Убрать',
    noResults: 'Ничего не найдено', emptyMenu: 'Меню скоро появится', trySearch: 'Попробуйте изменить запрос или сбросить фильтры аллергенов.',
    noDishes: 'Пока в меню нет доступных блюд.', resetFilters: 'Сбросить все фильтры', allergenNotice: 'Если у вас есть аллергия или непереносимость продуктов, обязательно сообщите официанту.',
    quickOrder: 'Быстрый заказ со стола', removed: 'Удалено', undo: 'Отменить', openOrder: 'Открыть заказ',
    clearConfirm: 'Очистить все блюда из заказа?', cartTitle: 'Ваш заказ', item: 'позиция', items: 'позиций',
    clear: 'Очистить', clearCart: 'Очистить корзину', closeCart: 'Закрыть корзину', cartEmpty: 'В заказе пока нет блюд.', backToMenu: 'Вернуться к меню',
    each: 'за шт.', orderNote: 'Общий комментарий к заказу', orderNotePlaceholder: 'Например, подать все блюда одновременно',
    retry: 'Повторить попытку', orderSentTo: 'Заказ будет отправлен для:', total: 'Итого к оплате', sending: 'Отправляем на кухню…',
    sendOrder: 'Отправить на кухню', paymentNote: 'Оплата — официанту или на кассе после подачи',
    close: 'Закрыть', portion: 'Порция', preparation: 'Время', ingredients: 'Ингредиенты', containsAllergens: 'Содержит аллергены',
    dishNote: 'Пожелание к блюду', dishNotePlaceholder: 'Например, без зелени или соус отдельно', addAtPrice: 'Добавить в заказ',
    myOrdersTitle: 'Мои заказы за этим столом', order: 'Заказ', openOrderDetails: 'Открыть детали заказа',
    emptyError: 'Не удалось оформить заказ. Попробуйте ещё раз.', connectionError: 'Связь слабая или сервер не отвечает. Проверьте интернет и попробуйте ещё раз.',
    loadingOrder: 'Загружаем заказ…', orderNotFound: 'Заказ не найден', checkLink: 'Проверьте ссылку', retryOrder: 'Повторить',
    restaurant: 'Ресторан', served: 'Подан', cancelledOrder: 'Заказ отменён', cancelOrder: 'Отменить заказ',
    confirmCancel: 'Отменить заказ?', yes: 'Да', no: 'Нет', rateOrder: 'Оцените заказ',
    reviewPlaceholder: 'Комментарий (необязательно)', sendingReview: 'Отправка…', submitReview: 'Отправить', thanksReview: 'Спасибо за отзыв!',
    orderAgain: 'Заказать ещё', paymentHint: 'Оплата официанту или на кассе',
    statuses: { new: 'Новый заказ', accepted: 'Принят', preparing: 'Готовится', ready: 'Готов', delivered: 'Доставлен', completed: 'Завершён', cancelled: 'Отменён' },
    allergensById: { milk: 'Без молока', gluten: 'Без глютена', nuts: 'Без орехов', eggs: 'Без яиц', fish: 'Без рыбы', spicy: 'Без острого' },
    allergenNames: { milk: 'молоко', gluten: 'глютен', nuts: 'орехи', eggs: 'яйца', fish: 'рыбу', spicy: 'острое' },
  },
  en: {
    choose: 'Choose', portionSize: 'Portion', allergensUnknown: 'Allergens not listed, please ask your server',
    language: 'Choose language', menu: 'Menu', table: 'Table', offline: 'You are offline. You can still browse the menu.',
    callWaiter: 'Call the waiter',
    call: {
      waiting: 'We called the waiter', waitingHint: 'Waiting for an answer', coming: 'Your waiter is coming', comingHint: 'They have seen your call',
      late: 'Nobody has answered yet', lateHint: 'Please call the waiter in person', failed: 'The call was not sent', failedHint: 'Check your internet and try again',
      bring: 'What do you need?', bill: 'Bill', water: 'Water', cutlery: 'Cutlery', cancel: 'Cancel', again: 'Try again',
    },
    orderStatus: 'Order status', myOrders: 'My orders', search: 'Search dishes or ingredients', clearSearch: 'Clear search',
    allergens: 'Exclude:', categories: 'Menu categories', popular: 'Popular', fresh: 'New', add: 'Add to order', remove: 'Remove',
    noResults: 'No results found', emptyMenu: 'The menu will be available soon', trySearch: 'Try another search or clear the allergen filters.',
    noDishes: 'There are no available dishes yet.', resetFilters: 'Clear all filters', allergenNotice: 'Please tell your server about any food allergies or intolerances.',
    quickOrder: 'Quick table ordering', removed: 'Removed', undo: 'Undo', openOrder: 'View order',
    clearConfirm: 'Remove all dishes from your order?', cartTitle: 'Your order', item: 'item', items: 'items',
    clear: 'Clear', clearCart: 'Clear order', closeCart: 'Close order', cartEmpty: 'Your order is empty.', backToMenu: 'Back to menu',
    each: 'each', orderNote: 'Order note', orderNotePlaceholder: 'For example, bring all dishes at the same time',
    retry: 'Try again', orderSentTo: 'This order is for:', total: 'Total', sending: 'Sending to the kitchen…',
    sendOrder: 'Send order', paymentNote: 'Pay your server or cashier after your meal is served',
    close: 'Close', portion: 'Portion', preparation: 'Ready in', ingredients: 'Ingredients', containsAllergens: 'Contains allergens',
    dishNote: 'Special request', dishNotePlaceholder: 'For example, no herbs or sauce on the side', addAtPrice: 'Add to order',
    myOrdersTitle: 'Orders from this table', order: 'Order', openOrderDetails: 'View order details',
    emptyError: 'Your order could not be sent. Please try again.', connectionError: 'The connection is weak or the server is unavailable. Check your internet and try again.',
    loadingOrder: 'Loading order…', orderNotFound: 'Order not found', checkLink: 'Check the link', retryOrder: 'Try again',
    restaurant: 'Restaurant', served: 'Served', cancelledOrder: 'Order cancelled', cancelOrder: 'Cancel order',
    confirmCancel: 'Cancel this order?', yes: 'Yes', no: 'No', rateOrder: 'Rate your order',
    reviewPlaceholder: 'Comment (optional)', sendingReview: 'Sending…', submitReview: 'Send review', thanksReview: 'Thank you for your feedback!',
    orderAgain: 'Order again', paymentHint: 'Pay your server or cashier',
    statuses: { new: 'New order', accepted: 'Accepted', preparing: 'Preparing', ready: 'Ready', delivered: 'Delivered', completed: 'Completed', cancelled: 'Cancelled' },
    allergensById: { milk: 'Dairy-free', gluten: 'Gluten-free', nuts: 'Nut-free', eggs: 'Egg-free', fish: 'Fish-free', spicy: 'Not spicy' },
    allergenNames: { milk: 'dairy', gluten: 'gluten', nuts: 'nuts', eggs: 'eggs', fish: 'fish', spicy: 'spicy food' },
  },
} as const

export type MenuLanguage = keyof typeof MENU_COPY

export const PLOV_CITY_CATEGORIES: Record<string, Partial<Record<MenuLanguage, string>>> = {
  sety: { uz: 'To‘plamlar', en: 'Sets' },
  'premium-plov': { uz: 'Premium oshlar', en: 'Premium plov' },
  'svadebnyj-plov': { uz: 'Oshlar', en: 'Plov' },
  'shashlyk-somsa': { uz: 'Kabob va somsa', en: 'Kebab & samsa' },
  salatlar: { uz: 'Salatlar', en: 'Salads' },
  'dop-produkt': { uz: 'Qo‘shimchalar', en: 'Extras' },
  ichimliklar: { uz: 'Ichimliklar', en: 'Drinks' },
}

const PLOV_CITY_PRODUCTS: Record<string, { uz: string; en: string }> = {
  'plov-city-item-01': { uz: '1 kishilik set', en: 'Set for 1' },
  'plov-city-item-02': { uz: '2 kishilik set', en: 'Set for 2' },
  'plov-city-item-03': { uz: '3 kishilik set', en: 'Set for 3' },
  'plov-city-item-04': { uz: 'Premium osh', en: 'Premium plov' },
  'plov-city-item-05': { uz: 'To‘y oshi · porsiya', en: 'Wedding plov · portion' },
  'plov-city-item-06': { uz: 'To‘y oshi · to‘plam', en: 'Wedding plov set' },
  'plov-city-item-07': { uz: 'Choyxona oshi', en: 'Tea-house plov' },
  'plov-city-item-08': { uz: 'Choyxona oshi · to‘plam', en: 'Tea-house plov set' },
  'plov-city-item-09': { uz: 'Samarqand oshi', en: 'Samarkand plov' },
  'plov-city-item-10': { uz: 'Samarqand oshi · to‘plam', en: 'Samarkand plov set' },
  'plov-city-item-11': { uz: 'Mastava', en: 'Mastava soup' },
  'plov-city-item-12': { uz: 'Achchiq sho‘rva', en: 'Spicy shurpa' },
  'plov-city-item-13': { uz: 'Xash sho‘rva', en: 'Khash soup' },
  'plov-city-item-14': { uz: 'Ilik sho‘rva', en: 'Bone marrow soup' },
  'plov-city-item-15': { uz: 'Mol go‘shti kabobi', en: 'Beef shashlik' },
  'plov-city-item-16': { uz: 'Qo‘y go‘shti kabobi', en: 'Lamb shashlik' },
  'plov-city-item-17': { uz: 'Qiyma kabob', en: 'Minced meat kebab' },
  'plov-city-item-18': { uz: 'Jigar kabob', en: 'Liver shashlik' },
  'plov-city-item-19': { uz: 'Tovuq qanotlari', en: 'Chicken wings' },
  'plov-city-item-20': { uz: 'Kabob uchun idish', en: 'Takeaway container' },
  'plov-city-item-21': { uz: 'Go‘shtli somsa', en: 'Meat samsa' },
  'plov-city-item-22': { uz: 'Tovuqli somsa', en: 'Chicken samsa' },
  'plov-city-item-23': { uz: 'Qovoqli somsa', en: 'Pumpkin samsa' },
  'plov-city-item-24': { uz: 'Kartoshkali somsa', en: 'Potato samsa' },
  'plov-city-item-25': { uz: 'Non', en: 'Bread' },
  'plov-city-item-26': { uz: 'Tuzlamalar assortisi', en: 'Pickled vegetables' },
  'plov-city-item-27': { uz: 'Marinadlar assortisi', en: 'Marinated vegetables' },
  'plov-city-item-28': { uz: 'Pomidorlar assortisi', en: 'Tomato assortment' },
  'plov-city-item-29': { uz: 'Bahor salati', en: 'Spring salad' },
  'plov-city-item-30': { uz: 'Achchiq-chuchuk', en: 'Achichuk salad' },
  'plov-city-item-31': { uz: 'Yangi sabzavotlar assortisi', en: 'Fresh vegetable platter' },
  'plov-city-item-32': { uz: 'Sabzavotli salat', en: 'Vegetable salad' },
  'plov-city-item-33': { uz: 'Chiroqchi salati', en: 'Chiroqchi salad' },
  'plov-city-item-34': { uz: 'Kimchi', en: 'Kimchi' },
  'plov-city-item-35': { uz: 'Turp', en: 'Radish' },
  'plov-city-item-36': { uz: 'Pomidor sharbati', en: 'Tomato juice' },
  'plov-city-item-37': { uz: 'Qatiq', en: 'Qatiq · cultured yogurt' },
  'plov-city-item-38': { uz: 'Suzma', en: 'Suzma · strained yogurt' },
  'plov-city-item-39': { uz: 'Pomidor sharbati · 1 l', en: 'Tomato juice · 1 L' },
  'plov-city-item-40': { uz: 'Anzur piyozi', en: 'Anzur onion' },
  'plov-city-item-41': { uz: 'G‘urob', en: 'Gurob' },
  'plov-city-item-42': { uz: 'Qalampir', en: 'Chili pepper' },
  'plov-city-item-43': { uz: 'Coca-Cola · 1 l', en: 'Coca-Cola · 1 L' },
  'plov-city-item-44': { uz: 'Coca-Cola · 0,5 l', en: 'Coca-Cola · 0.5 L' },
  'plov-city-item-45': { uz: 'Coca-Cola · 1,5 l', en: 'Coca-Cola · 1.5 L' },
  'plov-city-item-46': { uz: 'Coca-Cola · 0,25 l, banka', en: 'Coca-Cola · 0.25 L can' },
  'plov-city-item-47': { uz: 'Fanta · 1,5 l', en: 'Fanta · 1.5 L' },
  'plov-city-item-48': { uz: 'Fanta · 1 l', en: 'Fanta · 1 L' },
  'plov-city-item-49': { uz: 'Fanta · 0,5 l', en: 'Fanta · 0.5 L' },
  'plov-city-item-50': { uz: 'Fanta · 0,25 l, banka', en: 'Fanta · 0.25 L can' },
  'plov-city-item-51': { uz: 'Sochnaya Dolina', en: 'Sochnaya Dolina juice' },
  'plov-city-item-52': { uz: 'Viko', en: 'Viko juice' },
  'plov-city-item-53': { uz: 'Moxito · 1 l', en: 'Mojito · 1 L' },
  'plov-city-item-54': { uz: 'Moxito · 0,5 l', en: 'Mojito · 0.5 L' },
  'plov-city-item-55': { uz: 'Apelsinli moxito · 1 l', en: 'Orange mojito · 1 L' },
  'plov-city-item-56': { uz: 'Apelsinli moxito · 0,5 l', en: 'Orange mojito · 0.5 L' },
  'plov-city-item-57': { uz: 'Muzli choy · 1 l', en: 'Iced tea · 1 L' },
  'plov-city-item-58': { uz: 'Muzli choy · 0,5 l', en: 'Iced tea · 0.5 L' },
  'plov-city-item-59': { uz: 'Kompot · 1 l', en: 'Fruit compote · 1 L' },
  'plov-city-item-60': { uz: 'Kompot · 0,5 l', en: 'Fruit compote · 0.5 L' },
  'plov-city-item-61': { uz: 'Chortoq · 0,5 l', en: 'Chortoq · 0.5 L' },
  'plov-city-item-62': { uz: 'Chortoq · 0,33 l', en: 'Chortoq · 0.33 L' },
}

// Every venue's uz/en copy in one lookup. Slugs are venue-prefixed, so they cannot collide.
const CATEGORY_NAMES: Record<string, Partial<Record<MenuLanguage, string>>> = {
  ...PLOV_CITY_CATEGORIES,
  ...MANT_UYGUR_TRANSLATIONS.categories,
  ...QURUTOB_TRANSLATIONS.categories,
}

const PRODUCT_COPY: Record<string, { uz?: string; en?: string; descriptionUz?: string; descriptionEn?: string }> = {
  ...PLOV_CITY_PRODUCTS,
  ...MANT_UYGUR_TRANSLATIONS.products,
  ...QURUTOB_TRANSLATIONS.products,
}

export function getMenuCategoryName(category: PublicCategory, language: MenuLanguage): string {
  if (language === 'ru') return category.name
  return CATEGORY_NAMES[category.slug]?.[language] || category.name
}

export function getMenuProductName(product: PublicProduct, language: MenuLanguage): string {
  return getMenuProductNameBySlug(product.slug, product.name, language)
}

export function getMenuProductNameBySlug(slug: string | null | undefined, fallback: string, language: MenuLanguage): string {
  if (!slug || language === 'ru') return fallback
  return PRODUCT_COPY[slug]?.[language] || fallback
}

/** Dish description in the guest's language, falling back to the Russian database copy. */
export function getMenuProductDescription(product: Pick<PublicProduct, 'slug' | 'description'>, language: MenuLanguage): string | null {
  if (language === 'ru') return product.description
  const copy = PRODUCT_COPY[product.slug]
  return (language === 'uz' ? copy?.descriptionUz : copy?.descriptionEn) || product.description
}

const PORTION_UNITS: Record<string, { uz: string; en: string }> = {
  г: { uz: 'g', en: 'g' },
  кг: { uz: 'kg', en: 'kg' },
  мл: { uz: 'ml', en: 'ml' },
  л: { uz: 'l', en: 'L' },
  шт: { uz: 'dona', en: 'pcs' },
}

/** "80 г" → "80 g", "0,5 л" → "0.5 L" in English. Unknown text is returned unchanged. */
export function localizeMenuPortion(portion: string | null | undefined, language: MenuLanguage): string | null {
  if (!portion) return null
  if (language === 'ru') return portion
  const localized = portion.replace(/(\d)\s*(кг|мл|шт|г|л)\.?(?=$|[\s,;)])/gu, (_match, digit: string, unit: string) => {
    return `${digit} ${PORTION_UNITS[unit][language]}`
  })
  return language === 'en' ? localized.replace(/(\d),(\d)/g, '$1.$2') : localized
}

/** A dish option such as a portion: "4–5 порций" → "4–5 portions", "500 г" → "500 g". */
export function localizeMenuOption(name: string, language: MenuLanguage): string {
  if (language === 'ru') return name
  if (name.trim() === MENU_COPY.ru.portionSize) return MENU_COPY[language].portionSize
  const servings = /^([\d–-]+)\s*порц(?:ия|ии|ий)$/u.exec(name.trim())?.[1]
  if (servings) return language === 'uz' ? `${servings} porsiya` : `${servings} ${servings === '1' ? 'portion' : 'portions'}`
  return localizeMenuPortion(name, language) ?? name
}

export function getMenuStatus(status: RestaurantOrderStatus, language: MenuLanguage): string {
  return MENU_COPY[language].statuses[status]
}

export function formatMenuPrice(amount: number, language: MenuLanguage): string {
  const locale = language === 'en' ? 'en-US' : 'ru-RU'
  const currency = language === 'uz' ? 'so‘m' : language === 'ru' ? 'сум' : 'UZS'
  return `${new Intl.NumberFormat(locale).format(amount)} ${currency}`
}

/** "от 70 000 сум", for a dish sold in several portions. */
export function formatMenuPriceFrom(amount: number, language: MenuLanguage): string {
  const price = formatMenuPrice(amount, language)
  return language === 'uz' ? `${price}dan` : `${language === 'ru' ? 'от' : 'from'} ${price}`
}

export function formatMenuItemCount(count: number, language: MenuLanguage): string {
  if (language === 'uz') return `${count} ta taom`
  if (language === 'en') return `${count} ${count === 1 ? 'item' : 'items'}`
  const lastTwo = count % 100
  const last = count % 10
  const word = lastTwo >= 11 && lastTwo <= 14 ? 'позиций' : last === 1 ? 'позиция' : last >= 2 && last <= 4 ? 'позиции' : 'позиций'
  return `${count} ${word}`
}

export function getMenuAllergenLabel(id: keyof typeof MENU_COPY.uz.allergenNames, language: MenuLanguage): string {
  return MENU_COPY[language].allergenNames[id]
}

export function normalizeMenuSearch(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ʻʼ’‘`']/g, '')
    .toLocaleLowerCase()
    .trim()
}

export function getReviewTagLabel(tag: string, language: MenuLanguage): string {
  const labels: Record<string, Partial<Record<MenuLanguage, string>>> = {
    'Вкусно': { uz: 'Mazali', en: 'Tasty' },
    'Быстро': { uz: 'Tez', en: 'Quick' },
    'Горячее': { uz: 'Issiq', en: 'Served hot' },
    'Красиво': { uz: 'Chiroyli', en: 'Well presented' },
    'Сервис': { uz: 'Xizmat', en: 'Service' },
  }
  return labels[tag]?.[language] ?? tag
}

