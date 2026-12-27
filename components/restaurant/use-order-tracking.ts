'use client'

import { useEffect, useState } from 'react'
import { useWaiterCall } from '@/components/restaurant/use-waiter-call'
import { updateGuestOrderStatus } from '@/lib/restaurant/guest-session'
import type { MenuLanguage } from '@/lib/restaurant/menu-language'
import type { RestaurantOrderStatus } from '@/lib/restaurant/types'
import { getVenueProfile, resolveVenueLanguage } from '@/lib/restaurant/venue-profiles'

const POLL_MS = 5000

export type TrackedOrder = {
  id?: string
  order_number: number
  status: RestaurantOrderStatus
  payment_status: string
  total_uzs: number
  created_at: string
  has_review?: boolean
  review_rating?: number | null
  calls?: boolean
  restaurants: { name: string; slug: string } | null
  dining_tables: { table_number: string } | null
  restaurant_order_items: {
    product_name: string
    quantity: number
    line_total_uzs: number
    modifiers?: { name: string }[]
    menu_products?: { slug: string; image_url?: string | null } | null
  }[]
}

/** The steps a guest follows, in order. */
export const GUEST_STAGES = ['accepted', 'preparing', 'ready', 'delivered'] as const satisfies RestaurantOrderStatus[]

/** Stored in Russian with the review; translated for the guest by getReviewTagLabel. */
export const REVIEW_TAGS = ['Вкусно', 'Быстро', 'Горячее', 'Красиво', 'Сервис']

export type OrderReview = { rating: number; comment: string; tags: string[] }

function savedLanguage(slug: string | undefined): string | null {
  try {
    return slug ? window.localStorage.getItem(`birtapcard:menu-language:${slug}`) : null
  } catch {
    return null // Storage blocked: the venue's default language is used.
  }
}

/** Follows a placed order: its status, cancelling while the kitchen has not accepted it, one review at the end. */
export function useOrderTracking(token: string, initialLanguage: MenuLanguage = 'uz') {
  const [order, setOrder] = useState<TrackedOrder | null>(null)
  const [language, setLanguage] = useState<MenuLanguage>(initialLanguage)
  const [failure, setFailure] = useState<'not-found' | 'connection' | null>(null)
  const [loading, setLoading] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [cancelState, setCancelState] = useState<'idle' | 'busy' | 'failed'>('idle')
  const [reviewState, setReviewState] = useState<'idle' | 'busy' | 'failed' | 'done'>('idle')
  const call = useWaiterCall(order?.restaurants?.slug, order?.dining_tables?.table_number, order?.calls ?? false)

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await fetch('/api/restaurant/public/orders/' + token, { cache: 'no-store' })
        if (!active) return
        if (response.status === 404) {
          setFailure('not-found')
          return
        }
        if (!response.ok) throw new Error('server error')
        const result: TrackedOrder = await response.json()
        if (!active) return
        const slug = result.restaurants?.slug
        const next = resolveVenueLanguage(getVenueProfile(slug), savedLanguage(slug))
        setOrder(result)
        setFailure(null)
        setLanguage(next)
        document.documentElement.lang = next
        if (result.has_review) setReviewState('done')
        if (slug && result.dining_tables) updateGuestOrderStatus(slug, result.dining_tables.table_number, token, result.status)
      } catch {
        if (active) setFailure('connection')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => {
      active = false
      window.clearInterval(timer)
    }
  }, [token, attempt])

  async function cancel() {
    if (!order || cancelState === 'busy') return
    setCancelState('busy')
    try {
      const response = await fetch('/api/restaurant/public/orders/' + token, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      })
      if (!response.ok) throw new Error('not cancelled')
      setOrder({ ...order, status: 'cancelled' })
      setCancelState('idle')
      if (order.restaurants && order.dining_tables) {
        updateGuestOrderStatus(order.restaurants.slug, order.dining_tables.table_number, token, 'cancelled')
      }
    } catch {
      setCancelState('failed')
    }
  }

  async function sendReview({ rating, comment, tags }: OrderReview) {
    if (!rating || reviewState === 'busy') return
    setReviewState('busy')
    try {
      const response = await fetch('/api/restaurant/public/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, rating, comment, tags }),
      })
      // 409: this order was already reviewed, for example from another phone.
      if (!response.ok && response.status !== 409) throw new Error('not saved')
      setReviewState('done')
      navigator.vibrate?.(20)
    } catch {
      setReviewState('failed')
    }
  }

  return {
    order,
    language,
    failure,
    loading,
    retry: () => {
      setLoading(true)
      setAttempt((value) => value + 1)
    },
    menuHref: order?.restaurants && order.dining_tables
      ? `/restaurant/${order.restaurants.slug}/table/${order.dining_tables.table_number}`
      : '/',
    cancel: { busy: cancelState === 'busy', failed: cancelState === 'failed', submit: cancel },
    call,
    review: { done: reviewState === 'done', busy: reviewState === 'busy', failed: reviewState === 'failed', submit: sendReview },
  }
}

export type OrderTracking = ReturnType<typeof useOrderTracking>
