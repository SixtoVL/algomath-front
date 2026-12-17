import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import Button from '@/components/Button/Button'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import { ApiError } from '@/lib/api'
import { useQueryClient } from '@tanstack/react-query'
import { PLAN_LABELS, resetUserPassword, updateUser } from '@/lib/adminApi'
import type { AdminUser, UserPlan } from '@/lib/adminApi'
import styles from './EditUserDialog.module.css'

interface EditUserDialogProps {
  user: AdminUser
  isSelf: boolean
  onClose: () => void
  onResetPassword: (email: string, tempPassword: string) => void
}

export default function EditUserDialog({
  user,
  isSelf,
  onClose,
  onResetPassword,
}: EditUserDialogProps) {
  const queryClient = useQueryClient()
  const dialogRef = useRef<HTMLDialogElement>(null)

  const [role, setRole] = useState(user.role)
  const [plan, setPlan] = useState<UserPlan>(user.plan)
  const [notebooks, setNotebooks] = useState(user.notebooks_enabled)
  const [maxDevices, setMaxDevices] = useState(user.max_devices)

  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmAction, setConfirmAction] = useState<'reset' | 'status' | null>(null)
  const [confirmPending, setConfirmPending] = useState(false)

  const dirty =
    role !== user.role ||
    plan !== user.plan ||
    notebooks !== user.notebooks_enabled ||
    maxDevices !== user.max_devices

  useEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    function handleCancel(event: Event) {
      if (pending) event.preventDefault()
    }
    function handleClose() {
      onClose()
    }
    function handleBackdrop(event: MouseEvent) {
      if (event.target === dialog && !pending) onClose()
    }
    dialog.addEventListener('cancel', handleCancel)
    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('click', handleBackdrop)
    return () => {
      dialog.removeEventListener('cancel', handleCancel)
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('click', handleBackdrop)
    }
  }, [pending, onClose])

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (!dirty || pending) return
    const patch: {
      role?: AdminUser['role']
      plan?: UserPlan
      notebooks_enabled?: boolean
      max_devices?: number
    } = {}
    if (role !== user.role) patch.role = role
    if (plan !== user.plan) patch.plan = plan
    if (notebooks !== user.notebooks_enabled) patch.notebooks_enabled = notebooks
    if (maxDevices !== user.max_devices) patch.max_devices = maxDevices
    setPending(true)
    setError(null)
    try {
      await updateUser(user.id, patch)
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] })
      onClose()
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudieron guardar los cambios. Inténtalo de nuevo.',
      )
    } finally {
      setPending(false)
    }
  }

  async function handleConfirm() {
    if (!confirmAction || confirmPending) return
    setConfirmPending(true)
    setError(null)
    try {
      if (confirmAction === 'reset') {
        const result = await resetUserPassword(user.id)
        onResetPassword(user.email, result.tempPassword)
      } else {
        await updateUser(user.id, {
          status: user.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE',
        })
        await queryClient.invalidateQueries({ queryKey: ['admin-users'] })
        onClose()
      }
      setConfirmAction(null)
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo completar la acción. Inténtalo de nuevo.',
      )
      setConfirmAction(null)
    } finally {
      setConfirmPending(false)
    }
  }

  const confirmTitle = confirmAction === 'reset' ? 'Restablecer contraseña' : 'Cambiar estado'
  const confirmMessage =
    confirmAction === 'reset'
      ? `¿Restablecer la contraseña de ${user.email}? Se generará una contraseña temporal y se cerrarán sus sesiones activas.`
      : user.status === 'ACTIVE'
        ? `¿Deshabilitar a ${user.email}? No podrá iniciar sesión y se cerrarán sus sesiones activas.`
        : `¿Activar a ${user.email}? Podrá iniciar sesión de nuevo.`

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="edit-user-title"
    >
      <form className={styles.form} onSubmit={handleSave}>
        <div>
          <h2 id="edit-user-title" className={styles.title}>
            Editar usuario
          </h2>
          <p className={styles.userLine}>
            {user.name} · {user.email}
          </p>
        </div>

        {error ? (
          <p className={styles.error} role="alert">
            {error}
          </p>
        ) : null}

        <div className={styles.field}>
          <label className={styles.label} htmlFor="edit-user-role">
            Rol
          </label>
          <select
            id="edit-user-role"
            className={styles.input}
            value={role}
            disabled={isSelf || pending}
            onChange={(event) => setRole(event.target.value as AdminUser['role'])}
          >
            <option value="USER">USER</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          {isSelf ? <p className={styles.hint}>No puedes cambiar tu propio rol.</p> : null}
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="edit-user-plan">
            Plan
          </label>
          <select
            id="edit-user-plan"
            className={styles.input}
            value={plan ?? ''}
            disabled={pending}
            onChange={(event) => setPlan((event.target.value || null) as UserPlan)}
          >
            <option value="">Sin plan</option>
            <option value="MONTHLY">{PLAN_LABELS.MONTHLY} ($150)</option>
            <option value="SEMESTRAL">{PLAN_LABELS.SEMESTRAL} ($750)</option>
            <option value="ANNUAL">{PLAN_LABELS.ANNUAL} ($1,250)</option>
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="edit-user-notebooks">
            Cuadernos
          </label>
          <label className={styles.checkRow} htmlFor="edit-user-notebooks">
            <input
              id="edit-user-notebooks"
              type="checkbox"
              checked={notebooks}
              disabled={pending}
              onChange={(event) => setNotebooks(event.target.checked)}
            />
            Habilitados para este usuario
          </label>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="edit-user-devices">
            Dispositivos simultáneos
          </label>
          <select
            id="edit-user-devices"
            className={styles.input}
            value={maxDevices}
            disabled={pending}
            onChange={(event) => setMaxDevices(Number(event.target.value))}
          >
            <option value={1}>1</option>
            <option value={2}>2</option>
            <option value={3}>3</option>
            <option value={4}>4</option>
            <option value={5}>5</option>
          </select>
        </div>

        <div className={styles.actions}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onClose}
            disabled={pending}
          >
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={pending || !dirty}>
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>

        <div className={styles.danger}>
          <p className={styles.dangerLabel}>Acciones</p>
          <div className={styles.dangerActions}>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending || confirmPending}
              onClick={() => setConfirmAction('reset')}
            >
              Restablecer contraseña
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={pending || confirmPending || isSelf}
              onClick={() => setConfirmAction('status')}
            >
              {user.status === 'ACTIVE' ? 'Deshabilitar' : 'Activar'}
            </Button>
          </div>
          {isSelf ? (
            <p className={styles.hint}>No puedes deshabilitar tu propia cuenta.</p>
          ) : null}
        </div>
      </form>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmAction === 'reset' ? 'Restablecer' : 'Confirmar'}
        pending={confirmPending}
        onConfirm={() => void handleConfirm()}
        onClose={() => setConfirmAction(null)}
      />
    </dialog>
  )
}
