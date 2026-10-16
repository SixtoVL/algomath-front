import { useQuery } from '@tanstack/react-query'
import { useDeferredValue } from 'react'
import { Link, useSearchParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import type { AdminCourseStatus } from '@/lib/adminApi'
import { VISIBILITY_LABELS, getAdminCourses } from '@/lib/adminApi'
import styles from './CourseList.module.css'

const statusOptions: { value: AdminCourseStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'DRAFT', label: 'Borradores' },
  { value: 'PUBLISHED', label: 'Activos' },
  { value: 'ARCHIVED', label: 'Inactivos' },
]

const statusLabels: Record<AdminCourseStatus, string> = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Activo',
  ARCHIVED: 'Inactivo',
}

const statusTones = {
  DRAFT: 'warning',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
} as const

function parseStatus(value: string | null): AdminCourseStatus | 'all' {
  return value === 'DRAFT' || value === 'PUBLISHED' || value === 'ARCHIVED'
    ? value
    : 'all'
}

export default function CourseList() {
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const qParam = searchParams.get('q') ?? ''

  // La URL es la fuente de verdad; se difiere solo la petición, no el input.
  const deferredQuery = useDeferredValue(qParam.trim())

  const coursesQuery = useQuery({
    queryKey: ['admin-courses', status, deferredQuery],
    queryFn: () =>
      getAdminCourses(
        status === 'all' ? undefined : status,
        deferredQuery || undefined,
      ),
  })

  function handleStatusChange(value: string) {
    const next = parseStatus(value)
    setSearchParams((current) => {
      const params = new URLSearchParams(current)
      if (next === 'all') {
        params.delete('status')
      } else {
        params.set('status', next)
      }
      return params
    })
  }

  function handleQueryChange(value: string) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value.trim()) {
          next.set('q', value.trim())
        } else {
          next.delete('q')
        }
        return next
      },
      { replace: true },
    )
  }

  return (
    <div>
      <AdminPageHeader
        title="Cursos"
        actions={
          <Button to="/admin/cursos/nuevo" variant="secondary" size="sm">
            Nuevo curso
          </Button>
        }
      />

      <div className={styles.filters}>
        <label className={styles.label} htmlFor="admin-course-status">
          Estado
        </label>
        <select
          id="admin-course-status"
          className={styles.input}
          value={status}
          onChange={(event) => handleStatusChange(event.target.value)}
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.filters}>
        <label className={styles.label} htmlFor="admin-course-search">
          Buscar
        </label>
        <input
          id="admin-course-search"
          className={styles.input}
          type="search"
          value={qParam}
          onChange={(event) => handleQueryChange(event.target.value)}
          placeholder="Título o slug…"
          autoComplete="off"
        />
      </div>

      {coursesQuery.isPending ? (
        <AdminSkeleton variant="rows" count={4} />
      ) : coursesQuery.isError || !coursesQuery.data ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar los cursos.
        </p>
      ) : coursesQuery.data.length === 0 ? (
        <p className={styles.status}>No hay cursos con esos filtros.</p>
      ) : (
        <ul className={styles.list}>
          {coursesQuery.data.map((course) => (
            <AdminRow
              key={course.id}
              title={course.title}
              meta={`${course.slug} · ${VISIBILITY_LABELS[course.visibility]}`}
              action={
                <>
                  <StatusBadge tone={statusTones[course.status]}>
                    {statusLabels[course.status]}
                  </StatusBadge>
                  <Link to={`/admin/cursos/${course.slug}`} className={styles.edit}>
                    Editar →
                  </Link>
                </>
              }
            />
          ))}
        </ul>
      )}
    </div>
  )
}
