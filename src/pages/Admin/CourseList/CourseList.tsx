import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import type { AdminCourseStatus } from '@/lib/adminApi'
import { BACKEND_PENDING, getAdminCourses } from '@/lib/adminApi'
import styles from './CourseList.module.css'

const statusOptions: { value: AdminCourseStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'DRAFT', label: 'Borradores' },
  { value: 'PUBLISHED', label: 'Publicados' },
  { value: 'ARCHIVED', label: 'Archivados' },
]

const statusLabels: Record<AdminCourseStatus, string> = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Publicado',
  ARCHIVED: 'Archivado',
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

  const coursesQuery = useQuery({
    queryKey: ['admin-courses', status],
    queryFn: () => getAdminCourses(status === 'all' ? undefined : status),
  })

  function handleStatusChange(value: string) {
    const next = parseStatus(value)
    setSearchParams(next === 'all' ? {} : { status: next })
  }

  return (
    <div>
      <AdminPageHeader
        title="Cursos"
        actions={
          <Button
            to="/admin/cursos/nuevo"
            variant="secondary"
            size="sm"
            disabled
            title={BACKEND_PENDING}
          >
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

      {coursesQuery.isPending ? (
        <AdminSkeleton variant="rows" count={4} />
      ) : coursesQuery.isError || !coursesQuery.data ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar los cursos.
        </p>
      ) : coursesQuery.data.length === 0 ? (
        <p className={styles.status}>No hay cursos en este estado.</p>
      ) : (
        <ul className={styles.list}>
          {coursesQuery.data.map((course) => (
            <AdminRow
              key={course.id}
              title={course.title}
              meta={course.slug}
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