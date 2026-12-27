'use client'

import { useParams } from 'next/navigation'
import { preload } from 'react-dom'
import { Greeting, PlateNumber } from '@/components/restaurant/qurutob/greeting'
import { Splash } from '@/components/restaurant/qurutob/splash'
import { bowlPhoto } from '@/components/restaurant/qurutob/table'
import { getVenueProfile } from '@/lib/restaurant/venue-profiles'

/** What the guest sees the moment they touch the card: the same plate, with the number of their table. */
export default function QurutobLoading() {
  const { number } = useParams<{ number: string }>()
  const table = decodeURIComponent(number)
  // The dish that lands on the plate first. Asking for it now saves the wait for the menu itself.
  const { src, srcSet, sizes } = bowlPhoto('/venues/qurutob/qurutob-meat.webp')
  preload(src, { as: 'image', fetchPriority: 'high', imageSrcSet: srcSet, imageSizes: sizes })
  // What the lit plate and the cloth are made of, so the scene is ready as soon as the script is.
  for (const picture of ['plate.svg', 'girih-height.webp']) preload(`/venues/qurutob/${picture}`, { as: 'image' })
  return <Splash onPlate={<PlateNumber table={table} />} below={<Greeting table={table} language={getVenueProfile('qurutob').defaultLanguage} />} />
}
