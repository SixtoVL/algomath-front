import Button from '@/components/Button/Button'
import CourseCard from '@/components/CourseCard/CourseCard'
import Section from '@/components/Section/Section'
import type { Course } from '@/content/courses'
import styles from './CourseCards.module.css'

interface CourseCardsProps {
  courses: Course[]
}

export default function CourseCards({ courses }: CourseCardsProps) {
  return (
    <Section id="cursos" eyebrow="Cursos" title="Últimos cursos">
      <ul className={styles.grid}>
        {courses.slice(0, 9).map((course) => (
          <CourseCard key={course.slug} course={course} />
        ))}
      </ul>

      <div className={styles.more}>
        <Button to="/cursos" variant="secondary">
          Ver más
        </Button>
      </div>
    </Section>
  )
}