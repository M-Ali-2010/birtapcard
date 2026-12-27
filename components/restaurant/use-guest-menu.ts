'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { isExcludedByAllergens, listsAllergens } from '@/lib/restaurant/allergens'
import {
  addToCart, cartCount, cartTotal, orderItems, restoreCart, storeCart, type Cart, type CartLine,
} from '@/lib/restaurant/cart'
import {
  addGuestOrder, getActiveOrderForBanner, getGuestSession, saveGuestAllergenFilters, saveGuestCart,
} from '@/lib/restaurant/guest-session'
import {
  formatMenuPrice, formatMenuPriceFrom, getMenuCategoryName, getMenuProductDescription, getMenuProductName, localizeMenuOption,
  localizeMenuPortion, MENU_COPY, normalizeMenuSearch, type MenuLanguage,
} from '@/lib/restaurant/menu-language'
import { useWaiterCall } from '@/components/restaurant/use-waiter-call'
import { forgetOrderRequest, getOrderRequestId } from '@/lib/restaurant/order-request'
import type {
  GuestOrderSummary, PublicCategory, PublicModifier, PublicProduct, PublicRestaurantMenu,
} from '@/lib/restaurant/types'
import { getVenueProfile, resolveVenueLanguage } from '@/lib/restaurant/venue-profiles'

const SUBMIT_TIMEOUT_MS = 15_000
const UNDO_MS = 4_000

/** A short vibration where the phone supports it. */
export function buzz(pattern: number | number[]) {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    // Blocked by the browser: the tap still works.
  }
}

/**
 * Everything a guest can do with a table menu: language, search, allergen filter, cart, placing the
 * order. The look lives in the components, so every venue design shares one tested behaviour.
 */
export function useGuestMenu(menu: PublicRestaurantMenu) {
  const router = useRouter()
  const slug = menu.restaurant.slug
  const table = menu.table.table_number
  const profile = getVenueProfile(slug)
  const call = useWaiterCall(slug, table, menu.calls)

  const [chosenLanguage, setChosenLanguage] = useState<MenuLanguage>(profile.defaultLanguage)
  const language = profile.languages.includes(chosenLanguage) ? chosenLanguage : profile.defaultLanguage
  const copy = MENU_COPY[language]

  const [cart, setCart] = useState<Cart>({})
  const [query, setQuery] = useState('')
  const [selectedAllergens, setSelectedAllergens] = useState<string[]>([])
  const [orders, setOrders] = useState<{ active: GuestOrderSummary | null; all: GuestOrderSummary[] }>({ active: null, all: [] })
  const [removedLine, setRemovedLine] = useState<CartLine | null>(null)
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isOnline, setIsOnline] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const products = useMemo(
    () => new Map(menu.categories.flatMap((category) => category.menu_products.map((product) => [product.id, product] as const))),
    [menu.categories],
  )

  useEffect(() => {
    if (profile.languages.length < 2) return
    try {
      setChosenLanguage(resolveVenueLanguage(profile, window.localStorage.getItem(`birtapcard:menu-language:${slug}`)))
    } catch {
      // Storage blocked (private mode): keep the venue's default language.
    }
  }, [slug])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  useEffect(() => {
    const session = getGuestSession(slug, table)
    setCart(restoreCart(session.cart, products))
    setSelectedAllergens(session.activeAllergenFilters)
    setOrders({ active: getActiveOrderForBanner(slug, table), all: session.activeOrders })

    const onSessionChange = (event: Event) => {
      const { detail } = event as CustomEvent
      if (detail?.slug !== slug || detail?.table !== table) return
      setOrders({ active: getActiveOrderForBanner(slug, table), all: detail.session.activeOrders || [] })
    }
    const syncOnline = () => setIsOnline(navigator.onLine)
    syncOnline()
    window.addEventListener('guest-session-change', onSessionChange)
    window.addEventListener('online', syncOnline)
    window.addEventListener('offline', syncOnline)
    return () => {
      window.removeEventListener('guest-session-change', onSessionChange)
      window.removeEventListener('online', syncOnline)
      window.removeEventListener('offline', syncOnline)
    }
  }, [slug, table, products])

  function chooseLanguage(next: MenuLanguage) {
    setChosenLanguage(next)
    try {
      window.localStorage.setItem(`birtapcard:menu-language:${slug}`, next)
    } catch {
      // Storage blocked: the choice still applies to this visit.
    }
  }

  function saveCart(next: Cart) {
    setCart(next)
    saveGuestCart(slug, table, storeCart(next))
  }

  function clearUndo() {
    if (undoTimer.current) clearTimeout(undoTimer.current)
    setRemovedLine(null)
  }

  function change(product: PublicProduct, modifiers: PublicModifier[], delta: number, note?: string) {
    const next = addToCart(cart, product, modifiers, delta, note)
    const removed = Object.values(cart).find((line) => !next[line.key])
    if (removed) {
      clearUndo()
      setRemovedLine(removed)
      undoTimer.current = setTimeout(() => setRemovedLine(null), UNDO_MS)
    }
    buzz(delta > 0 ? 8 : removed ? [10, 30, 10] : 5)
    saveCart(next)
  }

  function restoreRemoved() {
    if (!removedLine) return
    saveCart({ ...cart, [removedLine.key]: removedLine })
    clearUndo()
    buzz([10, 20, 10])
  }

  function clearCart() {
    if (window.confirm(copy.clearConfirm)) saveCart({})
  }

  // A venue that never filled allergens in gets no filter: "gluten-free" would list the bread as well.
  const hasAllergenData = useMemo(() => listsAllergens(menu.categories), [menu.categories])
  const excluded = hasAllergenData ? selectedAllergens : []
  const excludedKey = excluded.join()

  function saveAllergens(next: string[]) {
    setSelectedAllergens(next)
    saveGuestAllergenFilters(slug, table, next)
  }

  function toggleAllergen(id: string) {
    const removing = selectedAllergens.includes(id)
    saveAllergens(removing ? selectedAllergens.filter((item) => item !== id) : [...selectedAllergens, id])
    buzz(removing ? 5 : 10)
  }

  const visibleCategories = useMemo(() => {
    const terms = normalizeMenuSearch(query).split(/\s+/).filter(Boolean)
    const matches = (category: PublicCategory, product: PublicProduct) => {
      if (isExcludedByAllergens(product, excluded)) return false
      if (!terms.length) return true
      const text = normalizeMenuSearch([
        product.name,
        getMenuProductName(product, language),
        getMenuCategoryName(category, language),
        product.description ?? '',
        getMenuProductDescription(product, language) ?? '',
        product.ingredients ?? '',
      ].join(' '))
      return terms.every((term) => text.includes(term))
    }
    return menu.categories
      .map((category) => ({ ...category, menu_products: category.menu_products.filter((product) => matches(category, product)) }))
      .filter((category) => category.menu_products.length > 0)
  }, [menu.categories, query, excludedKey, language])

  const lines = Object.values(cart)
  const total = cartTotal(cart)

  async function submit(note: string) {
    if (!lines.length || busy || !isOnline) return
    setBusy(true)
    setError('')
    const order = { slug, table, items: orderItems(cart), note }
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), SUBMIT_TIMEOUT_MS)
    try {
      const response = await fetch('/api/restaurant/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ ...order, client_request_id: getOrderRequestId(slug, table, order) }),
      })
      const result = await response.json()
      if (!response.ok) {
        setError(copy.emptyError)
        return
      }
      buzz([15, 60, 15])
      forgetOrderRequest(slug, table)
      addGuestOrder(slug, table, {
        token: result.tracking_token,
        orderNumber: result.order_number,
        totalUzs: result.total_uzs ?? total,
        createdAt: new Date().toISOString(),
        status: 'new',
      })
      setCart({})
      // Replace, so "back" from the order page does not return to an empty cart.
      router.replace(profile.orderPath + result.tracking_token)
    } catch {
      // The kitchen may already have this order. Trying again sends the same id, so it is not cooked twice.
      setError(copy.connectionError)
    } finally {
      clearTimeout(timeout)
      setBusy(false)
    }
  }

  return {
    slug,
    table,
    profile,
    language,
    chooseLanguage,
    copy,
    text: {
      price: (amount: number) => formatMenuPrice(amount, language),
      priceFrom: (amount: number) => formatMenuPriceFrom(amount, language),
      category: (category: PublicCategory) => getMenuCategoryName(category, language),
      name: (product: PublicProduct) => getMenuProductName(product, language),
      description: (product: PublicProduct) => getMenuProductDescription(product, language),
      portion: (product: PublicProduct) => localizeMenuPortion(product.portion, language),
      option: (name: string) => localizeMenuOption(name, language),
    },
    query,
    setQuery,
    allergens: {
      available: hasAllergenData,
      selected: excluded,
      toggle: toggleAllergen,
      reset: () => saveAllergens([]),
    },
    visibleCategories,
    cart,
    lines,
    count: cartCount(cart),
    total,
    change,
    clearCart,
    removedLine,
    restoreRemoved,
    orders,
    call,
    isOnline,
    submit,
    busy,
    error,
  }
}

export type GuestMenu = ReturnType<typeof useGuestMenu>
