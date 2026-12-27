'use client'

import Image from 'next/image'
import { useState } from 'react'
import { Icon } from '@/components/ui/icons'
import type { GuestMenu } from '@/components/restaurant/use-guest-menu'
import { readAllergens } from '@/lib/restaurant/allergens'
import { findLine, hasChoices, priceFrom, unitPrice } from '@/lib/restaurant/cart'
import { getMenuAllergenLabel } from '@/lib/restaurant/menu-language'
import type { PublicModifier, PublicProduct } from '@/lib/restaurant/types'
import { Money } from './money'
import { Stepper } from './stepper'
import { photoKind, sizeGroup, smallPhoto } from './table'

/** Sizes are listed in the row itself while they fit; longer lists open the dish sheet. */
const SIZES_IN_ROW = 3

export type DishActions = {
  onAdd: (product: PublicProduct, choice: PublicModifier[], from: Element | null) => void
  onOpen: (product: PublicProduct, choice: PublicModifier[], from: Element | null) => void
}

type Props = DishActions & { guest: GuestMenu; product: PublicProduct }

/** One dish on the table: the plate itself, and beside it a porcelain card cut on the slant of the printed menu. */
export function DishRow({ guest, product, onAdd, onOpen }: Props) {
  const { copy, text } = guest
  const [broken, setBroken] = useState(false)
  const kind = broken ? 'none' : photoKind(product.image_url)
  const photoId = `qu-photo-${product.id}`
  const photo = () => document.getElementById(photoId)
  const { known, other } = readAllergens(product.allergens)

  return (
    <li className="qu-dish">
      <span className={`qu-photo is-${kind}`}>
        {kind === 'none' ? (
          <Image id={photoId} src="/venues/qurutob/plate.svg" alt="" width={200} height={200} unoptimized />
        ) : (
          <Image
            id={photoId}
            src={smallPhoto(product.image_url!)}
            alt=""
            width={460}
            height={320}
            unoptimized
            fetchPriority="low"
            onError={() => setBroken(true)}
          />
        )}
      </span>
      <div className="qu-dish-text">
        <h3>
          <button type="button" onClick={() => onOpen(product, [], photo())}>{text.name(product)}</button>
        </h3>
        {text.description(product) && <p>{text.description(product)}</p>}
        {(known.length > 0 || other.length > 0) && guest.allergens.selected.length > 0 && (
          <p className="qu-contains">{copy.containsAllergens}: {[...known.map((id) => getMenuAllergenLabel(id, guest.language)), ...other].join(', ')}</p>
        )}
        {guest.allergens.selected.length > 0 && !known.length && !other.length && <p className="qu-contains">{copy.allergensUnknown}</p>}
        <Prices guest={guest} product={product} onAdd={(choice) => onAdd(product, choice, photo())} onOpen={() => onOpen(product, [], photo())} />
      </div>
    </li>
  )
}

/** A dish the venue has no photo of yet, as a line of a price list. */
export function DishLine({ guest, product, onAdd, onOpen }: Props) {
  const { text } = guest
  return (
    <li className="qu-line">
      <h3>
        <button type="button" onClick={() => onOpen(product, [], null)}>{text.name(product)}</button>
      </h3>
      {text.description(product) && <p>{text.description(product)}</p>}
      <Prices guest={guest} product={product} onAdd={(choice) => onAdd(product, choice, null)} onOpen={() => onOpen(product, [], null)} />
    </li>
  )
}

function Prices({ guest, product, onAdd, onOpen }: {
  guest: GuestMenu
  product: PublicProduct
  onAdd: (choice: PublicModifier[]) => void
  onOpen: () => void
}) {
  const { copy, text } = guest
  const sizes = sizeGroup(product)?.product_modifiers ?? []

  if (hasChoices(product) && (!sizes.length || sizes.length > SIZES_IN_ROW)) {
    return (
      <div className="qu-price">
        <strong><Money guest={guest} from amount={priceFrom(product)} /></strong>
        <button type="button" className="qu-choose" onClick={onOpen}>{copy.choose}</button>
      </div>
    )
  }

  const options = sizes.length ? sizes.map((size) => ({ label: text.option(size.name), choice: [size] })) : [{ label: text.portion(product), choice: [] }]
  return options.map(({ label, choice }) => {
    const line = findLine(guest.cart, product, choice)
    const name = label ? `${text.name(product)}, ${label}` : text.name(product)
    return (
      <div className="qu-price" key={label ?? ''}>
        <strong>
          {label && <small>{label}</small>}
          <Money guest={guest} amount={unitPrice(product, choice)} />
        </strong>
        {line ? (
          <Stepper label={name} count={line.quantity} copy={copy} onChange={(delta) => (delta > 0 ? onAdd(choice) : guest.change(product, choice, delta))} />
        ) : (
          <button type="button" className="qu-add" aria-label={`${copy.add}: ${name}`} onClick={() => onAdd(choice)}>
            <Icon name="plus" size={20} />
          </button>
        )}
      </div>
    )
  })
}
