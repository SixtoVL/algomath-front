import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import styles from './CardMenu.module.css'

export interface CardMenuItem {
  id: string
  label: string
  danger?: boolean
  disabled?: boolean
}

interface CardMenuProps {
  label: string
  items: CardMenuItem[]
  onSelect: (id: string) => void
  triggerLabel?: string
  triggerDisabled?: boolean
}

export default function CardMenu({ label, items, onSelect, triggerLabel, triggerDisabled = false }: CardMenuProps) {
  const [open, setOpen] = useState(false)
  const wrapRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open) return
    const trigger = triggerRef.current
    const menu = menuRef.current
    if (!trigger || !menu) return
    const rect = trigger.getBoundingClientRect()
    const height = menu.offsetHeight
    const gap = 8
    const below = window.innerHeight - rect.bottom - gap
    const above = rect.top - gap
    const flip = below < height && above > below
    menu.classList.toggle(styles.up, flip)
    menu.style.maxHeight = `${Math.max(96, flip ? above : below)}px`
  }, [open])

  useEffect(() => {
    if (!open) return
    function handlePointerDown(event: PointerEvent) {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  function handleSelect(id: string) {
    setOpen(false)
    onSelect(id)
  }

  return (
    <div ref={wrapRef} className={styles.wrap}>
      <button
        ref={triggerRef}
        type="button"
        className={triggerLabel ? styles.triggerText : styles.trigger}
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        disabled={triggerDisabled}
      >
        {triggerLabel ?? '⋯'}
      </button>
      {open ? (
        <div
          ref={menuRef}
          className={styles.menu}
          role="menu"
          aria-label={label}
        >
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className={`${styles.item} ${item.danger ? styles.itemDanger : ''}`}
              disabled={item.disabled}
              onClick={() => handleSelect(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
