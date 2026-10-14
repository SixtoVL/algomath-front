import { useRef, useState } from 'react'
import {
  createNotebook,
  deleteNotebook,
  listNotebooks,
  renameNotebook,
  reorderNotebooks,
  togglePin,
} from '@/lib/notebooks'
import type { NotebookSort } from '@/lib/notebooks'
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
  const [items, setItems] = useState(() => listNotebooks('manual'))
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const fabRef = useRef<HTMLButtonElement>(null)

  function refresh(nextSort: NotebookSort = sort) {
    setItems(listNotebooks(nextSort))
  }

  function handleSortChange(next: NotebookSort) {
    setSort(next)
    refresh(next)
  }

  function handleCreate(title: string) {
    if (!title.trim()) return
    createNotebook(title)
    setDialogOpen(false)
    fabRef.current?.focus()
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

  function handleTogglePin(id: string) {
    togglePin(id)
    refresh()
  }

  function handleMove(id: string, direction: -1 | 1) {
    const ids = items.map((item) => item.id)
    const from = ids.indexOf(id)
    const to = from + direction
    if (from < 0 || to < 0 || to >= ids.length) return
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    reorderNotebooks(ids)
    if (sort !== 'manual') {
      setSort('manual')
      refresh('manual')
      return
    }
    refresh()
  }

  function handleDropOn(targetId: string) {
    if (!dragId || dragId === targetId) return
    const ids = items.map((item) => item.id)
    const from = ids.indexOf(dragId)
    const to = ids.indexOf(targetId)
    if (from < 0 || to < 0) return
    const [moved] = ids.splice(from, 1)
    ids.splice(to, 0, moved)
    reorderNotebooks(ids)
    refresh('manual')
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1 className={styles.title}>Cuadernos</h1>
        <p className={styles.lead}>Tus apuntes por curso y cuadernos libres. Se guardan en este navegador (fase 1).</p>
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
