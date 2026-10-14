import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import ExcalidrawBoard from '@/components/ExcalidrawBoard/ExcalidrawBoard'
import NotFound from '@/pages/NotFound/NotFound'
import { addPage, deletePage, getNotebook, updatePageScene } from '@/lib/notebooks'
import type { ExcalidrawElement } from '@/lib/notebooks'
import PageStrip from './components/PageStrip/PageStrip'
import styles from './NotebookDetail.module.css'

const SIDEBAR_KEY = 'algomath.notebook-sidebar-open'

function initialSidebarOpen(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) !== '0'
  } catch {
    return true
  }
}

export default function NotebookDetail() {
  const { id = '' } = useParams()
  const [version, setVersion] = useState(0)
  const [activeIndex, setActiveIndex] = useState(0)
  const [thumbsOpen, setThumbsOpen] = useState(initialSidebarOpen)
  const notebook = getNotebook(id)

  function refresh() {
    setVersion((v) => v + 1)
  }

  void version

  if (!notebook) {
    return <NotFound />
  }

  const pages = notebook.pages
  const clampedIndex = Math.min(activeIndex, Math.max(0, pages.length - 1))
  const activePage = pages[clampedIndex] ?? null

  function handleAddPage() {
    if (!notebook) return
    addPage(notebook.id, {})
    setActiveIndex(pages.length)
    refresh()
  }

  function handleSceneChange(pageId: string, elements: ExcalidrawElement[]) {
    if (!notebook) return
    updatePageScene(notebook.id, pageId, elements)
    refresh()
  }

  function handleDeleteActivePage() {
    if (!notebook || !activePage) return
    if (!window.confirm('¿Eliminar esta página?')) return
    deletePage(notebook.id, activePage.id)
    setActiveIndex(0)
    refresh()
  }

  function toggleThumbs() {
    setThumbsOpen((open) => {
      const next = !open
      try {
        localStorage.setItem(SIDEBAR_KEY, next ? '1' : '0')
      } catch {
        /* almacenamiento no disponible */
      }
      return next
    })
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link to="/cuadernos" className={styles.back}>
          <span aria-hidden="true">←</span> Mis cuadernos
        </Link>
        <h1 className={styles.title}>{notebook.title}</h1>
        <button
          type="button"
          className={styles.thumbsBtn}
          onClick={toggleThumbs}
          aria-expanded={thumbsOpen}
          title={thumbsOpen ? 'Ocultar miniaturas' : 'Mostrar miniaturas'}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
            <rect x="4.5" y="1.5" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
            <rect x="1.5" y="4.5" width="10" height="10" rx="1.5" fill="var(--color-bg)" stroke="currentColor" strokeWidth="1.5" />
            <path d="M4 8h5M4 10.5h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          </svg>
        </button>
        <div className={styles.pager}>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
            disabled={clampedIndex <= 0}
            aria-label="Hoja anterior"
          >
            ‹
          </button>
          <span>
            {pages.length === 0 ? 0 : clampedIndex + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={() => setActiveIndex((i) => Math.min(pages.length - 1, i + 1))}
            disabled={clampedIndex >= pages.length - 1}
            aria-label="Hoja siguiente"
          >
            ›
          </button>
        </div>
        <Button onClick={handleAddPage} variant="primary" size="sm">
          + Página
        </Button>
        {activePage ? (
          <button type="button" className={styles.dangerBtn} onClick={handleDeleteActivePage}>
            Eliminar
          </button>
        ) : null}
      </header>

      {pages.length === 0 || !activePage ? (
        <div className={styles.empty}>
          <p>Cuaderno vacío. Añade tu primera hoja.</p>
          <Button onClick={handleAddPage} variant="primary" size="sm">
            Añadir página en blanco
          </Button>
        </div>
      ) : (
        <div className={`${styles.studio} ${thumbsOpen ? '' : styles.studioSingle}`}>
          {thumbsOpen ? (
            <PageStrip pages={pages} activeIndex={clampedIndex} onSelect={setActiveIndex} />
          ) : null}
          <div className={styles.sheetWrap}>
            <ExcalidrawBoard
              key={activePage.id}
              elements={activePage.elements}
              onSceneChange={(elements) => handleSceneChange(activePage.id, elements)}
            />
          </div>
        </div>
      )}
    </div>
  )
}
