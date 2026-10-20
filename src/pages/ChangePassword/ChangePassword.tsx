import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/lib/api'
import { changePassword, useSession } from '@/lib/auth'
import styles from './ChangePassword.module.css'

export default function ChangePassword() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const session = useSession()

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (password !== confirm) {
      setError('Las contraseñas no coinciden.')
      return
    }
    setError(null)
    setPending(true)
    try {
      await changePassword(password)
      await queryClient.invalidateQueries({ queryKey: ['session'] })
      const role = session.data?.user.role
      navigate(role === 'ADMIN' ? '/admin' : '/cursos', { replace: true })
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Cuenta nueva</p>
        <h1 className={styles.title}>Cambia tu contraseña</h1>
        <p className={styles.lead}>
          Por seguridad, debes definir una contraseña propia antes de continuar.
        </p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error ? (
            <p className={styles.formError} role="alert">
              {error}
            </p>
          ) : null}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="new-password">
              Nueva contraseña
            </label>
            <input
              id="new-password"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="confirm-password">
              Confirmar contraseña
            </label>
            <input
              id="confirm-password"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              placeholder="Repite la contraseña"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <button className={styles.submit} type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar contraseña'}
          </button>
        </form>
      </div>
    </div>
  )
}
