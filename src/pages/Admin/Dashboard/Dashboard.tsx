import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING, getAdminCounts } from '@/lib/adminApi'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const countsQuery = useQuery({
    queryKey: ['admin-counts'],
    queryFn: getAdminCounts,
  })

  if (countsQuery.isPending) {
    return (
      <div>
        <AdminPageHeader title="Dashboard" />
        <AdminSkeleton variant="cards" count={4} />
      </div>
    )
  }

  if (countsQuery.isError || !countsQuery.data) {
    return (
      <div>
        <AdminPageHeader title="Dashboard" />
        <p className={styles.status} role="alert">
          No se pudo cargar el panel.
        </p>
      </div>
    )
  }

  const cards = [
    { label: 'Borradores', value: countsQuery.data.draft, to: '/admin/cursos?status=DRAFT' },
    { label: 'Publicados', value: countsQuery.data.published, to: '/admin/cursos?status=PUBLISHED' },
    { label: 'Archivados', value: countsQuery.data.archived, to: '/admin/cursos?status=ARCHIVED' },
    { label: 'Usuarios', value: countsQuery.data.users, to: '/admin/usuarios' },
  ]

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        actions={
          <>
            <Button to="/admin/cursos/nuevo" variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
              Nuevo curso
            </Button>
            <Button to="/admin/usuarios" variant="secondary" size="sm">
              Invitar usuario
            </Button>
          </>
        }
      />
      <ul className={styles.grid}>
        {cards.map((card) => (
          <li key={card.label} className={styles.card}>
            <Link to={card.to} className={styles.cardLink}>
              <p className={styles.value}>{card.value}</p>
              <p className={styles.label}>{card.label} →</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}