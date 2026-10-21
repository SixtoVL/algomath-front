import { useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import Collapsible from '@/components/Collapsible/Collapsible'
import PhotoEditorDialog from '@/components/PhotoEditorDialog/PhotoEditorDialog'
import { PLAN_LABELS } from '@/lib/adminApi'
import { ApiError } from '@/lib/api'
import { changePassword, updateProfile, uploadAvatar, useSession } from '@/lib/auth'
import styles from './Profile.module.css'

const AVATAR_MIME_TYPES = ['image/png', 'image/jpeg', 'image/webp']

export default function Profile() {
  const queryClient = useQueryClient()
  const session = useSession()

  const [name, setName] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [pending, setPending] = useState(false)

  const [photoOpen, setPhotoOpen] = useState(false)
  const [avatarFile, setAvatarFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [photoError, setPhotoError] = useState<string | null>(null)
  const [photoNotice, setPhotoNotice] = useState<string | null>(null)
  const [photoRemoving, setPhotoRemoving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [newPw, setNewPw] = useState('')
  const [currentPw, setCurrentPw] = useState('')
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
  const previewSrc = user.avatar !== '' && user.avatar ? user.avatar : '/avatar.svg'
  const planLabel = user.plan ? (PLAN_LABELS[user.plan] ?? user.plan) : 'Sin plan'
  const memberSince = user.created_at
    ? new Date(user.created_at).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '—'

  async function refreshSession() {
    await queryClient.invalidateQueries({ queryKey: ['session'] })
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setSaved(false)
    setPending(true)
    try {
      await updateProfile({ name: currentName.trim() })
      await refreshSession()
      setSaved(true)
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'No se pudo guardar. Inténtalo de nuevo.',
      )
    } finally {
      setPending(false)
    }
  }

  function clearPhotoSelection() {
    if (photoPreview) {
      URL.revokeObjectURL(photoPreview)
    }
    setPhotoPreview(null)
    setAvatarFile(null)
  }

  function closePhotoEditor() {
    clearPhotoSelection()
    setPhotoOpen(false)
    setPhotoError(null)
  }

  function handleAvatarFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    clearPhotoSelection()
    setPhotoError(null)
    setPhotoNotice(null)
    if (!file) return
    if (!AVATAR_MIME_TYPES.includes(file.type)) {
      setPhotoError('Formato no admitido. Usa PNG, JPEG o WebP.')
      return
    }
    setAvatarFile(file)
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoOpen(true)
  }

  async function handlePhotoUploaded() {
    await refreshSession()
    setPhotoNotice('Foto actualizada.')
  }

  async function handlePhotoCropped(file: File) {
    await uploadAvatar(file, file.name)
    await handlePhotoUploaded()
  }

  async function handleAvatarRemove() {
    setPhotoError(null)
    setPhotoNotice(null)
    setPhotoRemoving(true)
    try {
      await updateProfile({ avatar: null })
      await refreshSession()
      setPhotoNotice('Foto quitada.')
    } catch (err) {
      setPhotoError(
        err instanceof ApiError ? err.message : 'No se pudo quitar la foto. Inténtalo de nuevo.',
      )
    } finally {
      setPhotoRemoving(false)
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
      await changePassword(newPw, user.must_change_password ? undefined : currentPw)
      setNewPw('')
      setCurrentPw('')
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

      <Collapsible title="Datos de cuenta" defaultOpen>
        <div className={styles.photoStack}>
          <div className={styles.viewport}>
            <img
              className={styles.viewportImg}
              src={previewSrc}
              alt={`Foto de ${user.name}`}
              draggable={false}
              onError={(event) => {
                if (event.currentTarget.src !== `${window.location.origin}/avatar.svg`) {
                  event.currentTarget.src = '/avatar.svg'
                }
              }}
            />
          </div>

          {photoError ? (
            <p className={styles.formError} role="alert">
              {photoError}
            </p>
          ) : null}
          {photoNotice ? (
            <p className={styles.formOk} role="status">
              {photoNotice}
            </p>
          ) : null}

          <div className={styles.actions}>
            <button className={styles.submitGhost} type="button" onClick={() => fileInputRef.current?.click()}>
              Editar foto de perfil
            </button>
            <button
              className={styles.submitGhost}
              type="button"
              disabled={photoRemoving || !user.avatar}
              onClick={() => void handleAvatarRemove()}
            >
              {photoRemoving ? 'Quitando…' : 'Quitar foto'}
            </button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className={styles.hiddenInput}
            onChange={handleAvatarFileChange}
          />

          <PhotoEditorDialog
            open={photoOpen}
            previewUrl={photoPreview}
            mimeType={avatarFile?.type ?? null}
            onClose={closePhotoEditor}
            onCropped={handlePhotoCropped}
          />
        </div>

        <p className={styles.email}>{user.email}</p>

        <dl className={styles.info}>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Rol</dt>
            <dd className={styles.infoValue}>{user.role}</dd>
          </div>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Plan</dt>
            <dd className={styles.infoValue}>{planLabel}</dd>
          </div>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Estado</dt>
            <dd className={styles.infoValue}>{user.status === 'ACTIVE' ? 'Activo' : 'Deshabilitado'}</dd>
          </div>
          <div className={styles.infoRow}>
            <dt className={styles.infoLabel}>Miembro desde</dt>
            <dd className={styles.infoValue}>{memberSince}</dd>
          </div>
        </dl>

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

          <button className={styles.submit} type="submit" disabled={pending}>
            {pending ? 'Guardando…' : 'Guardar cambios'}
          </button>
        </form>
      </Collapsible>

      <Collapsible title="Cambiar contraseña">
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

          {!user.must_change_password ? (
            <div className={styles.field}>
              <label className={styles.label} htmlFor="pw-current">
                Contraseña actual
              </label>
              <input
                id="pw-current"
                className={styles.input}
                type="password"
                autoComplete="current-password"
                value={currentPw}
                onChange={(event) => setCurrentPw(event.target.value)}
                required
              />
            </div>
          ) : null}

          <div className={styles.field}>
            <label className={styles.label} htmlFor="pw-new">
              Nueva contraseña
            </label>
            <input
              id="pw-new"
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
      </Collapsible>
    </div>
  )
}
