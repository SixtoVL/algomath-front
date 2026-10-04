import { useState } from 'react'
import CourseCard from '@/components/CourseCard/CourseCard'
import { courses } from '@/content/courses'
import type { CourseLevel } from '@/content/courses'
import { filterCourses } from '@/lib/filterCourses'
import type { LevelFilter } from '@/lib/filterCourses'
import styles from './Courses.module.css'

const levelOptions: { value: LevelFilter; label: string }[] = [
  { value: 'all', label: 'Todos los niveles' },
  { value: 'Principiante', label: 'Principiante' },
  { value: 'Intermedio', label: 'Intermedio' },
  { value: 'Avanzado', label: 'Avanzado' },
]

export default function Courses() {
  const [query, setQuery] = useState('')
  const [level, setLevel] = useState<LevelFilter>('all')

  const results = filterCourses(courses, query, level)
  const hasFilters = query.trim() !== '' || level !== 'all'

  function handleLevelChange(value: string) {
    setLevel(value as CourseLevel | 'all')
  }

  function clearFilters() {
    setQuery('')
    setLevel('all')
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Knowledge base</p>
        <h1 className={styles.title}>Cursos</h1>
        <p className={styles.lead}>
          Cursos con temario, fórmulas y código, organizados por nivel.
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
          <label className={styles.label} htmlFor="course-level">
            Nivel
          </label>
          <select
            id="course-level"
            className={styles.input}
            value={level}
            onChange={(event) => handleLevelChange(event.target.value)}
          >
            {levelOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <p className={styles.count} role="status">
        Mostrando {results.length} de {courses.length} cursos
      </p>

      {results.length > 0 ? (
        <ul className={styles.grid}>
          {results.map((course) => (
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
    </div>
  )
}