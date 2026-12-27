'use client'

import { useEffect, useRef, useState } from 'react'
import { findNewOrders } from '@/lib/restaurant/new-orders'
import type { RestaurantOrderRow } from '@/lib/restaurant/types'

/** Two rising notes made on the spot: no file to load, so it works on a weak connection. */
function chime(audio: AudioContext) {
  ;[784, 1175].forEach((frequency, index) => {
    const start = audio.currentTime + index * 0.18
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.0001, start)
    volume.gain.exponentialRampToValueAtTime(0.5, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, start + 0.5)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 0.55)
  })
}

/** Announces new orders with a vibration and, once staff switch it on, a sound. */
export default function NewOrderAlert({ orders, hasLoaded }: { orders: RestaurantOrderRow[]; hasLoaded: boolean }) {
  const seen = useRef<Set<string> | null>(null)
  const audio = useRef<AudioContext | null>(null)
  const [soundOn, setSoundOn] = useState(false)

  useEffect(() => {
    if (!hasLoaded) return
    const arrived = findNewOrders(seen.current, orders)
    seen.current = new Set([...(seen.current ?? []), ...orders.map((order) => order.id)])
    if (!arrived.length) return
    try {
      navigator.vibrate?.([30, 80, 30])
    } catch {
      // No vibration on this device.
    }
    if (audio.current?.state === 'running') chime(audio.current)
  }, [orders, hasLoaded])

  useEffect(() => () => void audio.current?.close(), [])

  // Browsers play sound only after a tap, so staff switch it on each time they open the screen.
  async function toggleSound() {
    if (soundOn) {
      await audio.current?.suspend()
      setSoundOn(false)
      return
    }
    audio.current ??= new AudioContext()
    await audio.current.resume()
    chime(audio.current)
    setSoundOn(true)
  }

  return (
    <button className="ra-refresh" aria-pressed={soundOn} onClick={toggleSound}>
      {soundOn ? '🔔 Звук включён' : '🔕 Включить звук'}
    </button>
  )
}
