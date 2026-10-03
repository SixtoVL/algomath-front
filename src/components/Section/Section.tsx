import type { ReactNode } from 'react'
import styles from './Section.module.css'

interface SectionProps {
  id?: string
  eyebrow?: string
  title: string
  children: ReactNode
}

export default function Section({
  id,
  eyebrow,
  title,
  children,
}: SectionProps) {
  return (
    <section id={id} className={styles.section}>
      <header className={styles.header}>
        {eyebrow ? <p className={styles.eyebrow}>{eyebrow}</p> : null}
        <h2 className={styles.title}>{title}</h2>
      </header>
      <div className={styles.body}>{children}</div>
    </section>
  )
}