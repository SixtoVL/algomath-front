import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminRow from '@/components/AdminRow/AdminRow'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import { ApiError } from '@/lib/api'
import { deleteAdminFile, getAdminFiles } from '@/lib/adminApi'
import styles from './Files.module.css'

function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  if (bytes >= 1024) return `${Math.round(bytes / 1024)} KB`
  return `${bytes} B`
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export default function Files() {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<number | null>(null)

  const filesQuery = useQuery({
    queryKey: ['admin-files'],
    queryFn: getAdminFiles,
  })

  function refresh() {
    void queryClient.invalidateQueries({ queryKey: ['admin-files'] })
  }

  async function handleDelete(id: number, name: string) {
    if (!window.confirm(`¿Eliminar "${name}"? Esta acción no se puede deshacer.`)) return
    setError(null)
    setPendingId(id)
    try {
      await deleteAdminFile(id)
      refresh()
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo eliminar el archivo. Inténtalo de nuevo.',
      )
    } finally {
      setPendingId(null)
    }
  }

  return (
    <div>
      <AdminPageHeader title="Archivos" />
      {error ? (
        <p className={styles.formError} role="alert">
          {error}
        </p>
      ) : null}
      {filesQuery.isPending ? <AdminSkeleton variant="rows" count={5} /> : null}
      {filesQuery.isError ? (
        <p className={styles.formError} role="alert">
          No se pudo cargar la lista de archivos.
        </p>
      ) : null}
      {filesQuery.data ? (
        filesQuery.data.files.length === 0 ? (
          <p className={styles.empty}>
            Aún no hay archivos. Sube imágenes o PDFs desde el editor de cursos.
          </p>
        ) : (
          <ul className={styles.list}>
            {filesQuery.data.files.map((file) => (
              <AdminRow
                key={file.id}
                title={file.name}
                meta={`${file.mime.startsWith('image/') ? 'Imagen' : 'PDF'} · ${formatSize(
                  file.size,
                )} · ${formatDate(file.created_at)}${
                  file.uploaded_by_name ? ` · ${file.uploaded_by_name}` : ''
                }`}
                action={
                  <>
                    {file.in_use ? (
                      <StatusBadge tone="info">En uso</StatusBadge>
                    ) : (
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pendingId === file.id}
                        onClick={() => void handleDelete(file.id, file.name)}
                      >
                        {pendingId === file.id ? 'Eliminando…' : 'Eliminar'}
                      </Button>
                    )}
                  </>
                }
              />
            ))}
          </ul>
        )
      ) : null}
    </div>
  )
}
