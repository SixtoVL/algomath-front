import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import Button from '@/components/Button/Button'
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

export default function CourseList() {
  const [status, setStatus] = useState<AdminCourseStatus | 'all'>('all')

  const coursesQuery = useQuery({
    queryKey: ['admin-courses', status],
    queryFn: () => getAdminCourses(status === 'all' ? undefined : status),
  })

  return (
    <div>
      <AdminPageHeader
        title="Cursos"
        actions={
          <Button variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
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
          onChange={(event) => setStatus(event.target.value as AdminCourseStatus | 'all')}
        >
          {statusOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>

      {coursesQuery.isPending ? (
        <p className={styles.status} role="status">
          Cargando cursos…
        </p>
      ) : coursesQuery.isError || !coursesQuery.data ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar los cursos.
        </p>
      ) : (
        <ul className={styles.list}>
          {coursesQuery.data.map((course) => (
            <AdminRow
              key={course.id}
              title={course.title}
              meta={`${statusLabels[course.status]} · ${course.slug}`}
              action={
                <Link to={`/admin/cursos/${course.slug}`} className={styles.edit}>
                  Editar →
                </Link>
              }
            />
          ))}
        </ul>
      )}
    </div>
  )
}