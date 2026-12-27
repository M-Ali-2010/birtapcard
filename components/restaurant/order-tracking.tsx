'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Icon } from '@/components/ui/icons'
import { buzz } from '@/components/restaurant/use-guest-menu'
import { CallCard, CallTrigger } from '@/components/restaurant/waiter-call'
import { GUEST_STAGES, REVIEW_TAGS, useOrderTracking } from '@/components/restaurant/use-order-tracking'
import { getVenueProfile } from '@/lib/restaurant/venue-profiles'
import {
  MENU_COPY,
  getMenuProductNameBySlug,
  getMenuStatus,
  getReviewTagLabel,
  localizeMenuOption,
  formatMenuPrice,
} from '@/lib/restaurant/menu-language'

export default function OrderTracking({ token }: { token: string }) {
  const { order, language, failure, loading, retry, menuHref, cancel, review, call } = useOrderTracking(token)

  const [rating, setRating] = useState(0)
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [comment, setComment] = useState('')
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)

  function toggleTag(tag: string) {
    const removing = selectedTags.includes(tag)
    setSelectedTags(prev => removing ? prev.filter(t => t !== tag) : [...prev, tag])
    buzz(removing ? 5 : 10)
  }

  if (loading && !order) {
    return (
      <main className="ot-page">
        <div className="ot-container">
          <div className="ot-loading">
            <div className="ot-spinner" />
            <span>{MENU_COPY[language].loadingOrder}</span>
          </div>
        </div>
      </main>
    )
  }

  if (!order) {
    return (
      <main className="ot-page">
        <div className="ot-container">
          <div className="ot-error">
            <Icon name="alert" size={32} />
            <h1>{MENU_COPY[language].orderNotFound}</h1>
            <p>{failure === 'connection' ? MENU_COPY[language].connectionError : MENU_COPY[language].checkLink}</p>
            <button onClick={retry}>
              {MENU_COPY[language].retryOrder}
            </button>
          </div>
        </div>
      </main>
    )
  }

  let activeStageIndex = 0
  if (order.status === 'new' || order.status === 'accepted') activeStageIndex = 0
  else if (order.status === 'preparing') activeStageIndex = 1
  else if (order.status === 'ready') activeStageIndex = 2
  else if (order.status === 'delivered' || order.status === 'completed') activeStageIndex = 3

  const isCancelled = order.status === 'cancelled'
  const isCompleted = ['delivered', 'completed'].includes(order.status)
  const copy = MENU_COPY[language]
  const statusLabel = getMenuStatus(order.status, language)

  const venuePageClass = getVenueProfile(order.restaurants?.slug).orderPageClass

  return (
    <main className={'ot-page' + (venuePageClass ? ' ' + venuePageClass : '')}>
      <div className="ot-container">
        {/* Компактный header */}
        <header className="ot-header">
          <Link href={menuHref} className="ot-back">
            <Icon name="arrowLeft" size={20} />
          </Link>
          <div className="ot-header-info">
            <strong>{order.restaurants?.name ?? copy.restaurant}</strong>
            <span>{copy.table} {order.dining_tables?.table_number}</span>
          </div>
          <div className="ot-live">
            <span className="ot-live-dot" />
          </div>
        </header>

        {/* Основная карточка */}
        <div className="ot-card">
          {/* Заголовок заказа */}
          <div className="ot-order-header">
            <div>
              <h1>{copy.order} №{order.order_number}</h1>
              <span className="ot-time">
                {new Date(order.created_at).toLocaleTimeString(language === 'en' ? 'en-US' : 'ru-RU', { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
            <span className={`ot-badge ot-badge-${order.status}`}>
              {statusLabel}
            </span>
          </div>

          {/* Прогресс-бар горизонтальный */}
          {!isCancelled && (
            <div className="ot-progress">
              {GUEST_STAGES.map((stage, idx) => {
                const isDone = idx <= activeStageIndex
                const isCurrent = idx === activeStageIndex
                return (
                  <div key={stage} className={`ot-step ${isDone ? 'is-done' : ''} ${isCurrent ? 'is-current' : ''}`}>
                    <div className="ot-step-dot">
                      {isDone && <Icon name="check" size={12} />}
                    </div>
                    <span>{stage === 'delivered' ? copy.served : getMenuStatus(stage, language)}</span>
                  </div>
                )
              })}
              <div className="ot-progress-line">
                <div className="ot-progress-fill" style={{ width: `${(activeStageIndex / 3) * 100}%` }} />
              </div>
            </div>
          )}

          {/* Отменён */}
          {isCancelled && (
            <div className="ot-cancelled">
              <Icon name="close" size={20} />
              <span>{copy.cancelledOrder}</span>
            </div>
          )}

          {/* Состав заказа */}
          <div className="ot-items">
            {order.restaurant_order_items.map((item, i) => (
              <div key={i} className="ot-item">
                <span className="ot-item-qty">{item.quantity}×</span>
                <span className="ot-item-name">
                  {getMenuProductNameBySlug(item.menu_products?.slug, item.product_name, language)}
                  {item.modifiers && item.modifiers.length > 0 && (
                    <small>{item.modifiers.map((modifier) => localizeMenuOption(modifier.name, language)).join(', ')}</small>
                  )}
                </span>
                <span className="ot-item-price">{formatMenuPrice(item.line_total_uzs, language)}</span>
              </div>
            ))}
          </div>

          {/* Итого */}
          <div className="ot-total">
            <span>{copy.total}</span>
            <strong>{formatMenuPrice(order.total_uzs, language)}</strong>
          </div>

          {/* Кнопка отмены - только для новых заказов */}
          {order.status === 'new' && !cancelConfirmOpen && (
            <button className="ot-cancel-btn" onClick={() => setCancelConfirmOpen(true)}>
              {copy.cancelOrder}
            </button>
          )}

          {/* Подтверждение отмены */}
          {order.status === 'new' && cancelConfirmOpen && (
            <div className="ot-cancel-confirm">
              <span>{copy.confirmCancel}</span>
              {cancel.failed && <p className="ot-error-text">{copy.connectionError}</p>}
              <div className="ot-cancel-actions">
                <button className="ot-btn-danger" disabled={cancel.busy} onClick={cancel.submit}>
                  {cancel.busy ? '...' : copy.yes}
                </button>
                <button className="ot-btn-secondary" disabled={cancel.busy} onClick={() => setCancelConfirmOpen(false)}>
                  {copy.no}
                </button>
              </div>
            </div>
          )}

          {/* Отзыв */}
          {isCompleted && !review.done && (
            <div className="ot-review">
              <span className="ot-review-title">{copy.rateOrder}</span>
              <div className="ot-stars">
                {[1, 2, 3, 4, 5].map(v => (
                  <button
                    key={v}
                    className={rating >= v ? 'is-on' : ''}
                    onClick={() => {
                      setRating(v)
                      buzz(5 + v * 2)
                    }}
                  >
                    <Icon name="star" size={28} />
                  </button>
                ))}
              </div>
              {rating > 0 && (
                <>
                  <div className="ot-tags">
                    {REVIEW_TAGS.map(tag => (
                      <button
                        key={tag}
                        className={selectedTags.includes(tag) ? 'is-selected' : ''}
                        onClick={() => toggleTag(tag)}
                      >
                        {getReviewTagLabel(tag, language)}
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder={copy.reviewPlaceholder}
                    maxLength={500}
                  />
                  {review.failed && <p className="ot-error-text">{copy.connectionError}</p>}
                  <button className="ot-btn-primary" disabled={review.busy} onClick={() => review.submit({ rating, comment, tags: selectedTags })}>
                    {review.busy ? copy.sendingReview : copy.submitReview}
                  </button>
                </>
              )}
            </div>
          )}

          {isCompleted && review.done && (
            <div className="ot-thanks">
              <Icon name="check" size={20} />
              <span>{copy.thanksReview}</span>
            </div>
          )}
        </div>

        {/* Единственная CTA кнопка внизу */}
        <Link href={menuHref} className="ot-cta">
          <Icon name="plus" size={18} />
          <span>{copy.orderAgain}</span>
        </Link>

        {order.dining_tables && <CallTrigger call={call} language={language} look="pill" className="ot-call" />}

        <p className="ot-hint">{copy.paymentHint}</p>
      </div>
      {order.dining_tables && <CallCard call={call} language={language} table={order.dining_tables.table_number} />}
    </main>
  )
}
