'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import OptionGroups from '@/components/restaurant/option-groups'
import type { GuestMenu } from '@/components/restaurant/use-guest-menu'
import { readAllergens } from '@/lib/restaurant/allergens'
import { findLine, initialChoice, unitPrice } from '@/lib/restaurant/cart'
import { getMenuAllergenLabel } from '@/lib/restaurant/menu-language'
import type { PublicModifier, PublicProduct } from '@/lib/restaurant/types'
import { Money } from './money'
import { Sheet, SheetButton } from './sheet'
import { Steam } from './steam'
import { photoKind, smallPhoto } from './table'

export function DishSheet({ guest, product, choice, from, hot, onAdd, onClose }: {
  guest: GuestMenu
  /** Served steaming. */
  hot: boolean
  product: PublicProduct
  choice: PublicModifier[]
  from: DOMRect | null
  onAdd: (choice: PublicModifier[], note: string, from: Element | null) => void
  onClose: () => void
}) {
  const { copy, text } = guest
  const [chosen, setChosen] = useState(choice.length ? choice : initialChoice(product))
  const [note, setNote] = useState(() => findLine(guest.cart, product, chosen)?.note ?? '')
  const photo = useRef<HTMLImageElement>(null)
  const kind = photoKind(product.image_url)
  const { known, other } = readAllergens(product.allergens)
  const allergens = [...known.map((id) => getMenuAllergenLabel(id, guest.language)), ...other]

  return (
    <Sheet className="qu-sheet--dish" labelledBy="qu-sheet-name" closeLabel={copy.close} onClose={onClose} photo={photo} from={from}>
      <div className={`qu-sheet-photo is-${kind}`}>
        {kind === 'none'
          ? <Image src="/venues/qurutob/plate.svg" alt="" width={200} height={200} unoptimized />
          : (
            <Image
              ref={photo}
              src={product.image_url!}
              alt=""
              width={980}
              height={660}
              unoptimized
              loading="eager"
              // The small picture from the list is already here; it holds the place until the sharp one arrives.
              style={kind === 'whole' ? { backgroundImage: `url(${smallPhoto(product.image_url!)})` } : undefined}
              onLoad={(event) => { event.currentTarget.style.backgroundImage = 'none' }}
            />
          )}
        {kind === 'whole' && hot && <Steam className="qu-steam" />}
      </div>
      <div className="qu-sheet-body">
        <h2 id="qu-sheet-name">{text.name(product)}</h2>
        {text.description(product) && <p className="qu-sheet-about">{text.description(product)}</p>}
        {product.ingredients && <p className="qu-sheet-about">{product.ingredients}</p>}
        <dl>
          {product.portion && <div><dt>{copy.portion}</dt><dd>{text.portion(product)}</dd></div>}
          <div>
            <dt>{copy.containsAllergens}</dt>
            <dd>{allergens.length ? allergens.join(', ') : copy.allergensUnknown}</dd>
          </div>
        </dl>
        <OptionGroups
          product={product}
          chosen={chosen}
          onChange={setChosen}
          optionName={text.option}
          optionPrice={(option, single) =>
            single ? text.price(unitPrice(product, [option])) : option.price_delta_uzs ? `+${text.price(option.price_delta_uzs)}` : null}
        />
        <label className="qu-field">
          <span>{copy.dishNote}</span>
          <input value={note} onChange={(event) => setNote(event.target.value)} placeholder={copy.dishNotePlaceholder} maxLength={240} />
        </label>
      </div>
      <div className="qu-sheet-foot">
        <SheetButton className="qu-buy-button" onClick={() => onAdd(chosen, note, photo.current)}>
          <span>{copy.addAtPrice}</span>
          <strong><Money guest={guest} amount={unitPrice(product, chosen)} /></strong>
        </SheetButton>
      </div>
    </Sheet>
  )
}
