import Button from '@/components/Button/Button'
import SceneThumb from '@/components/SceneThumb/SceneThumb'
import type { Notebook } from '@/lib/notebooks'
import CardMenu from '@/components/CardMenu/CardMenu'
import styles from './NotebookCard.module.css'

interface NotebookCardProps {
  notebook: Notebook
  sortingEnabled: boolean
  dragging: boolean
  editing: boolean
  editingTitle: string
  onEditingTitleChange: (title: string) => void
  onStartEdit: (id: string, current: string) => void
  onSaveEdit: (id: string) => void
  onCancelEdit: () => void
  onDelete: (id: string) => void
  onTogglePin: (id: string) => void
  onMove: (id: string, direction: -1 | 1) => void
  onDragStart: (id: string) => void
  onDropOn: (id: string) => void
  onDragEnd: () => void
}

function updatedLabel(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short' })
}

export default function NotebookCard({
  notebook,
  sortingEnabled,
  dragging,
  editing,
  editingTitle,
  onEditingTitleChange,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  onTogglePin,
  onMove,
  onDragStart,
  onDropOn,
  onDragEnd,
}: NotebookCardProps) {
  const firstPage = notebook.pages[0]
  const firstScene = firstPage?.elements ?? []
  const initial = notebook.title.trim().charAt(0).toUpperCase() || '·'

  function handleMenuSelect(id: string) {
    switch (id) {
      case 'rename':
        onStartEdit(notebook.id, notebook.title)
        break
      case 'pin':
        onTogglePin(notebook.id)
        break
      case 'up':
        onMove(notebook.id, -1)
        break
      case 'down':
        onMove(notebook.id, 1)
        break
      case 'delete':
        onDelete(notebook.id)
        break
      default:
        break
    }
  }

  const menuItems = [
    { id: 'rename', label: 'Renombrar' },
    { id: 'pin', label: notebook.pinned ? 'Quitar pin' : 'Fijar arriba' },
    { id: 'up', label: 'Subir', disabled: !sortingEnabled },
    { id: 'down', label: 'Bajar', disabled: !sortingEnabled },
    { id: 'delete', label: 'Eliminar', danger: true },
  ]

  return (
    <li
      className={`${styles.card} ${notebook.pinned ? styles.cardPinned : ''} ${dragging ? styles.cardDragging : ''}`}
      draggable={sortingEnabled}
      onDragStart={() => onDragStart(notebook.id)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => onDropOn(notebook.id)}
      onDragEnd={onDragEnd}
    >
      <div className={styles.cover}>
        {firstScene.length > 0 ? (
          <SceneThumb
            elements={firstScene}
            files={firstPage?.files}
            width={320}
            height={140}
            label={`Portada ${notebook.title}`}
          />
        ) : (
          <span className={styles.coverEmpty} aria-hidden="true">
            {initial}
          </span>
        )}
      </div>
      <div className={styles.badgeRow}>
        <span className={styles.badge}>{notebook.courseSlug ? 'Curso' : 'Libre'}</span>
        {notebook.pinned ? (
          <span className={styles.pinBadge} title="Fijado" aria-label="Cuaderno fijado">
            📌
          </span>
        ) : null}
      </div>
      {editing ? (
        <input
          className={styles.renameInput}
          value={editingTitle}
          onChange={(e) => onEditingTitleChange(e.target.value)}
          aria-label="Nuevo título"
        />
      ) : (
        <p className={styles.title}>{notebook.title}</p>
      )}
      <p className={styles.meta}>
        {notebook.courseSlug ? `${notebook.courseTitle ?? notebook.courseSlug} · ` : ''}
        {notebook.pages.length} páginas · {updatedLabel(notebook.updatedAt)}
      </p>
      <div className={styles.actions}>
        <Button to={`/cuadernos/${notebook.id}`} variant="primary" size="sm">
          Abrir
        </Button>
        {editing ? (
          <>
            <Button onClick={() => onSaveEdit(notebook.id)} variant="primary" size="sm">
              Guardar
            </Button>
            <Button onClick={onCancelEdit} variant="secondary" size="sm">
              Cancelar
            </Button>
          </>
        ) : (
          <CardMenu label={`Opciones de ${notebook.title}`} items={menuItems} onSelect={handleMenuSelect} />
        )}
      </div>
    </li>
  )
}
