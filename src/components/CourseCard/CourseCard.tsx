import { Link } from 'react-router'
import type { Course } from '@/content/courses'
import styles from './CourseCard.module.css'

interface CourseCardProps {
  course: Course
}

export default function CourseCard({ course }: CourseCardProps) {
  return (
    <li className={styles.card}>
      <Link to={`/cursos/${course.slug}`} className={styles.link}>
        <p className={styles.level}>{course.level}</p>
        <h3 className={styles.title}>{course.title}</h3>
        <p className={styles.excerpt}>{course.excerpt}</p>
        <p className={styles.meta}>
          {course.topics.length} temas · {course.level}
        </p>
        <p className={styles.more}>
          Leer curso <span aria-hidden="true">→</span>
        </p>
      </Link>
    </li>
  )
}