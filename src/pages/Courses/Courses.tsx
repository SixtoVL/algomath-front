import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import CourseCard from '@/components/CourseCard/CourseCard'
import { useSession } from '@/lib/auth'
import { COURSES_PAGE_SIZE, getCourses, getTags } from '@/lib/coursesApi'
import { getProgressSummary } from '@/lib/progressApi'
import styles from './Courses.module.css'

function parsePage(value: string | null): number {
  const page = Number.parseInt(value ?? '1', 10)
  return Number.isFinite(page) && page >= 1 ? page : 1
}

export default function Courses() {
  const [searchParams, setSearchParams] = useSearchParams()
  const qParam = searchParams.get('q') ?? ''
  const tagParam = searchParams.get('tag') ?? ''
  const page = parsePage(searchParams.get('page'))
  const session = useSession()
  const loggedIn = Boolean(session.data?.user)

  // La URL es la fuente de verdad; se difiere solo la petición, no el input.
  const deferredQuery = useDeferredValue(qParam.trim())

  const tagsQuery = useQuery({
    queryKey: ['tags'],
    queryFn: getTags,
    staleTime: 5 * 60 * 1000,
  })

  const progressQuery = useQuery({
    queryKey: ['progress-summary'],
    queryFn: getProgressSummary,
    enabled: loggedIn,
  })

  const progressBySlug = useMemo(() => {
    const map = new Map<string, number>()
    for (const course of progressQuery.data?.courses ?? []) {
      map.set(course.slug, course.percent)
    }
    return map
  }, [progressQuery.data])

  const coursesQuery = useQuery({
    queryKey: ['courses', deferredQuery, tagParam, page],
    queryFn: () =>
      getCourses({
        q: deferredQuery || undefined,
        tag: tagParam || undefined,
        page,
      }),
  })

  const total = coursesQuery.data?.total ?? 0
  const limit = coursesQuery.data?.limit ?? COURSES_PAGE_SIZE
  const totalPages = Math.max(1, Math.ceil(total / limit))
  const hasFilters = qParam.trim() !== '' || tagParam !== '' || page > 1

  function handleQueryChange(value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value.trim()) {
          next.set('q', value.trim())
        } else {
          next.delete('q')
        }
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }

  function updateParams(patch: { tag?: string; page?: number }) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (patch.tag !== undefined) {
        if (patch.tag) {
          next.set('tag', patch.tag)
        } else {
          next.delete('tag')
        }
      }
      if (patch.page !== undefined) {
        if (patch.page > 1) {
          next.set('page', String(patch.page))
        } else {
          next.delete('page')
        }
      }
      return next
    })
  }

  function clearFilters() {
    setSearchParams({})
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.eyebrow}>Knowledge base</p>
        <h1 className={styles.title}>Cursos</h1>
        <p className={styles.lead}>
          Cursos con fórmulas y código. Usa el buscador para filtrar.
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
            value={qParam}
            onChange={(event) => handleQueryChange(event.target.value)}
            placeholder="Límites, matrices, Bayes…"
            autoComplete="off"
          />
        </div>
        <div className={styles.search}>
          <label className={styles.label} htmlFor="course-tag">
            Filtrar por tag
          </label>
          <select
            id="course-tag"
            className={styles.input}
            value={tagParam}
            onChange={(event) => updateParams({ tag: event.target.value, page: 1 })}
          >
            <option value="">Todos</option>
            {(tagsQuery.data?.tags ?? []).map((tag) => (
              <option key={tag.slug} value={tag.slug}>
                {tag.name}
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
            {totalPages > 1 ? ` · Página ${page} de ${totalPages}` : null}
          </p>

          {coursesQuery.data.courses.length > 0 ? (
            <ul className={styles.grid}>
              {coursesQuery.data.courses.map((course) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  progressPercent={progressBySlug.get(course.slug)}
                />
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

          {totalPages > 1 ? (
            <nav className={styles.pager} aria-label="Paginación de cursos">
              <button
                type="button"
                className={styles.clearButton}
                disabled={page <= 1}
                onClick={() => updateParams({ page: page - 1 })}
              >
                ‹ Anterior
              </button>
              <span className={styles.count}>
                {page} / {totalPages}
              </span>
              <button
                type="button"
                className={styles.clearButton}
                disabled={page >= totalPages}
                onClick={() => updateParams({ page: page + 1 })}
              >
                Siguiente ›
              </button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}
