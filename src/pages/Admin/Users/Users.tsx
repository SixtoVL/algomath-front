import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import { ApiError } from '@/lib/api'
import {
  createInvitation,
  deleteInvitation,
  getAdminInvitations,
  getAdminUsers,
  updateUser,
} from '@/lib/adminApi'
import styles from './Users.module.css'

export default function Users() {
  const queryClient = useQueryClient()
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'ADMIN' | 'USER'>('USER')
  const [inviteError, setInviteError] = useState<string | null>(null)
  const [inviteOk, setInviteOk] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: getAdminUsers,
  })
  const invitationsQuery = useQuery({
    queryKey: ['admin-invitations'],
    queryFn: getAdminInvitations,
  })

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin-users'] })
    void queryClient.invalidateQueries({ queryKey: ['admin-invitations'] })
  }

  function copyLink(token: string) {
    const link = `${window.location.origin}/register?token=${token}`
    void navigator.clipboard?.writeText(link).catch(() => undefined)
  }

  async function handleInvite(event: FormEvent) {
    event.preventDefault()
    const email = inviteEmail.trim()
    if (!email) return
    setInviteError(null)
    setInviteOk(null)
    setPending(true)
    try {
      const result = await createInvitation(email, inviteRole)
      setInviteEmail('')
      setInviteOk(`Invitación creada para ${result.invitation.email}.`)
      refresh()
      copyLink(result.registerToken)
    } catch (error) {
      setInviteError(
        error instanceof ApiError ? error.message : 'No se pudo crear la invitación.',
      )
    } finally {
      setPending(false)
    }
  }

  async function handleUserUpdate(
    id: number,
    input: { status?: 'ACTIVE' | 'DISABLED'; role?: 'ADMIN' | 'USER' },
  ) {
    try {
      await updateUser(id, input)
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

  async function handleRevoke(id: number) {
    try {
      await deleteInvitation(id)
      refresh()
    } catch {
      /* idem */
    }
  }

  return (
    <div className={styles.page}>
      <AdminPageHeader title="Usuarios" />

      {usersQuery.isPending ? (
        <AdminSkeleton variant="rows" count={2} />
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
              action={
                <>
                  <StatusBadge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {user.status === 'ACTIVE' ? 'Activo' : 'Deshabilitado'}
                  </StatusBadge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      handleUserUpdate(user.id, {
                        status: user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
                      })
                    }
                  >
                    {user.status === 'ACTIVE' ? 'Deshabilitar' : 'Activar'}
                  </Button>
                </>
              }
            />
          ))}
        </ul>
      )}

      <h2 className={styles.subtitle}>Invitar usuario</h2>
      <form className={styles.inviteForm} onSubmit={handleInvite}>
        {inviteError ? (
          <p className={styles.formError} role="alert">
            {inviteError}
          </p>
        ) : null}
        {inviteOk ? (
          <p className={styles.formOk} role="status">
            {inviteOk} Link copiado al portapapeles.
          </p>
        ) : null}
        <div className={styles.field}>
          <label className={styles.label} htmlFor="invite-email">
            Email
          </label>
          <input
            id="invite-email"
            className={styles.input}
            type="email"
            value={inviteEmail}
            onChange={(event) => setInviteEmail(event.target.value)}
            placeholder="nuevo@email.com"
            required
          />
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="invite-role">
            Rol
          </label>
          <select
            id="invite-role"
            className={styles.input}
            value={inviteRole}
            onChange={(event) => setInviteRole(event.target.value as 'ADMIN' | 'USER')}
          >
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
        </div>
        <Button variant="primary" size="sm" type="submit" disabled={pending}>
          {pending ? 'Enviando…' : 'Enviar invitación'}
        </Button>
      </form>

      <h2 className={styles.subtitle}>Invitaciones vigentes</h2>
      {invitationsQuery.isPending ? (
        <AdminSkeleton variant="rows" count={1} />
      ) : invitationsQuery.data && invitationsQuery.data.length > 0 ? (
        <ul className={styles.list}>
          {invitationsQuery.data.map((invitation) => (
            <AdminRow
              key={invitation.id}
              title={invitation.email}
              meta={invitation.role}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => handleRevoke(invitation.id)}
                >
                  Revocar
                </Button>
              }
            />
          ))}
        </ul>
      ) : (
        <p className={styles.status}>No hay invitaciones vigentes.</p>
      )}
    </div>
  )
}