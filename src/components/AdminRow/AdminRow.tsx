import type { ReactNode } from 'react'
import styles from './AdminRow.module.css'

interface AdminRowProps {
  title: string
  meta?: string
  action?: ReactNode
}

export default function AdminRow({ title, meta, action }: AdminRowProps) {
  return (
    <li className={styles.row}>
      <div className={styles.body}>
        <p className={styles.title}>{title}</p>
        {meta ? <p className={styles.meta}>{meta}</p> : null}
      </div>
      {action ? <div className={styles.action}>{action}</div> : null}
    </li>
  )
}
