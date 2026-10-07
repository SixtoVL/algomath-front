import { useState } from 'react'
import { Link } from 'react-router'
import Button from '@/components/Button/Button'
import { createNotebook, deleteNotebook, listNotebooks, renameNotebook } from '@/lib/notebooks'
import styles from './Notebooks.module.css'

export default function Notebooks() {
  const [items, setItems] = useState(listNotebooks)
  const [title, setTitle] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  function refresh() {
    setItems(listNotebooks())
  }

  function handleCreate() {
    if (!title.trim()) return
    createNotebook(title)
    setTitle('')
    refresh()
  }

  function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este cuaderno y sus páginas?')) return
    deleteNotebook(id)
    refresh()
  }

  function startEdit(id: string, current: string) {
    setEditingId(id)
    setEditingTitle(current)
  }

  function handleRename(id: string) {
    renameNotebook(id, editingTitle)
    setEditingId(null)
    refresh()
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Cuadernos</h1>
        <p className={styles.lead}>Tus apuntes por curso y cuadernos libres. Se guardan en este navegador (fase 1).</p>
      </header>

      <div className={styles.form}>
        <input
          className={styles.input}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Nuevo cuaderno libre…"
          aria-label="Título del nuevo cuaderno"
        />
        <Button onClick={handleCreate}>Nuevo cuaderno</Button>
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>Aún no tienes cuadernos. Crea uno o abre un curso y crea su cuaderno.</p>
      ) : (
        <ul className={styles.grid}>
          {items.map((notebook) => (
            <li key={notebook.id} className={styles.card}>
              <p className={styles.cardTitle}>{notebook.title}</p>
              <p className={styles.cardMeta}>
                {notebook.courseSlug ? `Curso: ${notebook.courseTitle ?? notebook.courseSlug}` : 'Cuaderno libre'} ·{' '}
                {notebook.pages.length} páginas
              </p>
              <div className={styles.cardActions}>
                <Link to={`/cuadernos/${notebook.id}`}>Abrir</Link>
                {editingId === notebook.id ? (
                  <>
                    <input
                      className={styles.input}
                      value={editingTitle}
                      onChange={(e) => setEditingTitle(e.target.value)}
                      aria-label="Nuevo título"
                    />
                    <button type="button" onClick={() => handleRename(notebook.id)}>
                      Guardar
                    </button>
                    <button type="button" onClick={() => setEditingId(null)}>
                      Cancelar
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => startEdit(notebook.id, notebook.title)}>
                    Renombrar
                  </button>
                )}
                <button type="button" onClick={() => handleDelete(notebook.id)}>
                  Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
