import { useEffect, useRef, useState } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import styles from './PdfViewer.module.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

interface PdfViewerProps {
  url: string
  title: string
}

export default function PdfViewer({ url, title }: PdfViewerProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [scale, setScale] = useState(1.25)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    pdfjsLib
      .getDocument({ url, withCredentials: true })
      .promise.then(
        (loaded) => {
          if (!cancelled) setDoc(loaded)
        },
        () => {
          if (!cancelled) setError(true)
        },
      )
    return () => {
      cancelled = true
    }
  }, [url])

  useEffect(() => {
    if (!doc) return
    let cancelled = false
    doc
      .getPage(Math.min(Math.max(page, 1), doc.numPages))
      .then(async (pdfPage) => {
        if (cancelled) return
        const viewport = pdfPage.getViewport({ scale })
        const canvas = canvasRef.current
        if (!canvas) return
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const context = canvas.getContext('2d')
        if (!context) return
        await pdfPage.render({ canvas, canvasContext: context, viewport }).promise
      })
      .catch(() => {
        if (!cancelled) setError(true)
      })
    return () => {
      cancelled = true
    }
  }, [doc, page, scale])

  if (error) {
    return (
      <p className={styles.status} role="alert">
        No se pudo cargar el PDF.
      </p>
    )
  }

  if (!doc) {
    return (
      <p className={styles.status} role="status">
        Cargando PDF…
      </p>
    )
  }

  const total = doc.numPages
  const current = Math.min(Math.max(page, 1), total)

  return (
    <div className={styles.viewer}>
      <div className={styles.toolbar} role="toolbar" aria-label="Controles del visor PDF">
        <button
          type="button"
          className={styles.tool}
          onClick={() => setPage((value) => Math.max(1, value - 1))}
          disabled={current <= 1}
        >
          ← Anterior
        </button>
        <p className={styles.counter} aria-live="polite">
          Página {current} de {total}
        </p>
        <button
          type="button"
          className={styles.tool}
          onClick={() => setPage((value) => Math.min(total, value + 1))}
          disabled={current >= total}
        >
          Siguiente →
        </button>
        <span className={styles.zoom}>
          <button
            type="button"
            className={styles.tool}
            onClick={() => setScale((value) => Math.max(0.5, value - 0.25))}
            aria-label="Reducir zoom"
          >
            −
          </button>
          <button
            type="button"
            className={styles.tool}
            onClick={() => setScale((value) => Math.min(3, value + 0.25))}
            aria-label="Aumentar zoom"
          >
            +
          </button>
        </span>
      </div>
      <div className={styles.canvasWrap}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          role="img"
          aria-label={`PDF de ${title}, página ${current}`}
        />
      </div>
    </div>
  )
}