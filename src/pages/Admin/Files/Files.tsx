import { useRef, useState } from 'react'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { uploadImageFile } from '@/lib/adminApi'
import styles from './Files.module.css'

export default function Files() {
  const fileRef = useRef<HTMLInputElement>(null)
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function handleFile(file: File | undefined) {
    if (!file) return
    setError(null)
    setUploadedUrl(null)
    setPending(true)
    try {
      const uploaded = await uploadImageFile(file)
      setUploadedUrl(uploaded.url)
    } catch {
      setError('No se pudo subir la imagen. Revisa el tipo y el tamaño.')
    } finally {
      setPending(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  return (
    <div>
      <AdminPageHeader title="Imágenes" />
      <div className={styles.uploader}>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className={styles.file}
          aria-label="Subir imagen"
          disabled={pending}
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
        {pending ? (
          <p className={styles.status} role="status">
            Subiendo…
          </p>
        ) : null}
        {error ? (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        ) : null}
        {uploadedUrl ? (
          <p className={styles.formOk} role="status">
            Subida lista: <code className={styles.code}>{uploadedUrl}</code>
          </p>
        ) : null}
      </div>
      <p className={styles.empty}>
        Pega la URL en el editor o en la portada del curso.
      </p>
      <div className={styles.actions}>
        <Button to="/admin/cursos/nuevo" variant="secondary" size="sm">
          Ir al editor
        </Button>
      </div>
    </div>
  )
}