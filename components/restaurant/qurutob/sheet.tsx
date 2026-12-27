'use client'

import { createContext, useContext, useEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'
import { Icon } from '@/components/ui/icons'
import { closeSheet, openSheet } from './motion'

const CloseSheet = createContext<() => void>(() => {})

/** A button inside a sheet that does its work and then closes the sheet. */
export function SheetButton({ onClick, ...props }: Omit<ComponentProps<'button'>, 'onClick' | 'type'> & { onClick?: () => void }) {
  const close = useContext(CloseSheet)
  return (
    <button
      type="button"
      {...props}
      onClick={() => {
        onClick?.()
        close()
      }}
    />
  )
}

/** A bottom sheet on the native <dialog>: focus stays inside, Escape and Android's back button close it. */
export function Sheet({ labelledBy, className, closeLabel, onClose, photo, from = null, children }: {
  labelledBy: string
  className?: string
  closeLabel: string
  /** Called when the sheet has moved out of sight and can be removed. */
  onClose: () => void
  /** The picture that travels from `from` when the sheet opens. */
  photo?: RefObject<HTMLImageElement | null>
  from?: DOMRect | null
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const closing = useRef(false)

  // The sheet is mounted when it opens and removed when it closes, so this runs once.
  useEffect(() => {
    const element = dialog.current
    if (!element) return
    if (element.showModal) element.showModal()
    else element.setAttribute('open', '') // iOS before 15.4
    document.documentElement.classList.add('qu-locked')
    const callOff = openSheet(panel.current, photo?.current ?? null, from)
    return () => {
      callOff()
      document.documentElement.classList.remove('qu-locked')
      element.close?.()
    }
  }, [])

  function close() {
    if (closing.current) return
    closing.current = true
    dialog.current?.classList.add('is-closing')
    closeSheet(panel.current, onClose)
  }

  return (
    <dialog
      ref={dialog}
      className={'qu-sheet' + (className ? ' ' + className : '')}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div className="qu-sheet-panel" ref={panel}>
        <button type="button" className="qu-close" onClick={close} aria-label={closeLabel}>
          <Icon name="close" size={22} />
        </button>
        <CloseSheet value={close}>{children}</CloseSheet>
      </div>
    </dialog>
  )
}
