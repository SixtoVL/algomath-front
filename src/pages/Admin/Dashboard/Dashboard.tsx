import { useQuery } from '@tanstack/react-query'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import { getAdminCounts } from '@/lib/adminApi'
import styles from './Dashboard.module.css'

export default function Dashboard() {
  const countsQuery = useQuery({
    queryKey: ['admin-counts'],
    queryFn: getAdminCounts,
  })

  if (countsQuery.isPending) {
    return (
      <p className={styles.status} role="status">
        Cargando panel…
      </p>
    )
  }

  if (countsQuery.isError || !countsQuery.data) {
    return (
      <p className={styles.status} role="alert">
        No se pudo cargar el panel.
      </p>
    )
  }

  const cards = [
    { label: 'Borradores', value: countsQuery.data.draft },
    { label: 'Publicados', value: countsQuery.data.published },
    { label: 'Archivados', value: countsQuery.data.archived },
    { label: 'Usuarios', value: countsQuery.data.users },
  ]

  return (
    <div>
      <AdminPageHeader title="Dashboard" />
      <ul className={styles.grid}>
        {cards.map((card) => (
          <li key={card.label} className={styles.card}>
            <p className={styles.value}>{card.value}</p>
            <p className={styles.label}>{card.label}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}