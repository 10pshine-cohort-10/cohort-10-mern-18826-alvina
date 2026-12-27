import { useEffect, useRef } from 'react'

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])'

export default function AccessibleModal({
  children,
  labelledBy,
  describedBy,
  initialFocusRef,
  fallbackFocusRef,
  onClose,
  busy = false,
  backdropClassName = '',
  panelClassName = '',
}) {
  const panelRef = useRef(null)
  const previousFocusRef = useRef(null)
  const backdropRef = useRef(null)

  useEffect(() => {
    const backdrop = backdropRef.current
    const handleMouseDown = (event) => {
      if (event.target === backdrop && !busy) onClose()
    }
    backdrop?.addEventListener('mousedown', handleMouseDown)
    return () => backdrop?.removeEventListener('mousedown', handleMouseDown)
  }, [busy, onClose])

  useEffect(() => {
    previousFocusRef.current = document.activeElement
    const fallbackFocus = fallbackFocusRef?.current
    const panel = panelRef.current
    const target = initialFocusRef?.current || panel?.querySelector(FOCUSABLE)
    target?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
      const target = previousFocusRef.current?.isConnected
        ? previousFocusRef.current
        : fallbackFocus
      target?.focus()
    }
  }, [initialFocusRef, fallbackFocusRef])

  useEffect(() => {
    const handleFocusIn = (event) => {
      const panel = panelRef.current
      if (!panel || panel.contains(event.target)) return

      const items = [...panel.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null)
      ;(items[0] || panel).focus()
    }

    const handleKey = (event) => {
      if (event.key === 'Escape' && !busy) onClose()
      if (event.key !== 'Tab') return

      const panel = panelRef.current
      const items = panel
        ? [...panel.querySelectorAll(FOCUSABLE)].filter((item) => item.offsetParent !== null)
        : []
      if (items.length === 0) {
        event.preventDefault()
        panel?.focus()
        return
      }

      if (!panel?.contains(document.activeElement)) {
        event.preventDefault()
        ;(event.shiftKey ? items[items.length - 1] : items[0]).focus()
        return
      }

      const first = items[0]
      const last = items[items.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('focusin', handleFocusIn)
    window.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('focusin', handleFocusIn)
      window.removeEventListener('keydown', handleKey)
    }
  }, [busy, onClose])

  return (
    <div
      ref={backdropRef}
      className={`fixed inset-0 z-50 grid place-items-center p-4 ${backdropClassName}`}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`max-h-[calc(100dvh-2rem)] overflow-y-auto ${panelClassName}`}
      >
        {children}
      </div>
    </div>
  )
}
