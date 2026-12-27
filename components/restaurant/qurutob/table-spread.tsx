import Image from 'next/image'
import type { CSSProperties } from 'react'
import { photoKind, smallPhoto, spreadTable } from './table'

export type Served = { key: string; image: string | null | undefined; count: number }

/** The logo plate as the guest's own table, with the dishes of the order standing on it. */
export function TableSpread({ dishes, className }: { dishes: Served[]; className?: string }) {
  const places = spreadTable(dishes.length)
  return (
    <div className={'qu-spread' + (className ? ' ' + className : '')} aria-hidden="true">
      <Image className="qu-spread-plate" src="/venues/qurutob/porcelain.webp" alt="" width={1000} height={591} unoptimized loading="eager" />
      {places.map(({ x, y, size }, index) => {
        const { key, image, count } = dishes[index]
        const kind = photoKind(image ?? null)
        return (
          <span key={key} className={`qu-served is-${kind}`} style={{ '--x': x, '--y': y, '--size': size, '--i': index } as CSSProperties}>
            <Image src={kind === 'none' ? '/venues/qurutob/porcelain-top.webp' : smallPhoto(image!)} alt="" width={460} height={320} unoptimized loading="eager" />
            {count > 1 && <b>{count}</b>}
          </span>
        )
      })}
    </div>
  )
}
