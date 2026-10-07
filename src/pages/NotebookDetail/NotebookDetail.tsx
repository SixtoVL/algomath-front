import { useState } from 'react'
import { Link, useParams } from 'react-router'
import NotebookSheet from '@/components/NotebookSheet/NotebookSheet'
import StudioToolbar from '@/components/StudioToolbar/StudioToolbar'
import { STUDIO_DEFAULTS } from '@/lib/inkTools'
import type { StudioState } from '@/lib/inkTools'
import NotFound from '@/pages/NotFound/NotFound'
import { addPage, deletePage, getNotebook, updatePage } from '@/lib/notebooks'
import type { NotebookPage } from '@/lib/notebooks'
import PageStrip from './components/PageStrip/PageStrip'
import styles from './NotebookDetail.module.css'

export default function NotebookDetail() {
  const { id = '' } = useParams()
  const [version, setVersion] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const [studio, setStudio] = useState<StudioState>(STUDIO_DEFAULTS)
  const notebook = getNotebook(id)

  function refresh() {
    setVersion((v) => v + 1)
  }

  void version

  if (!notebook) {
    return <NotFound />
  }

  const pages = notebook.pages
  const activePage = pages[Math.min(activeIndex, Math.max(0, pages.length - 1))] ?? null

  function handleAddPage() {
    if (!notebook) return
    addPage(notebook.id, {})
    setActiveIndex(pages.length)
    refresh()
  }

  function handlePageChange(pageId: string, patch: Partial<Pick<NotebookPage, 'markdown' | 'strokes' | 'texts'>>) {
    if (!notebook) return
    updatePage(notebook.id, pageId, patch)
    refresh()
  }

  function handleDeletePage(pageId: string) {
    if (!notebook) return
    if (!window.confirm('¿Eliminar esta página?')) return
    deletePage(notebook.id, pageId)
    setActiveIndex(0)
    refresh()
  }

  return (
    <div className={styles.page}>
      <Link to="/cuadernos">← Mis cuadernos</Link>
      <header className={styles.header}>
        <h1 className={styles.title}>{notebook.title}</h1>
        <p className={styles.meta}>
          {notebook.courseSlug ? `Cuaderno del curso ${notebook.courseTitle ?? notebook.courseSlug}` : 'Cuaderno libre'} ·{' '}
          {pages.length}/{pages.length}
        </p>
        <button type="button" onClick={handleAddPage}>
          + Página
        </button>
      </header>

      {pages.length === 0 || !activePage ? (
        <div className={styles.empty}>
          <p>Cuaderno vacío. Añade tu primera hoja.</p>
          <button type="button" onClick={handleAddPage}>
            Añadir página en blanco
          </button>
        </div>
      ) : (
        <div className={styles.studio}>
          <PageStrip pages={pages} activeIndex={Math.min(activeIndex, pages.length - 1)} onSelect={setActiveIndex} />
          <div className={styles.sheetWrap}>
            <p className={styles.counter}>
              {Math.min(activeIndex, pages.length - 1) + 1} / {pages.length}
              {activePage.topicTitle ? ` · ${activePage.topicTitle}` : ''}
            </p>
            <NotebookSheet
              page={activePage}
              tool={studio.tool}
              color={studio.color}
              size={studio.size}
              onChange={(patch) => handlePageChange(activePage.id, patch)}
            />
            <button type="button" onClick={() => handleDeletePage(activePage.id)}>
              Eliminar página
            </button>
          </div>
          <StudioToolbar
            value={studio}
            onChange={setStudio}
            onUndo={() => handlePageChange(activePage.id, { strokes: activePage.strokes.slice(0, -1) })}
            onClear={() => handlePageChange(activePage.id, { strokes: [] })}
            canUndo={activePage.strokes.length > 0}
            layout="rail"
          />
        </div>
      )}
    </div>
  )
}
