/** Тексты живых открыток. Узбекские апострофы: ‘ в oʻ и gʻ, ’ как знак разделения. */
/** @type {('ng' | 'dr' | 'love' | 'rahmat')[]} */
export const styles = ['ng', 'dr', 'love', 'rahmat']

export const words = {
  ru: {
    lang: 'ru', path: '/otkritka', other: ['/tabrik', 'O‘zb'], self: 'Рус', home: '/',
    title: 'Живая открытка с именем: сделайте за минуту | BirTapCard',
    desc: 'Впишите имя и пожелание, выберите праздник и отправьте ссылку. Внутри подарок, из которого выпрыгивают герои мультфильма. Бесплатно.',
    h: 'Живая открытка с\u00a0именем', p: 'Приходит ссылкой. Внутри герои мультика и имя на вывеске. Бесплатно.',
    pick: 'Какую открытку?', to: 'Кому', from: 'От кого', wish: 'Пожелание', toPh: 'Малика', fromPh: 'Али', more: 'Другой текст',
    send: 'Отправить', look: 'Посмотреть', copy: 'Скопировать ссылку', copied: 'Ссылка скопирована', sendH: 'Куда отправить?', close: 'Закрыть',
    share: '{to}вам подарок! Откройте:', secret: 'Имена и пожелание записаны в самой ссылке. Мы их не видим и не храним.',
    nfcH: 'Подарите открытку на карте', nfcP: 'Запишем её на NFC-карту. Человек прикладывает телефон к карте, и на экране появляется его подарок.', nfc: 'Заказать карту', left: 'Осталось знаков:',
    firm: 'Нужна открытка от компании: с логотипом, для гостей или сотрудников? Напишите, сделаем.', firmB: 'Открытка для компании', firmMsg: 'Здравствуйте! Хочу живую открытку от компании, с логотипом.',
    band: ['Живая открытка с\u00a0именем', 'Внутри подарок, герои мультика и имя на вывеске. Минута, и можно отправлять. Бесплатно.', 'Сделать открытку'],
    giftTo: 'вам подарок', fromL: 'От кого:', langs: 'Язык',
    cut: 'Ссылка пришла не целиком, поэтому имени и пожелания не видно. Попросите прислать её ещё раз.',
    nfcMsg: 'Здравствуйте! Хочу эту открытку на NFC-карте: ', whoH: 'Кому написать?', site: 'Все услуги BirTapCard',
    view: { title: 'Вам подарок', desc: 'Внутри поздравление. Нажмите, чтобы открыть.', gift: 'Вам подарок', open: 'Открыть', opening: 'Открываем…', sound: 'Внутри музыка, включите звук', again: 'Ещё раз', make: 'Сделать свою', nfc: 'На NFC-карте', by: 'Живые открытки BirTapCard', stop: 'Выключить звук', play: 'Включить звук' },
    styles: {
      ng: { name: 'Новый год', sign: 'С Новым годом', alone: ['С Новым', 'годом!'], wishes: [
        'Пусть в новом году рядом будут любимые люди, а в доме всегда тепло и весело. Здоровья, удачи и больших радостей!',
        'Пусть всё плохое останется в старом году, а новый принесёт то, о чём давно мечталось. С праздником!',
        'Желаю года, в котором хватает и времени, и денег, и причин смеяться. Обнимаю!',
        'Спасибо за этот год. Пусть следующий будет ещё лучше, а мы останемся рядом!',
        'Двенадцать месяцев здоровья, пятьдесят две недели удачи и триста шестьдесят пять дней любви!'] },
      dr: { name: 'День рождения', sign: 'С днём рождения', alone: ['С днём', 'рождения!'], wishes: [
        'Пусть этот год будет самым ярким: больше поводов для радости, верных друзей и смелых планов. С праздником!',
        'Самое время загадать желание: свечи уже горят! Пусть оно сбудется быстрее, чем закончится торт.',
        'Здоровья, сил и людей, с которыми хорошо. Остальное обязательно получится!',
        'Спасибо, что такой человек есть в моей жизни. С днём рождения!',
        'Ещё один год мудрости, а в душе всё те же восемнадцать. Поздравляю!'] },
      love: { name: 'Любовь', sign: 'Я тебя люблю', alone: ['Я тебя', 'люблю!'], wishes: [
        'С тобой обычные дни становятся праздником. Хочу, чтобы так было всегда.',
        'Одно касание, и сердце бьётся быстрее. Это не NFC, это ты.',
        'Моё любимое место на земле рядом с тобой.',
        'Хочу с тобой всего: чай на кухне, дорогу, тишину и всю жизнь.',
        'Спасибо за твой смех, твоё терпение и твою доброту. Люблю!'] },
      rahmat: { name: 'Спасибо', sign: 'Спасибо', alone: ['Спасибо!'], wishes: [
        'Спасибо за помощь и доброе сердце. Такое не забывается!',
        'Хорошо, когда рядом есть человек, на которого можно положиться. Спасибо от души!',
        'Спасибо, что вы с нами! Ждём вас снова, чай уже заварен.',
        'Вы сделали мой день лучше. Пусть добро вернётся к вам вдвойне!',
        'Спасибо за вашу работу. Благодаря вам у нас всё получилось!'] },
    },
  },
  uz: {
    lang: 'uz', path: '/tabrik', other: ['/otkritka', 'Рус'], self: 'O‘zb', home: '/uz',
    title: 'Ismli jonli tabriknoma: bir daqiqada tayyorlang | BirTapCard',
    desc: 'Ism va tilakni yozing, bayramni tanlang va havolani yuboring. Ichida sovg‘a: undan multfilm qahramonlari sakrab chiqadi. Bepul.',
    h: 'Ismli jonli tabriknoma', p: 'Havola bo‘lib boradi. Ichida multfilm qahramonlari va lavhadagi ism. Bepul.',
    pick: 'Qaysi tabriknoma?', to: 'Kimga', from: 'Kimdan', wish: 'Tilak', toPh: 'Malika', fromPh: 'Ali', more: 'Boshqa matn',
    send: 'Yuborish', look: 'Ko‘rish', copy: 'Havolani nusxalash', copied: 'Havola nusxalandi', sendH: 'Qayerga yuboramiz?', close: 'Yopish',
    share: '{to}sizga sovg‘a keldi! Oching:', secret: 'Ismlar va tilak havolaning o‘zida yozilgan. Biz ularni ko‘rmaymiz va saqlamaymiz.',
    nfcH: 'Tabriknomani kartada sovg‘a qiling', nfcP: 'Uni NFC-kartaga yozib beramiz. Telefon kartaga tekkiziladi va ekranda sovg‘a paydo bo‘ladi.', nfc: 'Karta buyurtma qilish', left: 'Qolgan belgilar:',
    firm: 'Kompaniya nomidan, logotip bilan, mehmonlar yoki xodimlar uchun tabriknoma kerakmi? Yozing, tayyorlaymiz.', firmB: 'Kompaniya uchun tabriknoma', firmMsg: 'Assalomu alaykum! Kompaniya nomidan, logotip bilan jonli tabriknoma xohlayman.',
    band: ['Ismli jonli tabriknoma', 'Ichida sovg‘a, multfilm qahramonlari va lavhadagi ism. Bir daqiqada tayyor, bepul.', 'Tabriknoma yasash'],
    giftTo: 'sizga sovg‘a', fromL: 'Kimdan:', langs: 'Til',
    cut: 'Havola to‘liq kelmadi, shuning uchun ism va tilak ko‘rinmayapti. Uni qayta yuborishlarini so‘rang.',
    nfcMsg: 'Assalomu alaykum! Shu tabriknomani NFC-kartada xohlayman: ', whoH: 'Kimga yozamiz?', site: 'BirTapCard xizmatlari',
    view: { title: 'Sizga sovg‘a keldi', desc: 'Ichida tabrik bor. Ochish uchun bosing.', gift: 'Sizga sovg‘a', open: 'Ochish', opening: 'Ochilmoqda…', sound: 'Ichida musiqa bor, ovozni yoqing', again: 'Yana bir bor', make: 'O‘zimga yasash', nfc: 'NFC-kartada', by: 'BirTapCard jonli tabriknomalari', stop: 'Ovozni o‘chirish', play: 'Ovozni yoqish' },
    styles: {
      ng: { name: 'Yangi yil', sign: 'Yangi yilingiz bilan', alone: ['Yangi yil', 'muborak!'], wishes: [
        'Yangi yil uyingizga baxt, tinchlik va fayz olib kelsin. Sog‘lik, omad va katta quvonchlar tilayman!',
        'Eski yilda faqat yaxshi xotiralar qolsin, yangisi esa orzularingizni ro‘yobga chiqarsin. Bayram muborak!',
        'Vaqtga ham, pulga ham, kulgiga ham boy yil bo‘lsin!',
        'Shu yil uchun rahmat. Keyingisi bundan ham yaxshi bo‘lsin, biz esa doim birga bo‘laylik!',
        'O‘n ikki oy sog‘lik, ellik ikki hafta omad va uch yuz oltmish besh kun mehr tilayman!'] },
      dr: { name: 'Tug‘ilgan kun', sign: 'Tug‘ilgan kuningiz bilan', alone: ['Tug‘ilgan', 'kun muborak!'], wishes: [
        'Bu yil eng yorqin yil bo‘lsin: quvonch ko‘p, do‘stlar sodiq, rejalar katta bo‘lsin. Bayramingiz muborak!',
        'Tilak tilash vaqti keldi: shamlar yonib turibdi! Tilagingiz tort tugaguncha ro‘yobga chiqsin.',
        'Sog‘lik, kuch-quvvat va yoningizda yaxshi insonlar tilayman. Qolgani albatta bo‘ladi!',
        'Hayotimda shunday inson borligidan baxtliman. Tug‘ilgan kuningiz bilan!',
        'Donolikka yana bir yil qo‘shildi, yurakda esa hamon o‘n sakkiz. Tabriklayman!'] },
      love: { name: 'Muhabbat', sign: 'Seni sevaman', alone: ['Seni', 'sevaman!'], wishes: [
        'Sen bilan oddiy kunlar ham bayramga aylanadi. Doim shunday bo‘lishini xohlayman.',
        'Bir teginish bilan yuragim tezroq uradi. Bu NFC emas, bu sen.',
        'Dunyoda eng sevgan joyim sening yoning.',
        'Sen bilan hammasini xohlayman: oshxonadagi choyni ham, yo‘lni ham, sukunatni ham, butun umrni ham.',
        'Kulging, sabring va mehring uchun rahmat. Seni sevaman!'] },
      rahmat: { name: 'Rahmat', sign: 'Rahmat', alone: ['Rahmat!'], wishes: [
        'Yordamingiz va mehringiz uchun rahmat. Bunday yaxshilik unutilmaydi!',
        'Yonimda suyansam bo‘ladigan inson borligi katta baxt. Chin yurakdan rahmat!',
        'Biz bilan bo‘lganingiz uchun rahmat! Yana kutamiz, choy allaqachon damlangan.',
        'Siz kunimni yaxshiroq qildingiz. Yaxshilik o‘zingizga ikki karra bo‘lib qaytsin!',
        'Mehnatingiz uchun rahmat. Siz tufayli hammasini uddaladik!'] },
    },
  },
}

/** Цвет стены для строки браузера: остальные цвета стилей лежат в card.css. */
export const walls = { ng: '#04503f', dr: '#e9861f', love: '#b60f37', rahmat: '#04a086' }
