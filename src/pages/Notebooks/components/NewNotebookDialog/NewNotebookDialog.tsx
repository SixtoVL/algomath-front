import { useEffect, useRef, useState } from 'react'
import Button from '@/components/Button/Button'
import styles from './NewNotebookDialog.module.css'

interface NewNotebookDialogProps {
  open: boolean
  onClose: () => void
  onCreate: (title: string) => void
}

export default function NewNotebookDialog({ open, onClose, onCreate }: NewNotebookDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [title, setTitle] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      setTitle('')
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open ])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    function handleClose() {
      onClose()
    }
    function handleBackdrop(event: MouseEvent) {
      if (event.target === dialog) {
        onClose()
      }
    }
    dialog.addEventListener('close', handleClose)
    dialog.addEventListener('click', handleBackdrop)
    return () => {
      dialog.removeEventListener('close', handleClose)
      dialog.removeEventListener('click', handleBackdrop)
    }
  }, [onClose])

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault()
    if (!title.trim()) return
    onCreate(title)
  }

  return (
    <dialog ref={dialogRef} className={styles.dialog} aria-labelledby="new-notebook-title">
      <form className={styles.form} method="dialog" onSubmit={handleSubmit}>
        <h2 id="new-notebook-title" className={styles.title}>
          Nuevo cuaderno
        </h2>
        <input
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Ej. Cálculo 1"
          aria-label="Nombre del cuaderno"
          autoFocus
        />
        <div className={styles.actions}>
          <Button onClick={onClose} variant="secondary" size="sm">
            Cancelar
          </Button>
          <Button type="submit" variant="primary" size="sm">
            Crear
          </Button>
        </div>
      </form>
    </dialog>
  )
}
