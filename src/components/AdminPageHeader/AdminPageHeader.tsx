import type { ReactNode } from 'react'
import styles from './AdminPageHeader.module.css'

interface AdminPageHeaderProps {
  title: string
  actions?: ReactNode
}

export default function AdminPageHeader({ title, actions }: AdminPageHeaderProps) {
  return (
    <div className={styles.header}>
      <h1 className={styles.title}>{title}</h1>
      {actions ? <div className={styles.actions}>{actions}</div> : null}
    </div>
  )
}