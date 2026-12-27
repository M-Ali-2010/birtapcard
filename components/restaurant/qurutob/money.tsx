import type { GuestMenu } from '@/components/restaurant/use-guest-menu'

/** "70 000 so‘m" or "from 70 000 UZS" with the number large and the words around it small. */
export function Money({ amount, guest, from = false }: { amount: number; guest: GuestMenu; from?: boolean }) {
  const written = from ? guest.text.priceFrom(amount) : guest.text.price(amount)
  const [, before, number, after] = /^(\D*?)\s*(\d[\d\s,.]*\d|\d)\s*(\D*)$/u.exec(written) ?? [null, '', written, '']
  return (
    <span className="qu-money">
      {before && <span className="qu-money-from">{before} </span>}
      {number}
      {after && <span> {after}</span>}
    </span>
  )
}
