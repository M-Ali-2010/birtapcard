import Image from 'next/image'
import type { CSSProperties } from 'react'

/** A few things left on the cloth beside a course's name. Which ones is only a matter of the course's place. */
const SETS = [
  [['tomato-1', 74, 52, 6, '-10deg'], ['basil-1', 82, 0, 52, '16deg'], ['onion-1', 46, 6, -4, '0deg']],
  [['chili-1', 112, 14, 4, '-8deg'], ['tomato-2', 52, 0, 48, '14deg'], ['leaf-1', 62, 52, 56, '34deg']],
  [['basil-2', 86, 40, 2, '-20deg'], ['chili-green', 104, 4, 56, '6deg']],
  [['onion-1', 66, 54, 8, '18deg'], ['leaf-3', 58, 8, 30, '-24deg'], ['tomato-2', 40, 40, 66, '0deg']],
] as const

export function Scatter({ index }: { index: number }) {
  return (
    <span className="qu-scatter" aria-hidden="true">
      {SETS[index % SETS.length].map(([name, size, x, y, turn]) => (
        <Image
          key={name}
          src={`/venues/qurutob/garnish/${name}.webp`}
          alt=""
          width={260}
          height={260}
          unoptimized
          style={{ '--size': size, '--x': x, '--y': y, '--turn': turn } as CSSProperties}
        />
      ))}
    </span>
  )
}
