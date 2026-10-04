import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING, getAdminInvitations, getAdminUsers } from '@/lib/adminApi'
import styles from './Users.module.css'

export default function Users() {
  const [copied, setCopied] = useState(false)

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: getAdminUsers,
  })
  const invitationsQuery = useQuery({
    queryKey: ['admin-invitations'],
    queryFn: getAdminInvitations,
  })

  function copyExampleLink() {
    const link = `${window.location.origin}/register?token=ejemplo`
    void navigator.clipboard?.writeText(link).catch(() => undefined)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className={styles.page}>
      <AdminPageHeader
        title="Usuarios"
        actions={
          <Button variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
            Invitar usuario
          </Button>
        }
      />

      {usersQuery.isPending ? (
        <p className={styles.status} role="status">
          Cargando usuarios…
        </p>
      ) : usersQuery.isError || !usersQuery.data ? (
        <p className={styles.status} role="alert">
          No se pudieron cargar los usuarios.
        </p>
      ) : (
        <ul className={styles.list}>
          {usersQuery.data.map((user) => (
            <AdminRow
              key={user.id}
              title={user.name}
              meta={`${user.email} · ${user.role}`}
              action={<span className={styles.badge}>{user.status}</span>}
            />
          ))}
        </ul>
      )}

      <h2 className={styles.subtitle}>Invitaciones vigentes</h2>
      {invitationsQuery.isPending ? (
        <p className={styles.status} role="status">
          Cargando invitaciones…
        </p>
      ) : invitationsQuery.data && invitationsQuery.data.length > 0 ? (
        <ul className={styles.list}>
          {invitationsQuery.data.map((invitation) => (
            <AdminRow key={invitation.id} title={invitation.email} />
          ))}
        </ul>
      ) : (
        <p className={styles.status}>No hay invitaciones vigentes.</p>
      )}

      <Button variant="secondary" size="sm" onClick={copyExampleLink}>
        {copied ? '¡Link copiado!' : 'Copiar link de ejemplo'}
      </Button>
    </div>
  )
}