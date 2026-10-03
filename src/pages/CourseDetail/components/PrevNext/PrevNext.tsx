import { Link } from 'react-router'
import type { Course } from '@/content/courses'
import styles from './PrevNext.module.css'

interface PrevNextProps {
  prev?: Course
  next?: Course
}

export default function PrevNext({ prev, next }: PrevNextProps) {
  if (!prev && !next) {
    return null
  }

  return (
    <nav aria-label="Cursos anterior y siguiente" className={styles.nav}>
      {prev ? (
        <Link to={`/cursos/${prev.slug}`} className={styles.link}>
          <span className={styles.direction}>← Anterior</span>
          <span className={styles.title}>{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={`/cursos/${next.slug}`}
          className={`${styles.link} ${styles.next}`}
        >
          <span className={styles.direction}>Siguiente →</span>
          <span className={styles.title}>{next.title}</span>
        </Link>
      ) : (
        <span />
      )}
    </nav>
  )
}