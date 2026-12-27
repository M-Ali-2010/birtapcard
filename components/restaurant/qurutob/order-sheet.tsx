'use client'

import { useState } from 'react'
import type { GuestMenu } from '@/components/restaurant/use-guest-menu'
import { linePrice } from '@/lib/restaurant/cart'
import { formatMenuItemCount } from '@/lib/restaurant/menu-language'
import { Money } from './money'
import { Sheet, SheetButton } from './sheet'
import { Stepper } from './stepper'
import { TableSpread } from './table-spread'

export function OrderSheet({ guest, onClose }: { guest: GuestMenu; onClose: () => void }) {
  const { copy, text, lines, total, busy, error, isOnline } = guest
  const [note, setNote] = useState('')

  return (
    <Sheet className="qu-sheet--order" labelledBy="qu-order-title" closeLabel={copy.closeCart} onClose={onClose}>
      <header className="qu-order-head">
        <h2 id="qu-order-title">{copy.cartTitle}</h2>
        <p>
          {copy.table} {guest.table}
          {lines.length > 0 && <span>{formatMenuItemCount(guest.count, guest.language)}</span>}
        </p>
        <TableSpread dishes={lines.map((line) => ({ key: line.key, image: line.product.image_url, count: line.quantity }))} />
      </header>
      {lines.length === 0 ? (
        <div className="qu-empty">
          <p>{copy.cartEmpty}</p>
          <SheetButton className="qu-choose">{copy.backToMenu}</SheetButton>
        </div>
      ) : (
        <>
          <div className="qu-sheet-body">
            <ul className="qu-order-lines">
              {lines.map((line) => (
                <li key={line.key}>
                  <div className="qu-order-text">
                    <strong>{text.name(line.product)}</strong>
                    {line.modifiers.length > 0 && <span>{line.modifiers.map((option) => text.option(option.name)).join(', ')}</span>}
                    {line.note && <em>{line.note}</em>}
                  </div>
                  <Stepper
                    label={text.name(line.product)}
                    count={line.quantity}
                    copy={copy}
                    onChange={(delta) => guest.change(line.product, line.modifiers, delta)}
                  />
                  <b><Money guest={guest} amount={linePrice(line)} /></b>
                </li>
              ))}
            </ul>
            <button type="button" className="qu-link" onClick={guest.clearCart}>{copy.clearCart}</button>
            <label className="qu-field">
              <span>{copy.orderNote}</span>
              <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder={copy.orderNotePlaceholder} maxLength={1000} rows={2} />
            </label>
          </div>
          <div className="qu-sheet-foot">
            {error && <p className="qu-error" role="alert">{error}</p>}
            {!isOnline && <p className="qu-error" role="alert">{copy.offline}</p>}
            <button type="button" className="qu-buy-button" disabled={busy || !isOnline} onClick={() => guest.submit(note)}>
              <span>{busy ? copy.sending : error ? copy.retry : copy.sendOrder}</span>
              <strong><Money guest={guest} amount={total} /></strong>
            </button>
            <p className="qu-hint">{copy.paymentNote}</p>
          </div>
        </>
      )}
    </Sheet>
  )
}
