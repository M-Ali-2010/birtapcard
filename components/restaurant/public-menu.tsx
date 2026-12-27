'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { Icon } from '@/components/ui/icons'
import OptionGroups from '@/components/restaurant/option-groups'
import { buzz, useGuestMenu } from '@/components/restaurant/use-guest-menu'
import { readAllergens } from '@/lib/restaurant/allergens'
import { findLine, hasChoices, initialChoice, linePrice, priceFrom, unitPrice, type CartLine } from '@/lib/restaurant/cart'
import {
  formatMenuItemCount,
  getMenuAllergenLabel,
  getMenuStatus,
} from '@/lib/restaurant/menu-language'
import { KNOWN_ALLERGENS, type PublicModifier, type PublicProduct, type PublicRestaurantMenu } from '@/lib/restaurant/types'

export default function RestaurantMenu({ menu }: { menu: PublicRestaurantMenu }) {
  const guest = useGuestMenu(menu)
  const {
    profile, copy, query, setQuery, allergens, visibleCategories, cart, lines, count, total, isOnline, busy, error,
    language: activeLanguage, removedLine: undoDeletedItem,
  } = guest
  const {
    price: menuPrice, name: productName, category: categoryName, description: productDescription, portion: productPortion,
  } = guest.text
  const { active: activeOrder, all: allOrders } = guest.orders

  const [selectedCategory, setSelectedCategory] = useState(menu.categories[0]?.id ?? '')
  const [generalNote, setGeneralNote] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [waiterDemoNoticeOpen, setWaiterDemoNoticeOpen] = useState(false)
  const [ordersSheetOpen, setOrdersSheetOpen] = useState(false)
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({})

  // Detail sheet state
  const [detailProduct, setDetailProduct] = useState<PublicProduct | null>(null)
  const [detailNote, setDetailNote] = useState('')
  const [detailChoice, setDetailChoice] = useState<PublicModifier[]>([])

  const cartButtonRef = useRef<HTMLButtonElement>(null)
  const cartDialogRef = useRef<HTMLElement>(null)
  const categoriesNavRef = useRef<HTMLElement>(null)

  // Accessibility & modal focus trap for cart
  useEffect(() => {
    if (!cartOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCartOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [cartOpen])

  // Category scroll spy with auto-scroll for nav buttons
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('.rm-category'))
    if (!sections.length || !('IntersectionObserver' in window)) return
    const observer = new IntersectionObserver(
      (entries) => {
        const firstVisible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (firstVisible) {
          const categoryId = firstVisible.target.id.replace('category-', '')
          setSelectedCategory(categoryId)
          // Auto-scroll the category button into view in the nav
          const navBtn = categoriesNavRef.current?.querySelector(`[data-category-id="${categoryId}"]`)
          if (navBtn) {
            navBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
          }
        }
      },
      { rootMargin: '-145px 0px -68% 0px' },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [visibleCategories])

  function openProductDetail(product: PublicProduct) {
    const choice = initialChoice(product)
    setDetailProduct(product)
    setDetailChoice(choice)
    setDetailNote(findLine(cart, product, choice)?.note ?? '')
  }

  const optionNames = (line: CartLine) => line.modifiers.map((modifier) => guest.text.option(modifier.name)).join(', ')

  /** Allergens in the guest's language; words the system does not know stay as the venue wrote them. */
  function allergenLabels(product: PublicProduct): string[] {
    const { known, other } = readAllergens(product.allergens)
    return [...known.map((id) => getMenuAllergenLabel(id, activeLanguage)), ...other]
  }

  return (
    <main
      lang={activeLanguage}
      className={'rm-page' + (profile.pageClass ? ' ' + profile.pageClass : '')}
    >
      {/* Офлайн баннер */}
      {!isOnline && (
        <div className="rm-offline-banner" role="alert">
          <Icon name="alert" size={16} />
          <span>{copy.offline}</span>
        </div>
      )}

      {/* Закреплённый баннер активного заказа (A1) */}
      {activeOrder && (
        <div className="rm-active-order-banner">
          <div className="rm-active-order-text">
            <span className="rm-live-pulse" />
            <span>
              {copy.order} №{activeOrder.orderNumber} · {getMenuStatus(activeOrder.status, activeLanguage)}
            </span>
          </div>
          <Link href={'/restaurant/order/' + activeOrder.token} className="rm-active-order-link">
            {copy.orderStatus} →
          </Link>
        </div>
      )}

      {/* Шапка меню */}
      <header className={'rm-head' + (profile.headClass ? ' ' + profile.headClass : '')}>
        {menu.restaurant.cover_url && (
          <div
            className="rm-cover"
            aria-hidden="true"
            style={{
              backgroundImage:
                'linear-gradient(180deg, rgba(14, 15, 17, .18), var(--bg)), url("' +
                menu.restaurant.cover_url +
                '")',
            }}
          />
        )}
        <div className="rm-head-main">
          <div className="rm-head-topline">
            <div className="rm-brand">
              {menu.restaurant.logo_url && !failedImages.logo ? (
                <Image
                  src={menu.restaurant.logo_url}
                  alt=""
                  width={48}
                  height={48}
                  unoptimized
                  onError={() => setFailedImages((img) => ({ ...img, logo: true }))}
                />
              ) : (
                <span className="rm-mark" aria-hidden="true">
                  {menu.restaurant.name.slice(0, 1)}
                </span>
              )}
              <span>{copy.menu} <i aria-hidden="true" /> {copy.table} {menu.table.table_number}</span>
            </div>
            {profile.languages.length > 1 && (
              <div className="rm-language-switch" role="group" aria-label={copy.language}>
                {profile.languages.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-label={option === 'uz' ? 'O‘zbekcha' : option === 'ru' ? 'Русский' : 'English'}
                    aria-pressed={activeLanguage === option}
                    title={option === 'uz' ? 'O‘zbekcha' : option === 'ru' ? 'Русский' : 'English'}
                    onClick={() => guest.chooseLanguage(option)}
                  >
                    {option === 'uz' ? 'O‘z' : option === 'ru' ? 'Рус' : 'Eng'}
                  </button>
                ))}
              </div>
            )}
          </div>
          <h1>{menu.restaurant.name}</h1>
          {menu.restaurant.description && (
            <p>
              {(activeLanguage !== 'ru' && profile.description[activeLanguage]) || menu.restaurant.description}
            </p>
          )}
          {menu.restaurant.address && (
            <div className="rm-address">
              <Icon name="branches" size={15} />
              <span>{menu.restaurant.address}</span>
            </div>
          )}

          {profile.waiterDemo && (
            <div className="rm-waiter-call">
              <button
                className="rm-waiter-call-button"
                type="button"
                onClick={() => setWaiterDemoNoticeOpen(true)}
                aria-expanded={waiterDemoNoticeOpen}
                aria-controls="waiter-demo-notice"
              >
                <Icon name="bell" size={17} />
                <span>{copy.callWaiter}</span>
              </button>
              {waiterDemoNoticeOpen && (
                <div className="rm-waiter-demo-notice" id="waiter-demo-notice" role="status" aria-live="polite">
                  <Icon name="info" size={16} />
                  <span>{copy.waiterDemoNotice}</span>
                  <button type="button" onClick={() => setWaiterDemoNoticeOpen(false)} aria-label={copy.close}>
                    <Icon name="close" size={15} />
                  </button>
                </div>
              )}
            </div>
          )}

          {allOrders.length > 0 && (
            <button
              className="rm-my-orders-btn"
              onClick={() => setOrdersSheetOpen(true)}
              aria-label={copy.myOrders}
            >
              <Icon name="clock" size={14} />
              <span>{copy.myOrders} ({allOrders.length})</span>
            </button>
          )}
        </div>
      </header>

      <div className="rm-content">
        {/* Поиск блюд */}
        <div className="rm-search">
          <Icon name="search" size={18} />
          <label className="sr-only" htmlFor="menu-search">{copy.search}</label>
          <input
            id="menu-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={copy.search}
            autoComplete="off"
          />
          {query && (
            <button
              className="rm-search-clear"
              onClick={() => setQuery('')}
              aria-label={copy.clearSearch}
            >
              <Icon name="close" size={16} />
            </button>
          )}
        </div>

        {/* Фильтр по аллергенам (A5): только если заведение их указало */}
        {allergens.available && <div className="rm-allergens-bar" aria-label={copy.allergens}>
          <span className="rm-allergens-title">{copy.allergens}</span>
          <div className="rm-allergens-scroll">
            {KNOWN_ALLERGENS.map((item) => {
              const active = allergens.selected.includes(item.id)
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`rm-allergen-chip ${active ? 'is-active' : ''}`}
                  onClick={() => allergens.toggle(item.id)}
                  aria-pressed={active}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{copy.allergensById[item.id]}</span>
                </button>
              )
            })}
          </div>
        </div>}

        {/* Навигация по категориям */}
        {visibleCategories.length > 0 && (
          <nav className="rm-categories" aria-label={copy.categories} ref={categoriesNavRef}>
            {visibleCategories.map((category) => (
              <button
                key={category.id}
                data-category-id={category.id}
                className={selectedCategory === category.id ? 'is-selected' : ''}
                aria-pressed={selectedCategory === category.id}
                onClick={(e) => {
                  setSelectedCategory(category.id)
                  // Scroll the category button into view in the nav
                  const btn = e.currentTarget
                  btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
                  // Scroll the category section into view
                  document
                    .getElementById('category-' + category.id)
                    ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                  buzz(5)
                }}
              >
                {categoryName(category)}
              </button>
            ))}
          </nav>
        )}

        {/* Список блюд по категориям */}
        <div className="rm-menu-list">
          {visibleCategories.map((category, categoryIndex) => (
            <section key={category.id} id={'category-' + category.id} className="rm-category">
              <div className="rm-category-heading">
                <h2>{categoryName(category)}</h2>
                {category.description && <p>{category.description}</p>}
              </div>
              <div className="rm-products">
                {category.menu_products.map((product, productIndex) => {
                  const line = findLine(cart, product, [])
                  return (
                  <article className="rm-product" key={product.id}>
                    <div
                      className="rm-product-clickable"
                      role="button"
                      tabIndex={0}
                      onClick={() => openProductDetail(product)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault()
                          openProductDetail(product)
                        }
                      }}
                      aria-label={productName(product)}
                    >
                      {product.image_url && !failedImages[product.id] ? (
                        <Image
                          className="rm-product-image"
                          src={product.image_url}
                          alt=""
                          width={640}
                          height={420}
                          sizes="(max-width: 760px) 112px, (max-width: 1100px) 45vw, 480px"
                          loading={categoryIndex === 0 && productIndex < 2 ? 'eager' : 'lazy'}
                          unoptimized
                          onError={() => setFailedImages((img) => ({ ...img, [product.id]: true }))}
                        />
                      ) : (
                        <div className="rm-product-placeholder" aria-hidden="true">
                          <Icon name="restaurants" size={26} />
                        </div>
                      )}
                    </div>

                    <div className="rm-product-info">
                      <div className="rm-product-top" onClick={() => openProductDetail(product)}>
                          <h3>{productName(product)}</h3>
                        <div className="rm-product-tags">
                          {product.is_popular && <span className="is-popular">{copy.popular}</span>}
                          {!product.is_popular && product.is_new && <span className="is-new">{copy.fresh}</span>}
                        </div>
                      </div>

                      {productDescription(product) && (
                        <p className="rm-product-desc" onClick={() => openProductDetail(product)}>
                          {productDescription(product)}
                        </p>
                      )}

                      <div className="rm-product-meta">
                        {[
                          productPortion(product),
                          product.preparation_minutes ? `${product.preparation_minutes} ${activeLanguage === 'en' ? 'min' : activeLanguage === 'uz' ? 'daq' : 'мин'}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>

                      {product.allergens?.length > 0 && (
                        <div className="rm-card-allergens">
                          {allergenLabels(product).map((label) => (
                            <span key={label} className="rm-card-allergen-tag">{label}</span>
                          ))}
                        </div>
                      )}
                      {allergens.selected.length > 0 && !product.allergens?.length && (
                        <p className="rm-product-meta">{copy.allergensUnknown}</p>
                      )}

                      <div className="rm-product-bottom">
                        <strong>{hasChoices(product) ? guest.text.priceFrom(priceFrom(product)) : menuPrice(product.price_uzs)}</strong>
                        {hasChoices(product) ? (
                          <button className="rm-add" onClick={() => openProductDetail(product)}>
                            <span>{copy.choose}</span>
                          </button>
                        ) : line ? (
                          <div
                            className="rm-stepper"
                            aria-label={`${productName(product)}, ${line.quantity}`}
                          >
                            <button
                              aria-label={`${copy.remove} ${productName(product)}`}
                              onClick={() => guest.change(product, [], -1)}
                            >
                              <Icon name="minus" size={15} />
                            </button>
                            <span aria-live="polite">{line.quantity}</span>
                            <button
                              aria-label={`${copy.add} ${productName(product)}`}
                              onClick={() => guest.change(product, [], 1)}
                            >
                              <Icon name="plus" size={15} />
                            </button>
                          </div>
                        ) : (
                          <button
                            className="rm-add"
                            onClick={() => guest.change(product, [], 1)}
                          >
                            <Icon name="plus" size={15} />
                            <span>{copy.add}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                  )
                })}
              </div>
            </section>
          ))}

          {!visibleCategories.length && (
            <div className="rm-empty" role="status">
              <Icon name="search" size={24} />
              <strong>{query || allergens.selected.length ? copy.noResults : copy.emptyMenu}</strong>
              <span>
                {query || allergens.selected.length
                  ? copy.trySearch
                  : copy.noDishes}
              </span>
              {(query || allergens.selected.length > 0) && (
                <button
                  className="rm-reset-btn"
                  onClick={() => {
                    setQuery('')
                    allergens.reset()
                  }}
                >
                  {copy.resetFilters}
                </button>
              )}
            </div>
          )}
        </div>

        {/* Дисклеймер об аллергенах */}
        <div className="rm-disclaimer">
          <Icon name="alert" size={15} />
          <span>{copy.allergenNotice}</span>
        </div>

        <footer className="rm-footer">
          <span>BirTapCard Restaurant Service</span>
          <small>{copy.quickOrder}</small>
        </footer>
      </div>

      {/* Всплывающий тост отмены удаления позиции */}
      {undoDeletedItem && (
        <div className="rm-undo-toast" role="status">
          <span>{copy.removed}: {productName(undoDeletedItem.product)}</span>
          <button onClick={guest.restoreRemoved}>{copy.undo}</button>
        </div>
      )}

      {/* Плавающая кнопка корзины */}
      {count > 0 && (
        <button
          className="rm-cart-bar"
          ref={cartButtonRef}
          onClick={() => setCartOpen(true)}
          aria-label={`${copy.openOrder}, ${formatMenuItemCount(count, activeLanguage)}, ${menuPrice(total)}`}
        >
          <span className="rm-cart-count">{count}</span>
          <span className="rm-cart-bar-label">{copy.openOrder}</span>
          <strong>{menuPrice(total)}</strong>
          <Icon name="chevronRight" size={18} />
        </button>
      )}

      {/* Шторка корзины (A6) */}
      {cartOpen && (
        <div
          className="rm-overlay"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setCartOpen(false)
          }}
        >
          <section
            className="rm-cart"
            ref={cartDialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="cart-title"
          >
            <div className="rm-cart-grip" aria-hidden="true" />
            <div className="rm-cart-head">
              <div>
                <h2 id="cart-title">{copy.cartTitle}</h2>
                <p>
                  {copy.table} <strong>{menu.table.table_number}</strong> · {formatMenuItemCount(count, activeLanguage)}
                </p>
              </div>
              <div className="rm-cart-head-actions">
                {lines.length > 0 && (
                  <button
                    className="rm-cart-clear-btn"
                    onClick={guest.clearCart}
                    title={copy.clearCart}
                  >
                    {copy.clear}
                  </button>
                )}
                <button
                  className="rm-cart-close"
                  aria-label={copy.closeCart}
                  onClick={() => setCartOpen(false)}
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
            </div>

            <div className="rm-cart-lines">
              {!lines.length && (
                <div className="rm-cart-empty">
                  <Icon name="restaurants" size={26} />
                  <span>{copy.cartEmpty}</span>
                  <button onClick={() => setCartOpen(false)}>{copy.backToMenu}</button>
                </div>
              )}
              {lines.map((line) => (
                <div className="rm-cart-line" key={line.key}>
                  <div className="rm-cart-line-main">
                    <strong>{productName(line.product)}</strong>
                    {line.modifiers.length > 0 && <span className="rm-cart-line-options">{optionNames(line)}</span>}
                    <small>{menuPrice(unitPrice(line.product, line.modifiers))} {copy.each}</small>
                    {line.note && <span className="rm-cart-line-note">«{line.note}»</span>}
                  </div>
                  <div className="rm-cart-line-end">
                    <div className="rm-stepper">
                      <button
                        aria-label={`${copy.remove} ${productName(line.product)}`}
                        onClick={() => guest.change(line.product, line.modifiers, -1)}
                      >
                        <Icon name="minus" size={14} />
                      </button>
                      <span aria-live="polite">{line.quantity}</span>
                      <button
                        aria-label={`${copy.add} ${productName(line.product)}`}
                        onClick={() => guest.change(line.product, line.modifiers, 1)}
                      >
                        <Icon name="plus" size={14} />
                      </button>
                    </div>
                    <strong>{menuPrice(linePrice(line))}</strong>
                  </div>
                </div>
              ))}
            </div>

            {lines.length > 0 && (
              <>
                <label className="rm-note">
                  <span>{copy.orderNote}</span>
                  <textarea
                    value={generalNote}
                    onChange={(event) => setGeneralNote(event.target.value)}
                    maxLength={1000}
                    placeholder={copy.orderNotePlaceholder}
                  />
                </label>

                {error && (
                  <div className="rm-error-box" role="alert">
                    <p>{error}</p>
                    <button className="rm-retry-btn" onClick={() => guest.submit(generalNote)}>
                      {copy.retry}
                    </button>
                  </div>
                )}

                <div className="rm-cart-table-badge">
                  <span>{copy.orderSentTo}</span>
                  <strong>{copy.table} {menu.table.table_number}</strong>
                </div>

                <div className="rm-cart-total">
                  <span>{copy.total}</span>
                  <strong>{menuPrice(total)}</strong>
                </div>

                <button
                  className="rm-submit"
                  disabled={busy || !lines.length || !isOnline}
                  onClick={() => guest.submit(generalNote)}
                >
                  {busy ? (
                    <>
                      <span className="rm-spinner" aria-hidden="true" />
                      {copy.sending}
                    </>
                  ) : (
                    copy.sendOrder
                  )}
                </button>
                <p className="rm-payment-note">{copy.paymentNote}</p>
              </>
            )}
          </section>
        </div>
      )}

      {/* Шторка подробной информации о блюде (A4) */}
      {detailProduct && (
        <div
          className="rm-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setDetailProduct(null)
          }}
        >
          <div className="rm-sheet rm-dish-detail-sheet" role="dialog" aria-modal="true">
            <div className="rm-sheet-grip" />
            <button
              className="rm-sheet-close"
              onClick={() => setDetailProduct(null)}
              aria-label={copy.close}
            >
              <Icon name="close" size={20} />
            </button>

            {detailProduct.image_url && (
              <div className="rm-detail-image-box">
                <Image
                  src={detailProduct.image_url}
                  alt={productName(detailProduct)}
                  width={640}
                  height={400}
                  unoptimized
                  className="rm-detail-image"
                />
              </div>
            )}

            <div className="rm-detail-body">
              <div className="rm-detail-header">
                <h2>{productName(detailProduct)}</h2>
                <strong className="rm-detail-price">{menuPrice(unitPrice(detailProduct, detailChoice))}</strong>
              </div>

              <div className="rm-detail-meta">
                {detailProduct.portion && <span>{copy.portion}: {productPortion(detailProduct)}</span>}
                {detailProduct.preparation_minutes && (
                  <span>{copy.preparation}: ~{detailProduct.preparation_minutes} {activeLanguage === 'en' ? 'min' : activeLanguage === 'uz' ? 'daq' : 'мин'}</span>
                )}
              </div>

              {productDescription(detailProduct) && (
                <p className="rm-detail-desc">{productDescription(detailProduct)}</p>
              )}

              {detailProduct.ingredients && (
                <div className="rm-detail-section">
                  <h4>{copy.ingredients}:</h4>
                  <p>{detailProduct.ingredients}</p>
                </div>
              )}

              {detailProduct.allergens && detailProduct.allergens.length > 0 && (
                <div className="rm-detail-section">
                  <h4>{copy.containsAllergens}:</h4>
                  <div className="rm-allergens-tags">
                    {allergenLabels(detailProduct).map((label) => (
                      <span key={label} className="rm-allergen-tag">{label}</span>
                    ))}
                  </div>
                </div>
              )}

              <OptionGroups
                product={detailProduct}
                chosen={detailChoice}
                onChange={setDetailChoice}
                optionName={guest.text.option}
                optionPrice={(option, single) =>
                  single ? menuPrice(unitPrice(detailProduct, [option])) : option.price_delta_uzs ? `+${menuPrice(option.price_delta_uzs)}` : null}
              />

              <div className="rm-detail-note-box">
                <label htmlFor="dish-note">{copy.dishNote}:</label>
                <input
                  id="dish-note"
                  value={detailNote}
                  onChange={(e) => setDetailNote(e.target.value)}
                  placeholder={copy.dishNotePlaceholder}
                  maxLength={240}
                />
              </div>

              <div className="rm-detail-actions">
                <button
                  className="rm-detail-add-btn"
                  onClick={() => {
                    guest.change(detailProduct, detailChoice, 1, detailNote)
                    setDetailProduct(null)
                  }}
                >
                  <Icon name="plus" size={17} />
                  <span>{copy.addAtPrice} · {menuPrice(unitPrice(detailProduct, detailChoice))}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Шторка «Мои заказы» (A2) */}
      {ordersSheetOpen && (
        <div
          className="rm-overlay"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setOrdersSheetOpen(false)
          }}
        >
          <div className="rm-sheet rm-orders-sheet" role="dialog" aria-modal="true">
            <div className="rm-sheet-grip" />
            <div className="rm-sheet-head">
              <h2>{copy.myOrdersTitle}</h2>
              <button
                className="rm-sheet-close"
                onClick={() => setOrdersSheetOpen(false)}
                aria-label={copy.close}
              >
                <Icon name="close" size={20} />
              </button>
            </div>

            <div className="rm-orders-list">
              {allOrders.map((ord) => (
                <article key={ord.token} className="rm-order-history-card">
                  <div className="rm-order-history-top">
                    <strong>{copy.order} №{ord.orderNumber}</strong>
                    <span className={`rt-status rt-status-${ord.status}`}>
                      {getMenuStatus(ord.status, activeLanguage)}
                    </span>
                  </div>
                  <div className="rm-order-history-info">
                    <span>{menuPrice(ord.totalUzs)}</span>
                    <time>{new Date(ord.createdAt).toLocaleTimeString(activeLanguage === 'uz' ? 'uz-UZ' : activeLanguage === 'ru' ? 'ru-RU' : 'en-GB', { hour: '2-digit', minute: '2-digit' })}</time>
                  </div>
                  <Link
                    href={`/restaurant/order/${ord.token}`}
                    className="rm-order-history-link"
                    onClick={() => setOrdersSheetOpen(false)}
                  >
                    {copy.openOrderDetails} →
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
