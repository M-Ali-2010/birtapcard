'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/ui/icons'
import { buzz } from '@/components/restaurant/use-guest-menu'
import { CallCard, CallTrigger } from '@/components/restaurant/waiter-call'
import { GUEST_STAGES, REVIEW_TAGS, type OrderTracking, type TrackedOrder } from '@/components/restaurant/use-order-tracking'
import {
  formatMenuPrice, getMenuProductNameBySlug, getMenuStatus, getReviewTagLabel, localizeMenuOption, MENU_COPY, type MenuLanguage,
} from '@/lib/restaurant/menu-language'
import type { RestaurantOrderStatus } from '@/lib/restaurant/types'
import { QURUTOB_COPY } from './copy'
import { PlateInProgress } from './plate'
import { Steam } from './steam'
import { TableSpread } from './table-spread'
import { Wordmark } from './wordmark'

/** The plate is painted while the kitchen works: a ring for every step, the flower when the dish is served. */
export function paintedRings(status: RestaurantOrderStatus): number {
  if (status === 'completed') return GUEST_STAGES.length
  return GUEST_STAGES.findIndex((stage) => stage === status) + 1
}

type Props = Pick<OrderTracking, 'language' | 'menuHref' | 'cancel' | 'review' | 'call'> & { order: TrackedOrder }

export function QurutobOrderView({ order, language, menuHref, cancel, review, call }: Props) {
  const copy = MENU_COPY[language]
  const words = QURUTOB_COPY[language]
  const [asking, setAsking] = useState(false)
  const painted = paintedRings(order.status)
  const served = painted === GUEST_STAGES.length
  const cancelled = order.status === 'cancelled'
  const stageName = (stage: RestaurantOrderStatus) => (stage === 'delivered' ? copy.served : getMenuStatus(stage, language))
  const heading = order.status === 'new' ? words.sent : served ? words.enjoy : cancelled ? copy.cancelledOrder : getMenuStatus(order.status, language)
  const time = new Date(order.created_at).toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent' })

  return (
    <main className={`qu-tracking${cancelled ? ' is-cancelled' : ''}`} lang={language}>
      <header className="qu-top">
        <Link href={menuHref} className="qu-back" aria-label={copy.backToMenu}><Icon name="arrowLeft" size={22} /></Link>
        <Wordmark className="qu-wordmark" label={order.restaurants?.name ?? 'Qurutob.uz'} />
        {order.dining_tables && <p>{copy.table} {order.dining_tables.table_number}</p>}
      </header>

      <section className="qu-progress">
        {served ? (
          <div className="qu-feast">
            <TableSpread
              dishes={order.restaurant_order_items.map((item, index) => ({ key: String(index), image: item.menu_products?.image_url, count: item.quantity }))}
            />
            <Steam className="qu-steam" />
          </div>
        ) : (
          <PlateInProgress painted={painted} className="qu-progress-plate" />
        )}
        <h1 aria-live="polite" key={heading}>{heading}</h1>
        <p>{copy.order} №{order.order_number}, {time}</p>
        {!cancelled && (
          <ol>
            {GUEST_STAGES.map((stage, index) => (
              <li key={stage} className={index < painted ? 'is-done' : undefined} aria-current={index === painted - 1 ? 'step' : undefined}>
                {stageName(stage)}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="qu-receipt">
        {served && <Review key={String(review.done)} copy={copy} language={language} review={review} />}
        <ul>
          {order.restaurant_order_items.map((item, index) => (
            <li key={index}>
              <span>{item.quantity}</span>
              <div>
                <strong>{getMenuProductNameBySlug(item.menu_products?.slug, item.product_name, language)}</strong>
                {item.modifiers && item.modifiers.length > 0 && (
                  <small>{item.modifiers.map((option) => localizeMenuOption(option.name, language)).join(', ')}</small>
                )}
              </div>
              <b>{formatMenuPrice(item.line_total_uzs, language)}</b>
            </li>
          ))}
        </ul>
        <p className="qu-receipt-total"><span>{copy.total}</span><b>{formatMenuPrice(order.total_uzs, language)}</b></p>
        {!cancelled && <p className="qu-hint">{copy.paymentHint}</p>}

        <Link href={menuHref} className="qu-buy-button qu-again"><span>{copy.orderAgain}</span><Icon name="plus" size={22} /></Link>
        {order.dining_tables && <CallTrigger call={call} language={language} look="pill" className="qu-order-call" />}

        {order.status === 'new' && (
          <div className="qu-cancel">
            {cancel.failed && <p className="qu-error" role="alert">{copy.connectionError}</p>}
            {asking ? (
              <>
                <span>{copy.confirmCancel}</span>
                <button type="button" disabled={cancel.busy} onClick={cancel.submit}>{copy.yes}</button>
                <button type="button" disabled={cancel.busy} onClick={() => setAsking(false)}>{copy.no}</button>
              </>
            ) : (
              <button type="button" onClick={() => setAsking(true)}>{copy.cancelOrder}</button>
            )}
          </div>
        )}
      </section>
      {order.dining_tables && <CallCard call={call} language={language} table={order.dining_tables.table_number} />}
    </main>
  )
}

function Review({ copy, language, review }: { copy: (typeof MENU_COPY)[MenuLanguage]; language: MenuLanguage; review: OrderTracking['review'] }) {
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [comment, setComment] = useState('')

  if (review.done) return <p className="qu-thanks" role="status"><Icon name="check" size={20} />{copy.thanksReview}</p>
  return (
    <div className="qu-review">
      <h2 id="qu-rate">{copy.rateOrder}</h2>
      <div className="qu-stars" role="group" aria-labelledby="qu-rate">
        {[1, 2, 3, 4, 5].map((value) => (
          <button
            key={value}
            type="button"
            className={value <= rating ? 'is-on' : undefined}
            aria-pressed={value === rating}
            aria-label={`${value} / 5`}
            onClick={() => { setRating(value); buzz(5 + value * 2) }}
          >
            <Icon name="star" size={34} />
          </button>
        ))}
      </div>
      {rating > 0 && (
        <>
          <div className="qu-tags">
            {REVIEW_TAGS.map((tag) => (
              <button key={tag} type="button" aria-pressed={tags.includes(tag)} onClick={() => setTags((current) => (current.includes(tag) ? current.filter((item) => item !== tag) : [...current, tag]))}>
                {getReviewTagLabel(tag, language)}
              </button>
            ))}
          </div>
          <label className="qu-field">
            <span>{copy.reviewPlaceholder}</span>
            <textarea value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} rows={2} />
          </label>
          {review.failed && <p className="qu-error" role="alert">{copy.connectionError}</p>}
          <button type="button" className="qu-choose" disabled={review.busy} onClick={() => review.submit({ rating, comment, tags })}>
            {review.busy ? copy.sendingReview : copy.submitReview}
          </button>
        </>
      )}
    </div>
  )
}
