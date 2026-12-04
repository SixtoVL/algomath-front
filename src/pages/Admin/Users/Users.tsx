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
import {
  createAdminUser,
  getAdminUsers,
  resetUserPassword,
  updateUser,
} from '@/lib/adminApi'
import type { UserPlan } from '@/lib/adminApi'
import styles from './Users.module.css'

function copyToClipboard(text: string) {
  void navigator.clipboard?.writeText(text).catch(() => undefined)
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

  async function handleToggleStatus(
    id: number,
    current: 'ACTIVE' | 'DISABLED',
    email: string,
  ) {
    const message =
      current === 'ACTIVE'
        ? `¿Deshabilitar a ${email}? No podrá iniciar sesión y se cerrarán sus sesiones activas.`
        : `¿Activar a ${email}? Podrá iniciar sesión de nuevo.`
    if (!window.confirm(message)) return
    try {
      await updateUser(id, { status: current === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

  async function handleResetPassword(id: number, email: string) {
    if (
      !window.confirm(
        `¿Restablecer la contraseña de ${email}? Se generará una contraseña temporal y se cerrarán sus sesiones activas.`,
      )
    ) {
      return
    }
    try {
      const result = await resetUserPassword(id)
      setResetInfo({ email, tempPassword: result.tempPassword })
    } catch {
      /* silencioso */
    }
  }

  async function handleRoleChange(id: number, role: 'ADMIN' | 'USER') {
    try {
      await updateUser(id, { role })
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

  async function handlePlanChange(id: number, plan: UserPlan) {
    try {
      await updateUser(id, { plan })
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

  async function handleNotebooksChange(id: number, notebooksEnabled: boolean) {
    try {
      await updateUser(id, { notebooks_enabled: notebooksEnabled })
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

  async function handleMaxDevicesChange(id: number, maxDevices: number) {
    try {
      await updateUser(id, { max_devices: maxDevices })
      refresh()
    } catch {
      /* el error se refleja al no cambiar la lista */
    }
  }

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
              meta={user.email}
              action={
                <>
                  <StatusBadge tone={user.status === 'ACTIVE' ? 'success' : 'danger'}>
                    {user.status === 'ACTIVE' ? 'Activo' : 'Deshabilitado'}
                  </StatusBadge>
                  <select
                    className={`${styles.planSelect} ${user.role === 'ADMIN' ? styles.planSelectActive : ''}`}
                    value={user.role}
                    disabled={user.id === session.data?.user.id}
                    onChange={(event) =>
                      void handleRoleChange(user.id, event.target.value as 'ADMIN' | 'USER')
                    }
                    aria-label={`Rol de ${user.name}`}
                  >
                    <option value="USER">USER</option>
                    <option value="ADMIN">ADMIN</option>
                  </select>
                  <select
                    className={`${styles.planSelect} ${user.plan ? styles.planSelectActive : ''}`}
                    value={user.plan ?? ''}
                    onChange={(event) =>
                      void handlePlanChange(user.id, (event.target.value || null) as UserPlan)
                    }
                    aria-label={`Plan de ${user.name}`}
                  >
                    <option value="">Sin plan</option>
                    <option value="MONTHLY">Mensual</option>
                    <option value="SEMESTRAL">Semestral</option>
                    <option value="ANNUAL">Anual</option>
                  </select>
                  <select
                    className={`${styles.planSelect} ${user.notebooks_enabled ? styles.planSelectActive : ''}`}
                    value={user.notebooks_enabled ? 'on' : 'off'}
                    onChange={(event) =>
                      void handleNotebooksChange(user.id, event.target.value === 'on')
                    }
                    aria-label={`Cuadernos de ${user.name}`}
                  >
                    <option value="on">Cuadernos: sí</option>
                    <option value="off">Cuadernos: no</option>
                  </select>
                  <select
                    className={`${styles.planSelect} ${user.max_devices !== 2 ? styles.planSelectActive : ''}`}
                    value={user.max_devices}
                    onChange={(event) =>
                      void handleMaxDevicesChange(user.id, Number(event.target.value))
                    }
                    aria-label={`Dispositivos de ${user.name}`}
                  >
                    <option value={1}>Dispositivos: 1</option>
                    <option value={2}>Dispositivos: 2</option>
                    <option value={3}>Dispositivos: 3</option>
                    <option value={4}>Dispositivos: 4</option>
                    <option value={5}>Dispositivos: 5</option>
                  </select>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => void handleResetPassword(user.id, user.email)}
                  >
                    Restablecer clave
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      void handleToggleStatus(user.id, user.status, user.email)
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
    </div>
  )
}
