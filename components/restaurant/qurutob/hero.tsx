'use client'

import Image from 'next/image'
import { useRef, useState, type CSSProperties, type PointerEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { Icon } from '@/components/ui/icons'
import { buzz, type GuestMenu } from '@/components/restaurant/use-guest-menu'
import { CallTrigger } from '@/components/restaurant/waiter-call'
import { findLine, hasChoices, priceFrom, unitPrice } from '@/lib/restaurant/cart'
import type { PublicModifier, PublicProduct } from '@/lib/restaurant/types'
import { QURUTOB_COPY } from './copy'
import { PlateNumber } from './greeting'
import { Money } from './money'
import { Plate } from './plate'
import { Steam } from './steam'
import { Stepper } from './stepper'
import {
  bowlPhoto, bowlScale, garnishFor, guestsFor, nameWidth, onTable, photoKind, seatAngles, sizeGroup, sizeLabel, splitName, tinyPhoto,
} from './table'
import { usePorcelain } from './use-porcelain'

type Props = {
  guest: GuestMenu
  page: RefObject<HTMLElement | null>
  bowls: PublicProduct[]
  /** The opening is still playing: only the bowl in it is worth the connection. */
  opening: boolean
  /** Shown instead of a dish when every bowl is sold out or excluded by the guest. */
  empty: { title: string; text: string }
  onAdd: (product: PublicProduct, choice: PublicModifier[], from: Element | null) => void
  onOpen: (product: PublicProduct, choice: PublicModifier[], from: Element | null) => void
}

const vars = (values: Record<`--${string}`, string | number>) => values as CSSProperties
const wrap = (value: number, length: number) => ((value % length) + length) % length

/**
 * Where the ingredients hang around the bowl, in plate widths from its middle, on phones and on wide
 * screens: clear of the name and the buttons. The last two are close to the eye and out of focus.
 */
const PLACES = [
  { '--bx': -0.455, '--by': -0.185, '--wx': -0.245, '--wy': -0.46, '--size': 0.17, '--turn': '-14deg', '--depth': 1.1 },
  { '--bx': 0.455, '--by': -0.235, '--wx': 0.46, '--wy': -0.27, '--size': 0.14, '--turn': '12deg', '--depth': 1.3 },
  { '--bx': -0.12, '--by': -0.462, '--wx': -0.085, '--wy': -0.41, '--size': 0.1, '--turn': '24deg', '--depth': 0.8 },
  { '--bx': 0.17, '--by': -0.468, '--wx': 0.24, '--wy': -0.41, '--size': 0.085, '--turn': '-18deg', '--depth': 0.9 },
  { '--bx': 0.5, '--by': 0.24, '--wx': 0.5, '--wy': 0.3, '--size': 0.19, '--turn': '30deg', '--depth': 2.4, '--blur': '2.4px' },
  { '--bx': -0.5, '--by': 0.26, '--wx': -0.33, '--wy': 0.41, '--size': 0.25, '--turn': '-36deg', '--depth': 3, '--blur': '3.4px' },
] as const

/** The logo plate as a turning table: swipe it to change the dish, pick portions to set it for more guests. */
export function Hero({ guest, page, bowls, opening, empty, onAdd, onOpen }: Props) {
  const { copy, text } = guest
  const words = QURUTOB_COPY[guest.language]
  const scene = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; at: number; width: number; share: number } | null>(null)
  // Quarter turns since the start, so the plate always turns the way the guest moved it.
  const [turn, setTurn] = useState(0)
  const [chosenSize, setChosenSize] = useState<string | null>(null)

  const active = bowls.length ? wrap(turn, bowls.length) : 0
  const bowl: PublicProduct | undefined = bowls[active]
  const sizes = bowl ? sizeGroup(bowl)?.product_modifiers ?? [] : []
  const size = sizes.find((option) => option.name === chosenSize) ?? sizes[0]
  const choice = size ? [size] : []
  const guests = size ? guestsFor(size.name) : 0
  const seats = seatAngles(guests)
  const places = Math.max(0, ...sizes.map((option) => guestsFor(option.name)))
  const line = bowl && findLine(guest.cart, bowl, choice)
  const needsSheet = Boolean(bowl && hasChoices(bowl) && !size)

  const [main, rest] = splitName(bowl ? text.name(bowl) : empty.title)
  const { plateCanvas, clothCanvas, ready, wake } = usePorcelain(page)

  const bowlImage = () => scene.current?.querySelector('.qu-bowl.is-active img') ?? null

  /** How far a bowl is from the front of the table: 0 in front, 1 next, -1 previous. */
  function offset(index: number): number {
    const ahead = wrap(index - active, bowls.length)
    return ahead > bowls.length / 2 ? ahead - bowls.length : ahead
  }

  function turnBy(steps: number) {
    if (!steps) return
    setTurn((current) => current + steps)
    wake(1000)
    buzz(8)
  }

  function chooseSize(name: string) {
    setChosenSize(name)
    wake(800)
    buzz(Array.from({ length: guestsFor(name) * 2 - 1 }, (_, i) => (i % 2 ? 45 : 6)))
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (!bowl || event.button !== 0) return
    drag.current = { x: event.clientX, at: event.timeStamp, width: event.currentTarget.clientWidth * 0.55, share: 0 }
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || bowls.length < 2) return
    drag.current.share = Math.max(-1, Math.min(1, (event.clientX - drag.current.x) / drag.current.width))
    event.currentTarget.classList.add('is-dragging')
    event.currentTarget.style.setProperty('--drag', String(drag.current.share))
    wake(60)
  }

  function endDrag(event: PointerEvent<HTMLDivElement>) {
    const swipe = drag.current
    if (!swipe) return
    drag.current = null
    const element = event.currentTarget
    const quick = Math.abs(swipe.share) > 0.06 && event.timeStamp - swipe.at < 260
    const turned = event.type === 'pointerup' && (quick || Math.abs(swipe.share) > 0.28)
    // The new place and the end of the drag must reach the screen together, or the bowl jumps back first.
    flushSync(() => turned && turnBy(swipe.share < 0 ? 1 : -1))
    element.classList.remove('is-dragging')
    element.style.setProperty('--drag', '0')
    if (event.type === 'pointerup' && Math.abs(swipe.share) < 0.02 && bowl) onOpen(bowl, choice, bowlImage())
  }

  return (
    <section className="qu-hero" aria-labelledby="qu-dish-name">
      <canvas ref={clothCanvas} className={'qu-cloth' + (ready.cloth ? ' is-ready' : '')} aria-hidden="true" />
      <h2
        id="qu-dish-name"
        className={'qu-name' + (rest ? ' has-rest' : '')}
        key={bowl?.id ?? 'none'}
        style={vars({ '--wide': nameWidth(main) })}
      >
        <span>{main}</span>
        {rest && <small> {rest}</small>}
      </h2>

      <div
        className="qu-scene"
        ref={scene}
        style={vars({ '--turn': turn, '--drag': 0, '--bowl': bowlScale(guests) })}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        <div className="qu-table" aria-hidden="true">
          <span className="qu-table-side" />
          <div className="qu-table-top">
            <Plate className="qu-table-plate" />
            <span className="qu-table-light" />
          </div>
          <canvas ref={plateCanvas} className={'qu-porcelain' + (ready.plate ? ' is-ready' : '')} />
          <PlateNumber table={guest.table} />
        </div>
        {Array.from({ length: places }, (_, seat) => {
          const angle = seats[seat] ?? seats[seats.length - 1] ?? 180
          const place = onTable(0.79, angle)
          return (
            <span
              key={seat}
              className={'qu-seat' + (seat < guests ? ' is-set' : '') + (place.y < 0.02 ? ' is-far' : '')}
              style={vars({ '--x': place.x, '--y': place.y, '--s': place.scale, '--i': seat })}
              aria-hidden="true"
            >
              <Image src="/venues/qurutob/garnish/tea-bowl-empty.webp" alt="" width={300} height={232} unoptimized loading="eager" fetchPriority="low" />
              <Image className="qu-tea" src="/venues/qurutob/garnish/tea-bowl.webp" alt="" width={300} height={232} unoptimized loading="eager" fetchPriority="low" />
              <i />
            </span>
          )
        })}
        {bowls.map((product, index) => (
          <div
            key={product.id}
            className={'qu-bowl' + (index === active ? ' is-active' : '')}
            style={vars({ '--o': offset(index) })}
            aria-hidden="true"
          >
            <span className="qu-bowl-shadow" />
            {product.image_url && (
              // eslint-disable-next-line @next/next/no-img-element -- next/image cannot choose between two files made beforehand
              <img
                className={photoKind(product.image_url) === 'photo' ? 'is-photo' : undefined}
                {...(opening && index > 0 ? { src: tinyPhoto(product.image_url) } : bowlPhoto(product.image_url))}
                alt=""
                width={1040}
                height={770}
                draggable={false}
                decoding="async"
                fetchPriority={index === 0 ? 'high' : 'low'}
              />
            )}
          </div>
        ))}
        {bowl && <Steam className="qu-steam" />}
        <div className="qu-garnish" key={bowl?.id ?? 'none'} aria-hidden="true">
          {garnishFor(bowl?.slug ?? '').map((name, index) => (
            <span key={name} className="qu-bit" style={vars({ ...PLACES[index], '--i': index })}>
              <Image src={`/venues/qurutob/garnish/${name}.webp`} alt="" width={280} height={280} unoptimized loading="eager" fetchPriority="low" />
            </span>
          ))}
        </div>
        {bowl && (
          <button
            type="button"
            className="qu-about"
            aria-label={`${words.details}: ${text.name(bowl)}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={() => onOpen(bowl, choice, bowlImage())}
          >
            <Icon name="info" size={20} />
          </button>
        )}
        <span className="qu-call" onPointerDown={(event) => event.stopPropagation()}>
          <CallTrigger call={guest.call} language={guest.language} look="pill" />
        </span>
      </div>

      <p className="qu-story" key={`story-${bowl?.id}`}>{bowl ? text.description(bowl) : empty.text}</p>

      {bowl && (
        <div className="qu-pick">
          {bowls.length > 1 && (
            <div className="qu-kinds" role="group" aria-label={words.bowls}>
              {bowls.map((product, index) => (
                <button key={product.id} type="button" aria-pressed={index === active} onClick={() => turnBy(offset(index))}>
                  {product.image_url && <Image src={tinyPhoto(product.image_url)} alt="" width={180} height={134} unoptimized loading="eager" fetchPriority="low" />}
                  <span>{text.name(product)}</span>
                </button>
              ))}
            </div>
          )}

          {sizes.length > 0 && (
            <div className="qu-sizes" role="radiogroup" aria-labelledby="qu-sizes-name">
              <span id="qu-sizes-name">{words.portions}</span>
              <div>
                {sizes.map((option) => (
                  <label key={option.id}>
                    <input type="radio" name="qu-size" checked={option === size} onChange={() => chooseSize(option.name)} />
                    <span>{sizeLabel(option.name) === option.name ? text.option(option.name) : sizeLabel(option.name)}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="qu-buy">
            {line ? (
              <>
                <Stepper
                  label={text.name(bowl)}
                  count={line.quantity}
                  copy={copy}
                  onChange={(delta) => (delta > 0 ? onAdd(bowl, choice, bowlImage()) : guest.change(bowl, choice, delta))}
                />
                <strong><Money guest={guest} amount={unitPrice(bowl, choice) * line.quantity} /></strong>
              </>
            ) : (
              <button
                type="button"
                className="qu-buy-button"
                onClick={() => (needsSheet ? onOpen(bowl, choice, bowlImage()) : onAdd(bowl, choice, bowlImage()))}
              >
                <span>{needsSheet ? copy.choose : copy.add}</span>
                <strong key={size?.id}><Money guest={guest} from={needsSheet} amount={needsSheet ? priceFrom(bowl) : unitPrice(bowl, choice)} /></strong>
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
