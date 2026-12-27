import Image from 'next/image'
import { PLATE } from './plate-geometry'

const COBALT = '#3F57C6'
const PERIWINKLE = '#97A9E6'
const PORCELAIN = '#F4F6FC'
const CORAL = '#DD6A5C'
const APRICOT = '#EFA24A'
const LEAF = '#4F7D45'

export const PLATE_RINGS = ['rim', 'wave', 'leaves', 'heart'] as const
export type PlateRingName = (typeof PLATE_RINGS)[number]

const RINGS: Record<PlateRingName, React.ReactNode> = {
  rim: (
    <>
      <circle r="100" fill={PORCELAIN} />
      <path d={PLATE.rim} stroke={COBALT} strokeWidth="3.5" strokeLinecap="round" />
    </>
  ),
  wave: (
    <>
      <circle r="89.8" fill={PERIWINKLE} stroke={COBALT} strokeWidth=".8" />
      <path d={PLATE.wave} fill="#E4EBFC" fillRule="evenodd" stroke={COBALT} strokeWidth=".75" />
      <path d={PLATE.waveCentre} stroke="#FCE6E3" strokeWidth="5" />
      <path d={PLATE.waveDots} fill={CORAL} />
    </>
  ),
  leaves: (
    <>
      <circle r="66" fill="#FBE2C8" stroke={COBALT} strokeWidth=".7" />
      <path d={PLATE.band} fill={APRICOT} />
      <circle r="61" stroke="#F6C9C2" strokeWidth="2" />
      <circle r="59.6" fill={PORCELAIN} stroke={COBALT} strokeWidth=".8" />
      <path d={PLATE.leaves} fill="#EDF3E8" stroke={LEAF} strokeWidth="1.5" strokeLinejoin="round" />
      <path d={PLATE.raysCoral} fill={CORAL} />
      <path d={PLATE.raysApricot} fill={APRICOT} />
    </>
  ),
  heart: (
    <>
      <circle r="29" fill={PORCELAIN} stroke={PERIWINKLE} strokeWidth="4.4" />
      <path d={PLATE.petals} fill={APRICOT} />
      <path d={PLATE.buds} fill={CORAL} />
      <circle r="2.7" fill={APRICOT} />
    </>
  ),
}

/**
 * The plate from the logo. Each ring is a picture of its own, so they can turn separately.
 * For a small still emblem use /venues/qurutob/plate.svg instead.
 */
export function Plate({ className }: { className?: string }) {
  return (
    <span className={'qu-rings' + (className ? ' ' + className : '')} aria-hidden="true">
      {PLATE_RINGS.map((ring) => (
        <svg key={ring} className={`qu-ring qu-ring--${ring}`} viewBox="-100 -100 200 200" fill="none">
          {RINGS[ring]}
        </svg>
      ))}
    </span>
  )
}

/** The same plate being painted: finished rings in colour, the rest still white porcelain. */
export function PlateInProgress({ painted, className }: { painted: number; className?: string }) {
  const still = (look: string, ring?: PlateRingName) => (
    <Image
      key={look + (ring ?? '')}
      className={`qu-glaze ${look}${ring ? ` is-${ring}` : ''}`}
      src={ring ? '/venues/qurutob/porcelain-top.webp' : '/venues/qurutob/porcelain-white.webp'}
      alt=""
      width={760}
      height={760}
      unoptimized
      loading="eager"
    />
  )
  return (
    <span className={'qu-glazed' + (className ? ' ' + className : '')} aria-hidden="true">
      {still('is-bare')}
      {PLATE_RINGS.slice(0, painted).map((ring) => still('is-painted', ring))}
      {painted < PLATE_RINGS.length && still('is-next', PLATE_RINGS[painted])}
    </span>
  )
}
