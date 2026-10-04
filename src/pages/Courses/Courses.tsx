import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import CourseCard from '@/components/CourseCard/CourseCard'
import { getCourses, getSubjects } from '@/lib/coursesApi'
import styles from './Courses.module.css'

export default function Courses() {
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const deferredQuery = useDeferredValue(query.trim())

  const subjectsQuery = useQuery({
    queryKey: ['subjects'],
    queryFn: getSubjects,
    staleTime: 10 * 60 * 1000,
  })

  const coursesQuery = useQuery({
    queryKey: ['courses', deferredQuery, subject],
    queryFn: () =>
      getCourses({
        q: deferredQuery || undefined,
        subject: subject || undefined,
      }),
  })

  const total = coursesQuery.data?.total ?? 0
  const hasFilters = query.trim() !== '' || subject !== ''

  function clearFilters() {
    setQuery('')
    setSubject('')
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Knowledge base</p>
        <h1 className={styles.title}>Cursos</h1>
        <p className={styles.lead}>
          Cursos con temario, fórmulas y código, organizados por materia.
        </p>
      </header>

      <div className={styles.filters}>
        <div className={styles.search}>
          <label className={styles.label} htmlFor="course-search">
            Buscar cursos
          </label>
          <input
            id="course-search"
            className={styles.input}
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Límites, matrices, Bayes…"
            autoComplete="off"
          />
        </div>

        <div className={styles.search}>
          <label className={styles.label} htmlFor="course-subject">
            Materia
          </label>
          <select
            id="course-subject"
            className={styles.input}
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
          >
            <option value="">Todas las materias</option>
            {subjectsQuery.data?.subjects.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {coursesQuery.isPending ? (
        <p className={styles.status} role="status">
          Cargando cursos…
        </p>
      ) : coursesQuery.isError ? (
        <div className={styles.error} role="alert">
          <p className={styles.errorTitle}>No se pudieron cargar los cursos</p>
          <p className={styles.errorText}>
            Revisa que el backend esté corriendo e inténtalo de nuevo.
          </p>
          <button
            type="button"
            className={styles.retryButton}
            onClick={() => coursesQuery.refetch()}
          >
            Reintentar
          </button>
        </div>
      ) : (
        <>
          <p className={styles.count} role="status">
            Mostrando {coursesQuery.data.courses.length} de {total} cursos
          </p>

          {coursesQuery.data.courses.length > 0 ? (
            <ul className={styles.grid}>
              {coursesQuery.data.courses.map((course) => (
                <CourseCard key={course.slug} course={course} />
              ))}
            </ul>
          ) : (
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Sin resultados</p>
              <p className={styles.emptyText}>
                Ningún curso coincide con esa búsqueda.
              </p>
              {hasFilters ? (
                <button
                  type="button"
                  className={styles.clearButton}
                  onClick={clearFilters}
                >
                  Limpiar filtros
                </button>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  )
}