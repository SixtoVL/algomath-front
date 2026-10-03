import Button from '@/components/Button/Button'
import type { Course } from '@/content/courses'
import { portfolio } from '@/content/portfolio'
import styles from './CourseAside.module.css'

interface CourseAsideProps {
  course: Course
}

export default function CourseAside({ course }: CourseAsideProps) {
  return (
    <aside className={styles.aside} aria-label="Información del curso">
      <div className={styles.card}>
        <h2 className={styles.cardTitle}>El curso incluye</h2>
        <dl className={styles.facts}>
          <div className={styles.fact}>
            <dt>Nivel</dt>
            <dd>{course.level}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Temas</dt>
            <dd>{course.topics.length}</dd>
          </div>
          <div className={styles.fact}>
            <dt>Actualizado</dt>
            <dd>{course.updatedAt}</dd>
          </div>
        </dl>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Autor</h2>
        <p className={styles.author}>{portfolio.profile.name}</p>
        <p className={styles.role}>{portfolio.profile.role}</p>
        <div className={styles.actions}>
          <Button href="/about#contacto" variant="secondary" size="sm">
            Hablemos
          </Button>
        </div>
      </div>
    </aside>
  )
}