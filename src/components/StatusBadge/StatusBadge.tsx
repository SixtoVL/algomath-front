import styles from './StatusBadge.module.css'

type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info'

interface StatusBadgeProps {
  tone?: BadgeTone
  children: string
}

export default function StatusBadge({ tone = 'neutral', children }: StatusBadgeProps) {
  const toneClass =
    tone === 'success'
      ? styles.success
      : tone === 'warning'
        ? styles.warning
        : tone === 'danger'
          ? styles.danger
          : tone === 'info'
            ? styles.info
            : styles.neutral
  return <span className={`${styles.badge} ${toneClass}`}>{children}</span>
}
