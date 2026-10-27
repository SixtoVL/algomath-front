import { useEffect, useRef, useState } from 'react'
import {
  createNotebook,
  deleteNotebook,
  listNotebooks,
  renameNotebook,
  reorderNotebooks,
  subscribe,
  togglePin,
} from '@/lib/notebooks'
import type { Notebook, NotebookSort } from '@/lib/notebooks'
import NewNotebookDialog from './components/NewNotebookDialog/NewNotebookDialog'
import NotebookCard from './components/NotebookCard/NotebookCard'
import styles from './Notebooks.module.css'

const SORT_OPTIONS: { value: NotebookSort; label: string }[] = [
  { value: 'manual', label: 'Personalizado' },
  { value: 'recent', label: 'Recientes' },
  { value: 'name', label: 'Nombre' },
  { value: 'course', label: 'Por curso' },
]

export default function Notebooks() {
  const [sort, setSort] = useState<NotebookSort>('manual')
  const [items, setItems] = useState<Notebook[]>([])
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    let cancelled = false
    void listNotebooks(sort).then((next) => {
      if (!cancelled) setItems(next)
    })
    const unsubscribe = subscribe(() => {
      void listNotebooks(sort).then((next) => {
        if (!cancelled) setItems(next)
      })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [sort])

  function handleSortChange(next: NotebookSort) {
    setSort(next)
  }

  async function handleCreate(title: string) {
    if (!title.trim()) return
    await createNotebook(title)
    setDialogOpen(false)
    fabRef.current?.focus()
  }

  function handleDelete(id: string) {
    if (!window.confirm('¿Eliminar este cuaderno y sus páginas?')) return
    void deleteNotebook(id)
  }

  function startEdit(id: string, current: string) {
    setEditingId(id)
    setEditingTitle(current)
  }

  async function handleRename(id: string) {
    await renameNotebook(id, editingTitle)
    setEditingId(null)
  }

  async function handleTogglePin(id: string) {
    await togglePin(id)
  }

  function handleMove(id: string, direction: -1 | 1) {
    const ids = items.map((item) => item.id)
    const from = ids.indexOf(id)
    const to = from + direction
    if (from < 0 || to < 0 || to >= ids.length) return
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    void reorderNotebooks(ids)
    if (sort !== 'manual') {
      setSort('manual')
    }
  }

  function handleDropOn(targetId: string) {
    if (!dragId || dragId === targetId) return
    const ids = items.map((item) => item.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0) return
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    void reorderNotebooks(ids)
    if (sort !== 'manual') {
      setSort('manual')
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Cuadernos</h1>
        <p className={styles.lead}>
          Tus apuntes por curso y cuadernos libres. Si inicias sesión, se sincronizan entre
          dispositivos.
        </p>
      </header>

      <div className={styles.toolbar}>
        <button
          ref={fabRef}
          type="button"
          className={styles.fab}
          onClick={() => setDialogOpen(true)}
          aria-haspopup="dialog"
        >
          <span aria-hidden="true" className={styles.fabIcon}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 1v12M1 7h12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        </span>{' '}
        Nuevo
        </button>
        <label className={styles.sortLabel}>
          Ordenar por:
          <select
            className={styles.select}
            value={sort}
            onChange={(e) => handleSortChange(e.target.value as NotebookSort)}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {items.length === 0 ? (
        <p className={styles.empty}>Aún no tienes cuadernos. Crea uno o abre un curso y crea su cuaderno.</p>
      ) : (
        <ul className={styles.grid}>
          {items.map((notebook) => (
            <NotebookCard
              key={notebook.id}
              notebook={notebook}
              sortingEnabled={sort === 'manual'}
              dragging={dragId === notebook.id}
              editing={editingId === notebook.id}
              editingTitle={editingTitle}
              onEditingTitleChange={setEditingTitle}
              onStartEdit={startEdit}
              onSaveEdit={handleRename}
              onCancelEdit={() => setEditingId(null)}
              onDelete={handleDelete}
              onTogglePin={handleTogglePin}
              onMove={handleMove}
              onDragStart={setDragId}
              onDropOn={handleDropOn}
              onDragEnd={() => setDragId(null)}
            />
          ))}
        </ul>
      )}
      <NewNotebookDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreate={handleCreate}
      />
    </div>
  )
}
