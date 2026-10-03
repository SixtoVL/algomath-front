import CourseCard from '@/components/CourseCard/CourseCard'
import { courses } from '@/content/courses'
import styles from './Courses.module.css'

export default function Courses() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Knowledge base</p>
        <h1 className={styles.title}>Cursos</h1>
        <p className={styles.lead}>
          Cursos organizados por materia y tema, con fórmulas y código.
        </p>
      </header>

      <ul className={styles.grid}>
        {courses.map((course) => (
          <CourseCard key={course.slug} course={course} />
        ))}
      </ul>
    </div>
  )
}