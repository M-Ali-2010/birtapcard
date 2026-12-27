'use client'

import { useOrderTracking } from '@/components/restaurant/use-order-tracking'
import { MENU_COPY } from '@/lib/restaurant/menu-language'
import { QurutobOrderView } from './order-view'
import { Splash } from './splash'

export default function QurutobOrderPage({ token }: { token: string }) {
  const { order, language, loading, failure, retry, menuHref, cancel, review, call } = useOrderTracking(token)
  if (order) return <QurutobOrderView {...{ order, language, menuHref, cancel, review, call }} />
  if (loading) return <Splash />

  const copy = MENU_COPY[language]
  return (
    <Splash>
      <h1>{failure === 'not-found' ? copy.orderNotFound : copy.connectionError}</h1>
      {failure === 'not-found' && <p>{copy.checkLink}</p>}
      <button type="button" className="qu-choose" onClick={retry}>{copy.retryOrder}</button>
    </Splash>
  )
}
