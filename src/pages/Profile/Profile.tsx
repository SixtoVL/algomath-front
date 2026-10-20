import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { ApiError } from '@/lib/api'
import { changePassword, updateProfile, useSession } from '@/lib/auth'
import styles from './Profile.module.css'

export default function Profile() {
  const queryClient = useQueryClient()
  const session = useSession()

  const [name, setName] = useState<string | null>(null)
  const [avatar, setAvatar] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)

  const [newPw, setNewPw] = useState('')
  const [confirmPw, setConfirmPw] = useState('')
  const [pwError, setPwError] = useState<string | null>(null)
  const [pwSaved, setPwSaved] = useState(false)
  const [pwPending, setPwPending] = useState(false)

  if (session.isPending) {
    return (
      <p className={styles.status} role="status">
        Cargando perfil…
      </p>
    )
  }

  if (session.isError || !session.data) {
    return (
      <p className={styles.status} role="alert">
        No se pudo cargar el perfil.
      </p>
    )
  }

  const user = session.data.user
  const currentName = name ?? user.name
  const avatarInput = avatar ?? user.avatar ?? ''
  const previewSrc = avatarInput.trim() !== '' ? avatarInput : '/avatar.svg'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    setPending(true)
    try {
      await updateProfile({
        name: currentName.trim(),
        avatar: avatarInput.trim() !== '' ? avatarInput.trim() : undefined,
      })
      await queryClient.invalidateQueries({ queryKey: ['session'] })
      setSaved(true)
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar. Inténtalo de nuevo.',
      )
    } finally {
      setPending(false)
    }
  }

  async function handlePasswordChange(event: FormEvent) {
    event.preventDefault()
    if (newPw !== confirmPw) {
      setPwError('Las contraseñas no coinciden.')
      return
    }
    setPwError(null)
    setPwSaved(false)
    setPwPending(true)
    try {
      await changePassword(newPw)
      setNewPw('')
      setConfirmPw('')
      setPwSaved(true)
    } catch (err) {
      setPwError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo cambiar la contraseña. Inténtalo de nuevo.',
      )
    } finally {
      setPwPending(false)
    }
  }

  return (
    <div className={styles.page}>
      <p className={styles.eyebrow}>Cuenta</p>
      <h1 className={styles.title}>Mi perfil</h1>

      <div className={styles.card}>
        <img
          className={styles.photo}
          src={previewSrc}
          alt={`Foto de ${user.name}`}
          width={160}
          height={160}
        />
        <p className={styles.email}>{user.email}</p>

        <form className={styles.form} onSubmit={handleSubmit}>
          {error ? (
            <p className={styles.formError} role="alert">
              {error}
            </p>
          ) : null}
          {saved ? (
            <p className={styles.formOk} role="status">
              Perfil guardado.
            </p>
          ) : null}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="profile-name">
              Nombre
            </label>
            <input
              id="profile-name"
              className={styles.input}
              value={currentName}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={120}
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="profile-avatar">
              Foto (URL temporal)
            </label>
            <input
              id="profile-avatar"
              className={styles.input}
              type="url"
              value={avatarInput}
              onChange={(event) => setAvatar(event.target.value)}
              placeholder="https://…"
            />
            <p className={styles.hint}>
              Temporal: la subida de archivo llega con el backend.
            </p>
          </div>

          <button className={styles.submit} type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>
      </div>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Cambiar contraseña</h2>
        <form className={styles.form} onSubmit={handlePasswordChange}>
          {pwError ? (
            <p className={styles.formError} role="alert">
              {pwError}
            </p>
          ) : null}
          {pwSaved ? (
            <p className={styles.formOk} role="status">
              Contraseña actualizada.
            </p>
          ) : null}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="pw-current">
              Nueva contraseña
            </label>
            <input
              id="pw-current"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={newPw}
              onChange={(event) => setNewPw(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="pw-confirm">
              Confirmar contraseña
            </label>
            <input
              id="pw-confirm"
              className={styles.input}
              type="password"
              autoComplete="new-password"
              value={confirmPw}
              onChange={(event) => setConfirmPw(event.target.value)}
              minLength={8}
              required
            />
          </div>

          <button className={styles.submit} type="submit" disabled={pwPending}>
            {pwPending ? 'Guardando…' : 'Cambiar contraseña'}
          </button>
        </form>
      </div>
    </div>
  )
}