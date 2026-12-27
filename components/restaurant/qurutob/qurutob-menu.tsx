'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '@/components/ui/icons'
import { buzz, useGuestMenu } from '@/components/restaurant/use-guest-menu'
import { CallCard, CallTrigger } from '@/components/restaurant/waiter-call'
import { isExcludedByAllergens } from '@/lib/restaurant/allergens'
import { formatMenuItemCount, getMenuStatus, type MenuLanguage } from '@/lib/restaurant/menu-language'
import { KNOWN_ALLERGENS, type PublicModifier, type PublicProduct, type PublicRestaurantMenu } from '@/lib/restaurant/types'
import { QURUTOB_COPY } from './copy'
import { DishLine, DishRow } from './dish-row'
import { DishSheet } from './dish-sheet'
import { Hero } from './hero'
import { Money } from './money'
import { Greeting } from './greeting'
import { flyToOrder } from './motion'
import { OrderSheet } from './order-sheet'
import { Scatter } from './scatter'
import { Sheet } from './sheet'
import { photoKind } from './table'
import { Wordmark } from './wordmark'

const BOWLS = 'qurutob-bowls'
const HOT = [BOWLS, 'qurutob-hot']
const LANGUAGES: Record<MenuLanguage, [short: string, full: string]> = {
  uz: ['O‘z', 'O‘zbekcha'],
  ru: ['Рус', 'Русский'],
  en: ['Eng', 'English'],
}

/** The last tea bowl of the opening is on the table by then; see the end of qurutob.css. */
const OPENING_MS = 5200

// The opening plays once per visit: coming back from the order page goes straight to the menu.
let opened = false

type OpenDish = { product: PublicProduct; choice: PublicModifier[]; from: DOMRect | null }

export default function QurutobMenu({ menu }: { menu: PublicRestaurantMenu }) {
  const guest = useGuestMenu(menu)
  const { copy, text, language, profile, allergens, query, setQuery, visibleCategories, orders } = guest
  const words = QURUTOB_COPY[language]

  const [still, setStill] = useState(() => opened)
  const [dish, setDish] = useState<OpenDish | null>(null)
  const [orderOpen, setOrderOpen] = useState(false)
  const [historyOpen, setHistoryOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [section, setSection] = useState('')
  const page = useRef<HTMLElement>(null)
  const nav = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const searchField = useRef<HTMLInputElement>(null)

  // Once the opening is over, its delays must not hold back what the guest changes.
  useEffect(() => {
    opened = true
    const timer = setTimeout(() => setStill(true), OPENING_MS)
    return () => clearTimeout(timer)
  }, [])

  // The table answers to the allergen filter but not to the text search, which has its own results below.
  const bowls = useMemo(
    () => (menu.categories.find((category) => category.slug === BOWLS)?.menu_products ?? [])
      .filter((product) => !isExcludedByAllergens(product, allergens.selected)),
    [menu.categories, allergens.selected],
  )
  const filtered = query.trim() !== '' || allergens.selected.length > 0
  // Bowls live on the table above; in search results they are listed like any other dish.
  const categories = query.trim() ? visibleCategories : visibleCategories.filter((category) => category.slug !== BOWLS)
  const sectionKeys = categories.map((category) => category.id).join()

  // Marks the section being read, both in the state and by scrolling its button into view.
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      const reading = entries.find((entry) => entry.isIntersecting)
      if (!reading) return
      const id = (reading.target as HTMLElement).dataset.section ?? ''
      setSection(id)
      const strip = nav.current?.querySelector('.qu-nav-list')
      const button = strip?.querySelector<HTMLElement>(`[data-target="${id}"]`)
      if (strip && button) strip.scrollTo({ left: button.offsetLeft - strip.clientWidth / 2 + button.clientWidth / 2, behavior: 'smooth' })
    }, { rootMargin: '-30% 0px -65% 0px' })
    document.querySelectorAll('.qu [data-section]').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [sectionKeys])

  function add(product: PublicProduct, choice: PublicModifier[], from: Element | null, note?: string) {
    guest.change(product, choice, 1, note)
    flyToOrder(from)
  }

  function open(product: PublicProduct, choice: PublicModifier[], from: Element | null) {
    setDish({ product, choice, from: from?.getBoundingClientRect() ?? null })
    buzz(5)
  }

  function goTo(id: string) {
    document.querySelector(`.qu [data-section="${id}"]`)?.scrollIntoView({ block: 'start' })
    buzz(5)
  }

  /** Results start right under the search field, wherever the guest was reading. */
  function showResults() {
    requestAnimationFrame(() => list.current?.scrollIntoView({ block: 'start', behavior: 'instant' }))
  }

  function toggleSearch() {
    const next = !searching
    setSearching(next)
    showResults()
    if (next) requestAnimationFrame(() => searchField.current?.focus({ preventScroll: true }))
    else setQuery('')
  }

  const actions = { onAdd: add, onOpen: open }

  return (
    <main ref={page} className={'qu-page' + (still ? ' is-still' : '')} lang={language} onPointerDown={still ? undefined : () => setStill(true)}>
      <div className="qu-curtain" aria-hidden="true" />
      {!still && <Greeting table={guest.table} language={language} />}

      {!guest.isOnline && <p className="qu-offline" role="alert"><Icon name="alert" size={16} />{copy.offline}</p>}
      {orders.active && (
        <Link className="qu-current" href={profile.orderPath + orders.active.token}>
          <span>{copy.order} №{orders.active.orderNumber}</span>
          <strong>{getMenuStatus(orders.active.status, language)}</strong>
          <Icon name="chevronRight" size={18} />
        </Link>
      )}

      <header className="qu-top" data-section="table">
        <h1><Wordmark className="qu-wordmark" label={menu.restaurant.name} /></h1>
        <p>{copy.table} {guest.table}</p>
        {profile.languages.length > 1 && (
          <div className="qu-languages" role="group" aria-label={copy.language}>
            {profile.languages.map((option) => (
              <button key={option} type="button" aria-label={LANGUAGES[option][1]} aria-pressed={option === language} onClick={() => guest.chooseLanguage(option)}>
                {LANGUAGES[option][0]}
              </button>
            ))}
          </div>
        )}
      </header>

      <Hero
        guest={guest}
        page={page}
        bowls={bowls}
        opening={!still}
        empty={{ title: menu.restaurant.name, text: allergens.selected.length ? words.everythingExcluded : words.tagline }}
        {...actions}
      />

      <div className="qu-list" ref={list}>
        <nav className="qu-nav" aria-label={copy.categories} ref={nav}>
          <div className="qu-nav-row">
            <button type="button" className="qu-nav-plate" onClick={() => window.scrollTo({ top: 0 })} aria-label={words.toTop}>
              <Image src="/venues/qurutob/plate.svg" alt="" width={44} height={44} unoptimized />
            </button>
            {searching ? (
              <div className="qu-search">
                <Icon name="search" size={18} />
                <input
                  ref={searchField}
                  type="search"
                  value={query}
                  onChange={(event) => { setQuery(event.target.value); showResults() }}
                  placeholder={copy.search}
                  aria-label={copy.search}
                  autoComplete="off"
                  enterKeyHint="search"
                />
              </div>
            ) : (
              <div className="qu-nav-list">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    data-target={category.id}
                    aria-current={section === category.id ? 'true' : undefined}
                    onClick={() => goTo(category.id)}
                  >
                    {text.category(category)}
                  </button>
                ))}
              </div>
            )}
            <CallTrigger call={guest.call} language={language} look="bell" className="qu-nav-call" />
            <button type="button" className="qu-nav-search" onClick={toggleSearch} aria-expanded={searching} aria-label={searching ? words.closeSearch : words.search}>
              <Icon name={searching ? 'close' : 'search'} size={20} />
              {!searching && allergens.selected.length > 0 && <b>{allergens.selected.length}</b>}
            </button>
          </div>
          {searching && allergens.available && (
            <div className="qu-allergens" role="group" aria-label={copy.allergens}>
              {KNOWN_ALLERGENS.map(({ id }) => (
                <button key={id} type="button" aria-pressed={allergens.selected.includes(id)} onClick={() => { allergens.toggle(id); showResults() }}>
                  {copy.allergensById[id]}
                </button>
              ))}
            </div>
          )}
        </nav>

        {categories.map((category, index) => {
          const hasPhotos = category.menu_products.some((product) => photoKind(product.image_url) !== 'none')
          const Item = hasPhotos ? DishRow : DishLine
          return (
            <section key={category.id} className="qu-section" data-section={category.id} aria-labelledby={`qu-${category.id}`}>
              <Scatter index={index} />
              <h2 id={`qu-${category.id}`}><span>{text.category(category)}</span></h2>
              {category.description && <p className="qu-section-about">{category.description}</p>}
              <ul className={hasPhotos ? 'qu-dishes' : 'qu-lines'}>
                {category.menu_products.map((product) => <Item key={product.id} guest={guest} product={product} {...actions} />)}
              </ul>
            </section>
          )
        })}

        {categories.length === 0 && (
          <div className="qu-empty" role="status">
            <Image src="/venues/qurutob/plate.svg" alt="" width={120} height={120} unoptimized />
            <h2>{filtered ? copy.noResults : copy.emptyMenu}</h2>
            <p>{filtered ? copy.trySearch : copy.noDishes}</p>
            {filtered && (
              <button type="button" className="qu-choose" onClick={() => { setQuery(''); allergens.reset(); showResults() }}>{copy.resetFilters}</button>
            )}
          </div>
        )}
      </div>

      <footer className="qu-foot">
        <Image src="/venues/qurutob/plate.svg" alt="" width={200} height={200} unoptimized />
        <Wordmark className="qu-wordmark" />
        <p>{words.tagline}</p>
        {menu.restaurant.phone && <a href={`tel:${menu.restaurant.phone.replace(/[^+\d]/g, '')}`}>{menu.restaurant.phone}</a>}
        {menu.restaurant.address && <p>{menu.restaurant.address}</p>}
        <p className="qu-hint">{copy.allergenNotice}</p>
        {orders.all.length > 0 && (
          <button type="button" className="qu-link" onClick={() => setHistoryOpen(true)}>{copy.myOrders} ({orders.all.length})</button>
        )}
        <small>{copy.quickOrder}, BirTapCard</small>
      </footer>

      {guest.removedLine && (
        <div className="qu-undo" role="status">
          <span>{copy.removed}: {text.name(guest.removedLine.product)}</span>
          <button type="button" onClick={guest.restoreRemoved}>{copy.undo}</button>
        </div>
      )}

      {guest.count > 0 && (
        <button
          type="button"
          className="qu-bar"
          onClick={() => setOrderOpen(true)}
          aria-label={`${copy.openOrder}, ${formatMenuItemCount(guest.count, language)}, ${text.price(guest.total)}`}
        >
          <span className="qu-bar-plate" style={{ rotate: `${guest.count * 45}deg` }}>
            <Image src="/venues/qurutob/plate.svg" alt="" width={48} height={48} unoptimized />
          </span>
          <b key={guest.count}>{guest.count}</b>
          <span>{copy.cartTitle}</span>
          <strong><Money guest={guest} amount={guest.total} /></strong>
        </button>
      )}

      <CallCard call={guest.call} language={language} table={guest.table} />

      {dish && (
        <DishSheet
          key={dish.product.id}
          guest={guest}
          {...dish}
          hot={HOT.includes(menu.categories.find((category) => category.id === dish.product.category_id)?.slug ?? '')}
          onAdd={(choice, note, from) => add(dish.product, choice, from, note)}
          onClose={() => setDish(null)}
        />
      )}
      {orderOpen && <OrderSheet guest={guest} onClose={() => setOrderOpen(false)} />}
      {historyOpen && (
        <Sheet className="qu-sheet--order" labelledBy="qu-history-title" closeLabel={copy.close} onClose={() => setHistoryOpen(false)}>
          <header className="qu-order-head"><h2 id="qu-history-title">{copy.myOrdersTitle}</h2></header>
          <ul className="qu-sheet-body qu-history">
            {orders.all.map((order) => (
              <li key={order.token}>
                <Link href={profile.orderPath + order.token}>
                  <strong>{copy.order} №{order.orderNumber}</strong>
                  <span>{getMenuStatus(order.status, language)}</span>
                  <b><Money guest={guest} amount={order.totalUzs} /></b>
                </Link>
              </li>
            ))}
          </ul>
        </Sheet>
      )}
    </main>
  )
}
