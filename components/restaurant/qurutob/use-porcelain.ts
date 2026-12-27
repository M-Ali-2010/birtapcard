'use client'

import { useEffect, useRef, useState, type RefObject } from 'react'
import { FULL_SHARPNESS, keepPace } from './pace'
import { Stage, type StageView } from './stage'

/** How long the logo may wait for the lit scene; must match --q-wait in qurutob.css. */
const WAIT_MS = 1600
/** Long enough to read the greeting and the table number. */
const GREETING_MS = 800
const LIGHT_UP_MS = 650
/** The cloth is soft anyway. */
const CLOTH_SHARPNESS = 2
/** The canvas is wider than the plate: the near edge comes closer to the eye. Must match .qu-porcelain. */
const CANVAS_MARGIN = 0.09

const matrixOf = (element: Element | null) => new DOMMatrixReadOnly(element ? getComputedStyle(element).transform : undefined)
const turnOf = (element: Element | null) => {
  const { a, b } = matrixOf(element)
  return Math.atan2(b, a)
}

/**
 * Draws the plate as lit porcelain and the cloth under it. Every movement still belongs to the CSS of the
 * drawn plate: the scene only reads its angles, frame by frame while something moves. Where WebGL is
 * missing nothing happens here and the drawn plate is what the guest sees.
 */
export function usePorcelain(page: RefObject<HTMLElement | null>) {
  const plateCanvas = useRef<HTMLCanvasElement>(null)
  const clothCanvas = useRef<HTMLCanvasElement>(null)
  const wake = useRef<(forMs: number) => void>(() => {})
  const release = useRef<ReturnType<typeof setTimeout>>(undefined)
  const [ready, setReady] = useState({ plate: false, cloth: false })

  useEffect(() => {
    clearTimeout(release.current)
    const root = page.current
    const [plate, cloth] = [plateCanvas.current, clothCanvas.current]
    const table = root?.querySelector<HTMLElement>('.qu-table')
    if (!root || !plate || !cloth || !table) return
    const [top, spinner] = [table.querySelector('.qu-table-top'), table.querySelector('.qu-table-plate')]
    const rings = [...table.querySelectorAll('.qu-table-plate .qu-ring')]
    const mounted = performance.now()
    const stages: { plate?: Stage; cloth?: Stage } = {}
    let alive = true
    let frame = 0
    let awakeUntil = 0
    let litSince = 0
    let drawnAt = 0
    let pace = { sharpness: FULL_SHARPNESS, late: 0 }
    const lean: [number, number] = [0, 0]
    const target: [number, number] = [0, 0]

    const view = (): StageView => {
      const size = table.offsetWidth
      const spin = turnOf(spinner)
      const { m22, m23 } = matrixOf(top)
      const width = root.querySelector<HTMLElement>('.qu-scene')?.style.getPropertyValue('--bowl')
      // The bowl shades the plate only as it comes down onto it, and takes the shade along when it slides away.
      const dish = root.querySelector('.qu-bowl.is-active')
      const away = dish ? Math.abs(matrixOf(dish).e) / (size * 0.4) + Math.abs(matrixOf(dish.querySelector('img')).f) / (size * 0.45) : 1
      const light = Math.min(1, (performance.now() - litSince) / LIGHT_UP_MS)
      return {
        centre: [size * (0.5 + CANVAS_MARGIN), size * (0.5 + CANVAS_MARGIN)],
        radius: size / 2,
        tilt: Math.atan2(m23, m22),
        turn: rings.map((ring) => spin + turnOf(ring)) as StageView['turn'],
        lit: light * light * (3 - 2 * light),
        lean,
        bowl: [0.34 * Number(width || 0.8), 0.9 * Math.max(0, 1 - away)],
      }
    }

    function drawCloth() {
      if (!stages.cloth || !table || !root) return
      const box = root.querySelector<HTMLElement>('.qu-hero')
      const scene = root.querySelector<HTMLElement>('.qu-scene')
      if (!box || !scene) return
      const above = cloth!.offsetTop
      const size = table.offsetWidth
      stages.cloth.draw({
        ...view(),
        centre: [scene.offsetLeft + table.offsetLeft + size / 2, scene.offsetTop + table.offsetTop + size / 2 - above],
        tilt: (54 * Math.PI) / 180,
        lit: 1,
      }, CLOTH_SHARPNESS)
    }

    function draw(now: number) {
      frame = 0
      if (!stages.plate) return
      lean[0] += (target[0] - lean[0]) * 0.09
      lean[1] += (target[1] - lean[1]) * 0.09
      const settling = Math.abs(target[0] - lean[0]) + Math.abs(target[1] - lean[1]) > 0.004
      const moving = now < awakeUntil || settling
      pace = keepPace(pace, now - drawnAt)
      drawnAt = now
      stages.plate.draw(view(), moving ? pace.sharpness : FULL_SHARPNESS)
      if (moving) frame = requestAnimationFrame(draw)
    }

    wake.current = (forMs) => {
      awakeUntil = Math.max(awakeUntil, performance.now() + forMs)
      if (!frame && stages.plate) frame = requestAnimationFrame(draw)
    }

    function leanTo(x: number, y: number) {
      target[0] = Math.max(-1, Math.min(1, x))
      target[1] = Math.max(-1, Math.min(1, y))
      root!.style.setProperty('--lean-x', target[0].toFixed(3))
      root!.style.setProperty('--lean-y', target[1].toFixed(3))
      wake.current(60)
    }
    const onPointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') leanTo((event.clientX / window.innerWidth - 0.5) * 1.5, (event.clientY / window.innerHeight - 0.5) * 1.2)
    }
    // Android gives the angle freely. An iPhone asks the guest first, which is not worth a pop-up.
    const onPhone = (event: DeviceOrientationEvent) => {
      if (event.gamma !== null && event.beta !== null) leanTo(event.gamma / 28, (event.beta - 42) / 34)
    }
    const onScroll = () => {
      if (window.scrollY < window.innerHeight) wake.current(60)
    }
    const resized = new ResizeObserver(() => {
      drawCloth()
      wake.current(60)
    })

    /** Ends the wait on the logo: every animation of the opening skips to where the movement starts. */
    function startOpening() {
      for (const animation of root!.getAnimations({ subtree: true })) {
        if (animation.timeline === document.timeline && Number(animation.currentTime) < WAIT_MS) animation.currentTime = WAIT_MS
      }
    }

    // Each appears as soon as it can: the plate leads the opening and must not wait for the cloth.
    Stage.create(cloth, 'cloth').then((stage) => {
      if (!alive) return
      stages.cloth = stage
      drawCloth()
      setReady((now) => ({ ...now, cloth: true }))
    }, () => {})
    Stage.create(plate, 'plate').then((stage) => {
      if (!alive) return
      stages.plate = stage
      litSince = performance.now()
      stage.draw(view(), FULL_SHARPNESS)
      setReady((now) => ({ ...now, plate: true }))
      wake.current(4500)
      resized.observe(table)
      window.addEventListener('pointermove', onPointer, { passive: true })
      window.addEventListener('scroll', onScroll, { passive: true })
      if (!('requestPermission' in (window.DeviceOrientationEvent ?? {}))) window.addEventListener('deviceorientation', onPhone, { passive: true })
      setTimeout(startOpening, Math.max(0, GREETING_MS - (performance.now() - mounted)))
    }).catch(() => {
      // No WebGL 2, or the phone took it away: the drawn plate stays, and the opening does not wait.
      if (alive) startOpening()
    })

    return () => {
      alive = false
      cancelAnimationFrame(frame)
      resized.disconnect()
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('deviceorientation', onPhone)
      // Not at once: React may be about to use the same canvases again.
      release.current = setTimeout(() => {
        stages.plate?.dispose()
        stages.cloth?.dispose()
      }, 400)
    }
  }, [page])

  return { plateCanvas, clothCanvas, ready, wake: (forMs: number) => wake.current(forMs) }
}
