import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING } from '@/lib/adminApi'
import styles from './Files.module.css'

export default function Files() {
  return (
    <div>
      <AdminPageHeader
        title="Imágenes"
        actions={
          <Button variant="secondary" size="sm" disabled title={BACKEND_PENDING}>
            Subir imagen
          </Button>
        }
      />
      <p className={styles.empty}>
        Aún no hay imágenes. La subida se habilita con el backend.
      </p>
    </div>
  )
}