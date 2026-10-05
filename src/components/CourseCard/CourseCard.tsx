import { Link } from 'react-router'
import type { ApiCourseListItem } from '@/lib/coursesApi'
import styles from './CourseCard.module.css'

interface CourseCardProps {
  course: ApiCourseListItem
}

export default function CourseCard({ course }: CourseCardProps) {
  return (
    <li className={styles.card}>
      <Link to={`/cursos/${course.slug}`} className={styles.link}>
        <h3 className={styles.title}>{course.title}</h3>
        {course.excerpt ? (
          <p className={styles.excerpt}>{course.excerpt}</p>
        ) : null}
        <p className={styles.more}>
          Leer curso <span aria-hidden="true">→</span>
        </p>
      </Link>
    </li>
  )
}