import { useQuery } from '@tanstack/react-query'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING, getAdminSubjects } from '@/lib/adminApi'
import styles from './Subjects.module.css'

export default function Subjects() {
  const subjectsQuery = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: getAdminSubjects,
  })

  return (
    <div>
      <AdminPageHeader
        title="Materias"
        actions={
          <Button variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
            Nueva materia
          </Button>
        }
      />

      {subjectsQuery.isPending ? (
        <AdminSkeleton variant="rows" count={3} />
      ) : subjectsQuery.isError || !subjectsQuery.data ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar las materias.
        </p>
      ) : (
        <ul className={styles.list}>
          {subjectsQuery.data.map((subject) => (
            <AdminRow
              key={subject.id}
              title={subject.name}
              meta={
                subject.topics.length === 0
                  ? 'Sin temas'
                  : subject.topics.map((topic) => topic.name).join(', ')
              }
              action={
                <Button variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
                  Editar
                </Button>
              }
            />
          ))}
        </ul>
      )}
    </div>
  )
}