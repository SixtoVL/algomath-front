import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import { ApiError } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { createAdminUser, getAdminUsers, PLAN_LABELS } from '@/lib/adminApi'
import type { AdminUser, UserPlan } from '@/lib/adminApi'
import EditUserDialog from './components/EditUserDialog/EditUserDialog'
import styles from './Users.module.css'

function copyToClipboard(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => undefined)
}

function userMeta(user: AdminUser): string {
  const plan = user.plan ? PLAN_LABELS[user.plan] : 'Sin plan'
  return [
    user.email,
    user.role,
    plan,
    `Cuadernos ${user.notebooks_enabled ? 'sí' : 'no'}`,
    `${user.max_devices} disp.`,
  ].join(' · ')
}

export default function Users() {
  const queryClient = useQueryClient()
  const session = useSession()

  const [formOpen, setFormOpen] = useState(false)
  const [newEmail, setNewEmail] = useState('')
  const [newName, setNewName] = useState('')
  const [newRole, setNewRole] = useState<'ADMIN' | 'USER'>('USER')
  const [newPlan, setNewPlan] = useState<UserPlan>(null)
  const [newNotebooks, setNewNotebooks] = useState(true)
  const [formError, setFormError] = useState<string | null>(null)
  const [formPending, setFormPending] = useState(false)

  const [editingId, setEditingId] = useState<number | null>(null)

  const [createdInfo, setCreatedInfo] = useState<{
    email: string
    tempPassword: string
  } | null>(null)
  const [resetInfo, setResetInfo] = useState<{
    email: string
    tempPassword: string
  } | null>(null)

  const usersQuery = useQuery({
    queryKey: ['admin-users'],
    queryFn: getAdminUsers,
  })

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin-users'] })
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    setFormPending(true)
    try {
      const result = await createAdminUser({
        email: newEmail.trim(),
        name: newName.trim(),
        role: newRole,
        plan: newPlan,
        notebooks_enabled: newNotebooks,
      })
      setCreatedInfo({ email: result.user.email, tempPassword: result.tempPassword })
      setNewEmail('')
      setNewName('')
      setNewRole('USER')
      setNewPlan(null)
      setNewNotebooks(true)
      setFormOpen(false)
      refresh()
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : 'No se pudo crear el usuario.',
      )
    } finally {
      setFormPending(false)
    }
  }

  function handleResetPassword(email: string, tempPassword: string) {
    setResetInfo({ email, tempPassword })
    setEditingId(null)
  }

  const editingUser =
    editingId !== null && usersQuery.data
      ? (usersQuery.data.find((user) => user.id === editingId) ?? null)
      : null

  return (
    <div className={styles.page}>
      <AdminPageHeader
        title="Usuarios"
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => setFormOpen((open) => !open)}
          >
            {formOpen ? 'Cancelar' : 'Nuevo usuario'}
          </Button>
        }
      />

      {createdInfo ? (
        <div className={styles.tempBanner} role="status">
          <p>
            <strong>Usuario creado:</strong> {createdInfo.email}
          </p>
          <p>
            Contraseña temporal:{' '}
            <code className={styles.tempPassword}>{createdInfo.tempPassword}</code>
          </p>
          <p className={styles.tempHint}>
            Solo se muestra una vez. Pásala al usuario para que inicie sesión y la
            cambie.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => copyToClipboard(createdInfo.tempPassword)}
          >
            Copiar contraseña
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setCreatedInfo(null)}>
            Cerrar
          </Button>
        </div>
      ) : null}

      {resetInfo ? (
        <div className={styles.tempBanner} role="status">
          <p>
            <strong>Contraseña restablecida para:</strong> {resetInfo.email}
          </p>
          <p>
            Nueva contraseña temporal:{' '}
            <code className={styles.tempPassword}>{resetInfo.tempPassword}</code>
          </p>
          <p className={styles.tempHint}>
            Solo se muestra una vez. El usuario deberá cambiarla al iniciar sesión.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => copyToClipboard(resetInfo.tempPassword)}
          >
            Copiar contraseña
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setResetInfo(null)}>
            Cerrar
          </Button>
        </div>
      ) : null}

      {formOpen ? (
        <form className={styles.createUserForm} onSubmit={handleCreate}>
          {formError ? (
            <p className={styles.formError} role="alert">
              {formError}
            </p>
          ) : null}
          <div className={styles.field}>
            <label className={styles.label} htmlFor="user-email">
              Email
            </label>
            <input
              id="user-email"
              className={styles.input}
              type="email"
              value={newEmail}
              onChange={(event) => setNewEmail(event.target.value)}
              placeholder="nuevo@email.com"
              required
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="user-name">
              Nombre
            </label>
            <input
              id="user-name"
              className={styles.input}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="Nombre completo"
              required
              maxLength={120}
            />
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="user-role">
              Rol
            </label>
            <select
              id="user-role"
              className={styles.input}
              value={newRole}
              onChange={(event) => setNewRole(event.target.value as 'ADMIN' | 'USER')}
            >
              <option value="USER">USER</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="user-plan">
              Plan
            </label>
            <select
              id="user-plan"
              className={styles.input}
              value={newPlan ?? ''}
              onChange={(event) =>
                setNewPlan((event.target.value || null) as UserPlan)
              }
            >
              <option value="">Sin plan</option>
              <option value="MONTHLY">Mensual ($150)</option>
              <option value="SEMESTRAL">Semestral ($750)</option>
              <option value="ANNUAL">Anual ($1,250)</option>
            </select>
          </div>
          <div className={styles.field}>
            <label className={styles.label} htmlFor="user-notebooks">
              Cuadernos
            </label>
            <input
              id="user-notebooks"
              type="checkbox"
              checked={newNotebooks}
              onChange={(event) => setNewNotebooks(event.target.checked)}
            />
          </div>
          <Button variant="primary" size="sm" type="submit" disabled={formPending}>
            {formPending ? 'Creando…' : 'Crear usuario'}
          </Button>
        </form>
      ) : null}

      {usersQuery.isPending ? (
        <AdminSkeleton variant="rows" count={3} />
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
              meta={userMeta(user)}
              action={
                <>
                  <StatusBadge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {user.status === 'ACTIVE' ? 'Activo' : 'Deshabilitado'}
                  </StatusBadge>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setEditingId(user.id)}
                  >
                    Editar
                  </Button>
                </>
              }
            />
          ))}
        </ul>
      )}

      {editingUser ? (
        <EditUserDialog
          key={editingUser.id}
          user={editingUser}
          isSelf={editingUser.id === session.data?.user.id}
          onClose={() => setEditingId(null)}
          onResetPassword={handleResetPassword}
        />
      ) : null}
    </div>
  )
}
