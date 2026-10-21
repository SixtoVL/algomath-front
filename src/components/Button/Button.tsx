import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './Button.module.css'

interface ButtonProps {
  to?: string
  href?: string
  external?: boolean
  onClick?: () => void
  type?: 'button' | 'submit'
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'sm'
  disabled?: boolean
  title?: string
  children: ReactNode
}

export default function Button({
  to,
  href,
  external = false,
  onClick,
  type = 'button',
  variant = 'primary',
  size = 'md',
  disabled = false,
  title,
  children,
}: ButtonProps) {
  const className =
    `${styles.button} ` +
    `${variant === 'primary' ? styles.primary : styles.secondary} ` +
    `${size === 'sm' ? styles.small : ''}`

  if (!disabled && (onClick || type === 'submit')) {
    return (
      <button type={type} className={className} onClick={onClick} title={title}>
        {children}
      </button>
    )
  }

  if (disabled || (!to && !href)) {
    return (
      <span className={`${className} ${styles.disabled}`} aria-disabled="true" title={title}>
        {children}
      </span>
    )
  }

  if (href) {
    if (external) {
      return (
        <a href={href} className={className} target="_blank" rel="noreferrer" title={title}>
          {children}
        </a>
      )
    }
    return (
      <a href={href} className={className} title={title}>
        {children}
      </a>
    )
  }

  return (
    <Link to={to ?? '/'} className={className} title={title}>
      {children}
    </Link>
  )
}