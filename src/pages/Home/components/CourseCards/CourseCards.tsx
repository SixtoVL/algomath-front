import { useQuery } from '@tanstack/react-query'
import Button from '@/components/Button/Button'
import CourseCard from '@/components/CourseCard/CourseCard'
import Section from '@/components/Section/Section'
import { getCourses } from '@/lib/coursesApi'
import styles from './CourseCards.module.css'

export default function CourseCards() {
  const coursesQuery = useQuery({
    queryKey: ['courses', 'home'],
    queryFn: () => getCourses({}),
  })

  const courses = coursesQuery.data?.courses.slice(0, 9) ?? []

  return (
    <Section id="cursos" eyebrow="Cursos" title="Últimos cursos">
      {coursesQuery.isPending ? (
        <p className={styles.status} role="status">
          Cargando cursos…
        </p>
      ) : coursesQuery.isError ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar los cursos por ahora.
        </p>
      ) : courses.length === 0 ? (
        <p className={styles.status}>Aún no hay cursos publicados.</p>
      ) : (
        <>
          <ul className={styles.grid}>
            {courses.map((course) => (
              <CourseCard key={course.slug} course={course} />
            ))}
          </ul>

          <div className={styles.more}>
            <Button to="/cursos" variant="secondary">
              Ver más
            </Button>
          </div>
        </>
      )}
    </Section>
  )
}