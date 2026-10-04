import styles from './AdminSkeleton.module.css'

interface AdminSkeletonProps {
  variant?: 'rows' | 'cards'
  count?: number
}

export default function AdminSkeleton({ variant = 'rows', count = 3 }: AdminSkeletonProps) {
  const items = Array.from({ length: count }, (_, position) => position)
  return (
    <ul
      className={variant === 'cards' ? styles.cards : styles.rows}
      aria-hidden="true"
    >
      {items.map((position) => (
        <li key={position} className={styles.item}>
          <span className={styles.line} />
          <span className={`${styles.line} ${styles.short}`} />
        </li>
      ))}
    </ul>
  )
}