import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './Button.module.css'

interface ButtonProps {
  to?: string
  href?: string
  external?: boolean
  variant?: 'primary' | 'secondary'
  size?: 'md' | 'sm'
  disabled?: boolean
  children: ReactNode
}

export default function Button({
  to,
  href,
  external = false,
  variant = 'primary',
  size = 'md',
  disabled = false,
  children,
}: ButtonProps) {
  const className =
    `${styles.button} ` +
    `${variant === 'primary' ? styles.primary : styles.secondary} ` +
    `${size === 'sm' ? styles.small : ''}`

  if (disabled || (!to && !href)) {
    return (
      <span className={`${className} ${styles.disabled}`} aria-disabled="true">
        {children}
      </span>
    )
  }

  if (href) {
    if (external) {
      return (
        <a href={href} className={className} target="_blank" rel="noreferrer">
          {children}
        </a>
      )
    }
    return (
      <a href={href} className={className}>
        {children}
      </a>
    )
  }

  return (
    <Link to={to ?? '/'} className={className}>
      {children}
    </Link>
  )
}