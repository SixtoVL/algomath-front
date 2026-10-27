import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import CardMenu from '@/components/CardMenu/CardMenu'
import ExcalidrawBoard from '@/components/ExcalidrawBoard/ExcalidrawBoard'
import NotFound from '@/pages/NotFound/NotFound'
import type { ExcalidrawImperativeAPI } from '@/components/ExcalidrawBoard/ExcalidrawLazy'
import type { LiveScene } from '@/lib/exportPdf'
import {
  addPage,
  deletePage,
  getNotebook,
  subscribe,
  updatePageScene,
} from '@/lib/notebooks'
import type { ExcalidrawElement, Notebook, SceneFiles } from '@/lib/notebooks'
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
  const [notebook, setNotebook] = useState<Notebook | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [activeIndex, setActiveIndex] = useState(0)
  const [thumbsOpen, setThumbsOpen] = useState(initialSidebarOpen)
  const [exporting, setExporting] = useState<'page' | 'notebook' | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)
  const apiRef = useRef<ExcalidrawImperativeAPI | null>(null)

  useEffect(() => {
    let cancelled = false
    void getNotebook(id).then((next) => {
      if (cancelled) return
      setNotebook(next)
      setLoaded(true)
    })
    const unsubscribe = subscribe(() => {
      void getNotebook(id).then((next) => {
        if (cancelled) return
        setNotebook(next)
      })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [id])

  if (!loaded) {
    return null
  }

  if (!notebook) {
    return <NotFound />
  }

  const pages = notebook.pages
  const clampedIndex = Math.min(activeIndex, Math.max(0, pages.length - 1))
  const activePage = pages[clampedIndex] ?? null

  function handleAddPage() {
    if (!notebook) return
    void addPage(notebook.id, {}).then((page) => {
      if (page) setActiveIndex(notebook.pages.length)
    })
  }

  function handleSceneChange(pageId: string, elements: ExcalidrawElement[], files: SceneFiles) {
    if (!notebook) return
    void updatePageScene(notebook.id, pageId, elements, files)
  }

  function handleDeleteActivePage() {
    if (!notebook || !activePage) return
    if (!window.confirm('¿Eliminar esta página?')) return
    void deletePage(notebook.id, activePage.id)
    setActiveIndex(0)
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

  function liveScene(): LiveScene | null {
    const api = apiRef.current
    if (!api) return null
    return {
      elements: [...api.getSceneElements()] as ExcalidrawElement[],
      appState: api.getAppState(),
      files: api.getFiles(),
    }
  }

  function handleExportPage() {
    if (!notebook || !activePage || exporting) return
    const scene = liveScene()
    if (!scene) {
      setExportError('La pizarra aún está cargando. Espera un momento e inténtalo de nuevo.')
      return
    }
    setExportError(null)
    setExporting('page')
    void import('@/lib/exportPdf')
      .then((module) => module.exportPageToPdf(notebook.title, clampedIndex, scene))
      .catch((error: unknown) => {
        console.error('[exportPdf]', error)
        setExportError(error instanceof Error ? error.message : 'No se pudo generar el PDF.')
      })
      .finally(() => setExporting(null))
  }

  function handleExportNotebook() {
    if (!notebook || pages.length === 0 || exporting) return
    const scene = liveScene()
    if (!scene) {
      setExportError('La pizarra aún está cargando. Espera un momento e inténtalo de nuevo.')
      return
    }
    setExportError(null)
    setExporting('notebook')
    void import('@/lib/exportPdf')
      .then((module) =>
        module.exportNotebookToPdf(
          notebook.title,
          pages.map((page) =>
            page.id === activePage?.id
              ? scene
              : { elements: page.elements, appState: scene.appState, files: page.files },
          ),
        ),
      )
      .catch((error: unknown) => {
        console.error('[exportPdf]', error)
        setExportError(error instanceof Error ? error.message : 'No se pudo generar el PDF.')
      })
      .finally(() => setExporting(null))
  }

  function handleExportSelect(id: string) {
    if (id === 'page') {
      handleExportPage()
    } else if (id === 'notebook') {
      handleExportNotebook()
    }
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
        <CardMenu
          label="Opciones de exportación"
          triggerLabel={exporting ? 'Generando…' : 'Exportar ▾'}
          triggerDisabled={exporting !== null}
          items={[
            { id: 'page', label: 'Exportar página', disabled: !activePage },
            { id: 'notebook', label: 'Exportar cuaderno', disabled: pages.length === 0 },
          ]}
          onSelect={handleExportSelect}
        />
      </header>
      {exportError ? (
        <p className={styles.exportError} role="alert">
          {exportError}
        </p>
      ) : null}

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
              files={activePage.files}
              deletedInkIds={activePage.deletedInkIds}
              onSceneChange={(elements, files) => handleSceneChange(activePage.id, elements, files)}
              onApi={(api) => {
                apiRef.current = api
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}
