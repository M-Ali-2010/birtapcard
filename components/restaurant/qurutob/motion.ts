/** Small movements that answer a tap. All of them are skipped when the guest asked the phone for less motion. */
const EASE_OUT = 'cubic-bezier(.2,.8,.2,1)'

function canMove(element: Element | null): element is HTMLElement {
  return element instanceof HTMLElement && 'animate' in element && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** The dish hops from its place on the page onto the little plate in the order bar. */
export function flyToOrder(from: Element | null) {
  if (!canMove(from)) return
  const start = from.getBoundingClientRect()
  const ghost = from.cloneNode(true) as HTMLElement
  ghost.removeAttribute('id')
  // The bar appears together with the first dish, so look for it once it is on the page.
  requestAnimationFrame(() => {
    const target = document.querySelector('.qu-bar-plate')?.getBoundingClientRect()
    if (!target || !start.width) return
    Object.assign(ghost.style, {
      position: 'fixed', left: `${start.left}px`, top: `${start.top}px`, width: `${start.width}px`, height: `${start.height}px`,
      margin: '0', maxWidth: 'none', transform: 'none', transition: 'none', animation: 'none', pointerEvents: 'none', zIndex: '60',
    })
    document.querySelector('.qu')?.append(ghost)
    const x = target.left + target.width / 2 - start.left - start.width / 2
    const y = target.top + target.height / 2 - start.top - start.height / 2
    const size = target.width / start.width
    ghost.animate([
      { transform: 'none' },
      { transform: `translate(${x * 0.3}px, ${Math.min(y * 0.15, -46)}px) scale(${0.55 + size * 0.45}) rotate(-7deg)`, offset: 0.4, easing: 'cubic-bezier(.5,0,.8,.4)' },
      { transform: `translate(${x}px, ${y}px) scale(${size}) rotate(10deg)` },
    ], { duration: 560, easing: EASE_OUT }).finished.then(() => ghost.remove(), () => ghost.remove())
  })
}

/** Slides a sheet up while its photo travels from the place the guest tapped. Returns a way to call it off. */
export function openSheet(panel: HTMLElement | null, photo: Element | null, from: DOMRect | null): () => void {
  if (!canMove(panel)) return () => {}
  const height = window.innerHeight - panel.getBoundingClientRect().top
  const timing = { duration: 420, easing: EASE_OUT }
  const movements: Animation[] = []
  const to = photo?.getBoundingClientRect()
  if (canMove(photo) && from?.width && to?.width) {
    const x = from.left + from.width / 2 - to.left - to.width / 2
    const y = from.top + from.height / 2 - to.top - to.height / 2 - height
    movements.push(photo.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: 'none' }], timing))
  }
  movements.push(panel.animate([{ transform: `translateY(${height}px)` }, { transform: 'none' }], timing))
  return () => movements.forEach((movement) => movement.cancel())
}

export function closeSheet(panel: HTMLElement | null, done: () => void) {
  if (!canMove(panel)) return done()
  const height = window.innerHeight - panel.getBoundingClientRect().top
  panel.animate([{ transform: 'none' }, { transform: `translateY(${height}px)` }], { duration: 220, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' })
    .finished.then(done, done)
}
