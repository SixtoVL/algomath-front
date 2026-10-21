import { Link } from 'react-router'
import type { ApiCourseListItem } from '@/lib/coursesApi'
import styles from './CourseCard.module.css'

interface CourseCardProps {
  course: ApiCourseListItem
  progressPercent?: number
}

function initial(title: string): string {
  const letter = title.trim().charAt(0).toUpperCase()
  return letter || '?'
}

export default function CourseCard({ course, progressPercent }: CourseCardProps) {
  const topicsLabel =
    course.topics_count === 1 ? '1 tema' : `${course.topics_count} temas`
  const meta = [topicsLabel, course.duration].filter(Boolean).join(' · ')

  return (
    <li className={styles.card}>
      <Link to={`/cursos/${course.slug}`} className={styles.link}>
        {course.cover_image ? (
          <img
            className={styles.cover}
            src={course.cover_image}
            alt={`Portada de ${course.title}`}
            loading="lazy"
          />
        ) : (
          <span className={styles.coverFallback} aria-hidden="true">
            {initial(course.title)}
          </span>
        )}
        <div className={styles.body}>
          {course.level ? (
            <p className={styles.level}>{course.level}</p>
          ) : null}
          <h3 className={styles.title}>{course.title}</h3>
          {course.requiresAccess ? (
            <p className={styles.level}>Requiere acceso</p>
          ) : null}
          {course.excerpt ? (
            <p className={styles.excerpt}>{course.excerpt}</p>
          ) : null}
          <p className={styles.meta}>{meta}</p>
          {progressPercent !== undefined ? (
            <div className={styles.progressRow}>
              <div className={styles.progressTrack}>
                <div
                  className={styles.progressFill}
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
              <span className={styles.progressLabel}>{progressPercent}%</span>
            </div>
          ) : null}
          <p className={styles.more}>
            Leer curso <span aria-hidden="true">→</span>
          </p>
        </div>
      </Link>
    </li>
  )
}