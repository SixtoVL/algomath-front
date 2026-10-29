import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, ReactElement } from 'react'
import * as pdfjsLib from 'pdfjs-dist'
import type { PDFDocumentProxy } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  createTopicPdfOverlay,
  deleteTopicPdfOverlay,
  getTopicPdfOverlays,
} from '@/lib/pdfOverlaysApi'
import type { PdfOverlay, PdfOverlayKind, PdfOverlayRect } from '@/lib/pdfOverlaysApi'
import styles from './PdfViewer.module.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl

export interface PdfViewerAnnot {
  courseSlug: string
  topicSlug: string
}

interface PdfViewerProps {
  url: string
  title: string
  variant?: 'inline' | 'modal'
  annot?: PdfViewerAnnot
  loggedIn?: boolean
}

type Tool = 'select' | 'PAN' | 'ERASER' | 'DRAW' | PdfOverlayKind

interface OverlayBody {
  kind: PdfOverlayKind
  page: number
  rects: PdfOverlayRect[]
  text?: string
}

interface HistOp {
  action: 'create' | 'delete'
  id: number
  body: OverlayBody
}

const TOOLS: { kind: Tool; label: string; icon: ReactElement }[] = [
  {
    kind: 'select',
    label: 'Cursor',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M4 2l8.5 6-3.8 1.1L11 13l-2 1-2.3-3.9L4 12V2z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    kind: 'PAN',
    label: 'Mano',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M5 7.5V4a1 1 0 012 0v3M7 7V3a1 1 0 012 0v4M9 7.5V4a1 1 0 012 0v4M11 8.5V6a1 1 0 012 0v4.5a3.5 3.5 0 01-3.5 3.5H8a3.5 3.5 0 01-3.5-3.5V8a1 1 0 012 0"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    kind: 'DRAW',
    label: 'Dibujar',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M10.8 2.4l2.8 2.8L6 12.8l-3.4.6.6-3.4 7.6-7.6z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M9.6 3.6l2.8 2.8" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    ),
  },
  {
    kind: 'HIGHLIGHT',
    label: 'Resaltar (H)',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M3 13.5h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M5 10.5l5.5-5.5 2 2L7 12.5l-2.5.5.5-2.5z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    kind: 'ERASER',
    label: 'Borrador',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M8.6 2.9l4.5 4.5a1 1 0 010 1.4L9.9 12a1 1 0 01-1.4 0L4 7.5a1 1 0 010-1.4l4.1-4.1a1 1 0 011.5 0z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
        <path d="M6.2 5.6l4.2 4.2M3 13.5h10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    kind: 'UNDERLINE',
    label: 'Subrayar',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path d="M5 2.5v5a3 3 0 006 0v-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M3.5 13.5h9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    kind: 'COMMENT',
    label: 'Comentario',
    icon: (
      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M2.5 3.5A1.5 1.5 0 014 2h8a1.5 1.5 0 011.5 1.5v5A1.5 1.5 0 0112 10H6l-2.5 2.5V10h-1a1.5 1.5 0 01-1.5-1.5v-5z"
          stroke="currentColor"
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
]

const MARK_TOOLS = new Set(['HIGHLIGHT', 'UNDERLINE', 'STRIKE'])
const THUMB_SCALE = 0.22
const DRAW_COLORS = ['#1e1e1e', '#e03131', '#3b82f6', '#0ca678', '#f59f00', '#74c0fc', '#ffffff']
const MIN_STROKE_DIST = 0.15

function clampPercent(value: number): number {
  return Math.min(100, Math.max(0, value))
}

function pointsAttr(points: number[]): string {
  const parts: string[] = []
  for (let index = 0; index + 1 < points.length; index += 2) {
    parts.push(`${points[index]},${points[index + 1]}`)
  }
  return parts.join(' ')
}

function rectsFromSelection(box: DOMRect): PdfOverlayRect[] | null {
  const selection = window.getSelection()
  if (!selection || selection.isCollapsed || selection.rangeCount === 0) return null
  const range = selection.getRangeAt(0)
  const rects: PdfOverlayRect[] = []
  for (const rect of range.getClientRects()) {
    const left = Math.max(rect.left, box.left)
    const top = Math.max(rect.top, box.top)
    const right = Math.min(rect.right, box.right)
    const bottom = Math.min(rect.bottom, box.bottom)
    if (right - left < 1 || bottom - top < 1) continue
    rects.push({
      x: clampPercent(((left - box.left) / box.width) * 100),
      y: clampPercent(((top - box.top) / box.height) * 100),
      w: clampPercent(((right - left) / box.width) * 100),
      h: clampPercent(((bottom - top) / box.height) * 100),
    })
    if (rects.length >= 50) break
  }
  selection.removeAllRanges()
  return rects.length > 0 ? rects : null
}

interface PdfPageViewProps {
  doc: PDFDocumentProxy
  pageNumber: number
  scale: number
  title: string
  overlays: PdfOverlay[]
  draftPin: { x: number; y: number } | null
  draftText: string
  draftSaving: boolean
  onDraftTextChange: (value: string) => void
  onDraftSave: () => void
  onDraftCancel: () => void
  textLayer: boolean
  interactive: boolean
  eraser: boolean
  drawActive: boolean
  drawStyle: { color: string; strokeWidth: number; opacity: number }
  draftStroke: number[] | null
  selectedPinId: number | null
  openCommentId: number | null
  cursorClass?: string
  rootClass: string
  onMouseUpPage?: (pageNumber: number) => void
  onClickPage?: (event: ReactMouseEvent<HTMLDivElement>, pageNumber: number) => void
  onRegister?: (pageNumber: number, el: HTMLDivElement | null) => void
  onPinClick?: (overlay: PdfOverlay) => void
  onDeleteOverlay?: (overlay: PdfOverlay) => void
  onCloseComment?: () => void
  onDrawDown?: (event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) => void
  onDrawMove?: (event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) => void
  onDrawUp?: (event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) => void
}

function PdfPageView({
  doc,
  pageNumber,
  scale,
  title,
  overlays,
  draftPin,
  draftText,
  draftSaving,
  onDraftTextChange,
  onDraftSave,
  onDraftCancel,
  textLayer,
  interactive,
  eraser,
  drawActive,
  drawStyle,
  draftStroke,
  selectedPinId,
  openCommentId,
  cursorClass,
  rootClass,
  onMouseUpPage,
  onClickPage,
  onRegister,
  onPinClick,
  onDeleteOverlay,
  onCloseComment,
  onDrawDown,
  onDrawMove,
  onDrawUp,
}: PdfPageViewProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const erasingRef = useRef(false)
  const erasedRef = useRef<Set<number>>(new Set())
  const [near, setNear] = useState(false)

  function hitTest(clientX: number, clientY: number) {
    const el = document.elementFromPoint(clientX, clientY)
    const marked = el?.closest('[data-overlay-id]')
    const id = Number((marked as HTMLElement | null)?.dataset?.overlayId)
    if (!id || erasedRef.current.has(id)) return
    const overlay = overlays.find((entry) => entry.id === id)
    if (!overlay) return
    erasedRef.current.add(id)
    onDeleteOverlay?.(overlay)
  }

  function eraserPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault()
    erasingRef.current = true
    erasedRef.current = new Set()
    event.currentTarget.setPointerCapture(event.pointerId)
    hitTest(event.clientX, event.clientY)
  }

  function eraserPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!erasingRef.current) return
    hitTest(event.clientX, event.clientY)
  }

  function eraserPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!erasingRef.current) return
    erasingRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNear(entry.isIntersecting)
        }
      },
      { rootMargin: '500px 0px' },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    doc
      .getPage(pageNumber)
      .then((pdfPage) => {
        if (cancelled) return
        const viewport = pdfPage.getViewport({ scale })
        const width = Math.floor(viewport.width)
        const height = Math.floor(viewport.height)
        if (canvas.width !== width) canvas.width = width
        if (canvas.height !== height) canvas.height = height
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [doc, pageNumber, scale])

  useEffect(() => {
    if (!near) return
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    doc
      .getPage(pageNumber)
      .then(async (pdfPage) => {
        if (cancelled) return
        const viewport = pdfPage.getViewport({ scale })
        const width = Math.floor(viewport.width)
        const height = Math.floor(viewport.height)
        if (canvas.width !== width) canvas.width = width
        if (canvas.height !== height) canvas.height = height
        const context = canvas.getContext('2d')
        if (!context) return
        await pdfPage.render({ canvas, canvasContext: context, viewport }).promise
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [doc, pageNumber, scale, near])

  useEffect(() => {
    if (!near || !textLayer) return
    let cancelled = false
    let layer: { cancel: () => void } | null = null
    doc
      .getPage(pageNumber)
      .then(async (pdfPage) => {
        if (cancelled) return
        const container = textRef.current
        if (!container) return
        const viewport = pdfPage.getViewport({ scale })
        container.replaceChildren()
        container.style.setProperty('--scale-factor', String(viewport.scale))
        const textLayerInstance = new pdfjsLib.TextLayer({
          textContentSource: pdfPage.streamTextContent(),
          container,
          viewport,
        })
        layer = textLayerInstance
        await textLayerInstance.render()
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
      layer?.cancel()
    }
  }, [doc, pageNumber, scale, near, textLayer])

  return (
    <div
      ref={(el) => {
        wrapRef.current = el
        onRegister?.(pageNumber, el)
      }}
      data-page={pageNumber}
      className={cursorClass ? `${rootClass} ${cursorClass}` : rootClass}
      onClick={onClickPage ? (event) => onClickPage(event, pageNumber) : undefined}
      onMouseUp={onMouseUpPage ? () => onMouseUpPage(pageNumber) : undefined}
      onPointerDown={
        drawActive && onDrawDown
          ? (event) => onDrawDown(event, pageNumber)
          : eraser
            ? eraserPointerDown
            : undefined
      }
      onPointerMove={drawActive && onDrawMove ? (event) => onDrawMove(event, pageNumber) : eraser ? eraserPointerMove : undefined}
      onPointerUp={drawActive && onDrawUp ? (event) => onDrawUp(event, pageNumber) : eraser ? eraserPointerUp : undefined}
      onPointerCancel={drawActive && onDrawUp ? (event) => onDrawUp(event, pageNumber) : eraser ? eraserPointerUp : undefined}
    >
      <canvas
        ref={canvasRef}
        className={styles.canvasFree}
        role="img"
        aria-label={`PDF de ${title}, página ${pageNumber}`}
      />
      {textLayer ? <div ref={textRef} className={styles.textLayer} /> : null}
      <div className={eraser ? `${styles.overlayLayer} ${styles.overlayLayerErase}` : styles.overlayLayer}>
        {overlays
          .filter((overlay) => overlay.kind !== 'DRAW')
          .map((overlay) =>
            overlay.kind === 'COMMENT' ? (
              interactive ? (
                <button
                  key={`pin-${overlay.id}`}
                  type="button"
                  data-overlay-id={overlay.id}
                  className={
                    selectedPinId === overlay.id ? `${styles.pin} ${styles.pinSelected}` : styles.pin
                  }
                  style={{
                    left: `${overlay.rects[0]?.x ?? 0}%`,
                    top: `${overlay.rects[0]?.y ?? 0}%`,
                  }}
                  aria-label={overlay.text ? `Comentario: ${overlay.text.slice(0, 80)}` : 'Comentario'}
                  onClick={(event) => {
                    event.stopPropagation()
                    if (!eraser) onPinClick?.(overlay)
                  }}
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <circle cx="5" cy="5" r="4" fill="#202124" />
                  </svg>
                </button>
              ) : (
                <span
                  key={`pin-${overlay.id}`}
                  data-overlay-id={overlay.id}
                  className={`${styles.pin} ${styles.pinStatic}`}
                  style={{
                    left: `${overlay.rects[0]?.x ?? 0}%`,
                    top: `${overlay.rects[0]?.y ?? 0}%`,
                  }}
                  title={overlay.text || undefined}
                >
                  <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                    <circle cx="5" cy="5" r="4" fill="#202124" />
                  </svg>
                </span>
              )
            ) : (
              overlay.rects.map((rect, index) => (
                <div
                  key={`mark-${overlay.id}-${index}`}
                  data-overlay-id={overlay.id}
                  className={
                    overlay.kind === 'HIGHLIGHT'
                      ? styles.markHighlight
                      : overlay.kind === 'UNDERLINE'
                        ? styles.markUnderline
                        : styles.markStrike
                  }
                  style={{
                    left: `${rect.x}%`,
                    top: `${rect.y}%`,
                    width: `${rect.w}%`,
                    height: `${rect.h}%`,
                    ...(overlay.kind === 'HIGHLIGHT' && rect.color ? { background: rect.color } : {}),
                    ...(overlay.kind === 'HIGHLIGHT' && rect.opacity !== undefined
                      ? { opacity: rect.opacity }
                      : {}),
                  }}
                />
              ))
            ),
          )}
        {(() => {
          const drawOverlays = overlays.filter(
            (overlay) => overlay.kind === 'DRAW' && overlay.rects[0]?.points,
          )
          if (drawOverlays.length === 0 && !draftStroke) return null
          return (
            <svg className={styles.drawLayer} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {drawOverlays.map((overlay) => {
                const rect = overlay.rects[0]
                const strokePx = (rect.strokeWidth ?? 3) * scale
                const points = pointsAttr(rect.points ?? [])
                return (
                  <g key={`draw-${overlay.id}`} data-overlay-id={overlay.id}>
                    <polyline
                      className={styles.drawHit}
                      points={points}
                      strokeWidth={strokePx + 12}
                      vectorEffect="non-scaling-stroke"
                    />
                    <polyline
                      points={points}
                      fill="none"
                      stroke={rect.color ?? '#1e1e1e'}
                      strokeOpacity={rect.opacity ?? 1}
                      strokeWidth={strokePx}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                )
              })}
              {draftStroke ? (
                <polyline
                  points={pointsAttr(draftStroke)}
                  fill="none"
                  stroke={drawStyle.color}
                  strokeOpacity={drawStyle.opacity}
                  strokeWidth={drawStyle.strokeWidth * scale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              ) : null}
            </svg>
          )
        })()}
        {openCommentId !== null && overlays.some((overlay) => overlay.id === openCommentId)
          ? (() => {
              const openOverlay = overlays.find((overlay) => overlay.id === openCommentId)
              if (!openOverlay) return null
              return (
                <div
                  className={styles.pinPopover}
                  style={{
                    left: `${openOverlay.rects[0]?.x ?? 0}%`,
                    top: `${openOverlay.rects[0]?.y ?? 0}%`,
                  }}
                  onClick={(event) => event.stopPropagation()}
                >
                  <p className={styles.pinPopoverText}>{openOverlay.text || 'Comentario'}</p>
                  <button
                    type="button"
                    className={styles.pinPopoverClose}
                    aria-label="Cerrar comentario"
                    onClick={(event) => {
                      event.stopPropagation()
                      onCloseComment?.()
                    }}
                  >
                    <svg
                      width="10"
                      height="10"
                      viewBox="0 0 14 14"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M2 2l10 10M12 2L2 12" />
                    </svg>
                  </button>
                </div>
              )
            })()
          : null}
        {draftPin ? (
          <div
            className={styles.draftPopover}
            style={{ left: `${draftPin.x}%`, top: `${draftPin.y}%` }}
            onClick={(event) => event.stopPropagation()}
            onPointerDown={(event) => event.stopPropagation()}
          >
            <textarea
              className={styles.draftArea}
              rows={3}
              maxLength={2000}
              autoFocus
              placeholder="Escribe tu comentario…"
              value={draftText}
              onChange={(event) => onDraftTextChange(event.target.value)}
            />
            <div className={styles.draftActions}>
              <button type="button" className={styles.draftBtn} onClick={onDraftCancel}>
                Cancelar
              </button>
              <button
                type="button"
                className={`${styles.draftBtn} ${styles.draftBtnPrimary}`}
                disabled={!draftText.trim() || draftSaving}
                onClick={onDraftSave}
              >
                Guardar
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  )
}

interface PdfThumbProps {
  doc: PDFDocumentProxy
  pageNumber: number
  active: boolean
  onPick: (pageNumber: number) => void
}

function PdfThumb({ doc, pageNumber, active, onPick }: PdfThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLButtonElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          setNear(entry.isIntersecting)
        }
      },
      { rootMargin: '200px 0px' },
    )
    observer.observe(el)
    return () => {
      observer.disconnect()
    }
  }, [])

  useEffect(() => {
    if (!near) return
    const canvas = canvasRef.current
    if (!canvas) return
    let cancelled = false
    doc
      .getPage(pageNumber)
      .then(async (pdfPage) => {
        if (cancelled) return
        const viewport = pdfPage.getViewport({ scale: THUMB_SCALE })
        canvas.width = Math.floor(viewport.width)
        canvas.height = Math.floor(viewport.height)
        const context = canvas.getContext('2d')
        if (!context) return
        await pdfPage.render({ canvas, canvasContext: context, viewport }).promise
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [doc, pageNumber, near])

  return (
    <button
      ref={wrapRef}
      type="button"
      className={active ? `${styles.thumb} ${styles.thumbOn}` : styles.thumb}
      aria-current={active ? 'true' : undefined}
      aria-label={`Ir a la página ${pageNumber}`}
      onClick={() => onPick(pageNumber)}
    >
      <canvas ref={canvasRef} className={styles.thumbCanvas} />
      <span className={styles.thumbNum}>{pageNumber}</span>
    </button>
  )
}

export default function PdfViewer({
  url,
  title,
  variant = 'inline',
  annot,
  loggedIn = false,
}: PdfViewerProps) {
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map())
  const historyRef = useRef<{ undo: HistOp[]; redo: HistOp[] }>({ undo: [], redo: [] })
  const panRef = useRef<{ x: number; y: number } | null>(null)
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null)
  const [page, setPage] = useState(1)
  const [currentPage, setCurrentPage] = useState(1)
  const [scale, setScale] = useState(1.25)
  const [error, setError] = useState(false)
  const [tool, setTool] = useState<Tool>('select')
  const [thumbsOpen, setThumbsOpen] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [panning, setPanning] = useState(false)
  const [penOpen, setPenOpen] = useState(false)
  const [hlOpen, setHlOpen] = useState(false)
  const [hlMode, setHlMode] = useState<'text' | 'free'>('text')
  const [hlStyleFor, setHlStyleFor] = useState<'text' | 'free' | null>(null)
  const [hlStyle, setHlStyle] = useState({ color: '#ffd600', strokeWidth: 16, opacity: 0.35 })
  const [drawColor, setDrawColor] = useState('#3b82f6')
  const [drawWidth, setDrawWidth] = useState(3)
  const [drawOpacity, setDrawOpacity] = useState(1)
  const [strokeDraft, setStrokeDraft] = useState<{ page: number; points: number[] } | null>(null)
  const [openCommentId, setOpenCommentId] = useState<number | null>(null)
  const [selectedCommentId, setSelectedCommentId] = useState<number | null>(null)
  const [commentDraft, setCommentDraft] = useState<{ x: number; y: number; page: number } | null>(
    null,
  )
  const [commentText, setCommentText] = useState('')
  const [actionError, setActionError] = useState<string | null>(null)
  const [historyState, setHistoryState] = useState({ undo: 0, redo: 0 })

  const queryClient = useQueryClient()
  const isModal = variant === 'modal'
  const canViewOverlays = Boolean(annot) && Boolean(loggedIn)
  const canAnnotate = isModal && canViewOverlays
  const freeHighlight = tool === 'HIGHLIGHT' && hlMode === 'free'
  const overlayKey = annot
    ? ['pdf-overlays', annot.courseSlug, annot.topicSlug, url]
    : ['pdf-overlays-disabled']

  const overlaysQuery = useQuery({
    queryKey: overlayKey,
    queryFn: () => getTopicPdfOverlays(annot!.courseSlug, annot!.topicSlug, url),
    enabled: canViewOverlays && Boolean(annot),
  })

  function syncHistory() {
    setHistoryState({
      undo: historyRef.current.undo.length,
      redo: historyRef.current.redo.length,
    })
  }

  const createMutation = useMutation({
    mutationFn: (body: OverlayBody) =>
      createTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, { url, ...body }),
    onSuccess: (data, body) => {
      historyRef.current.undo.push({ action: 'create', id: data.overlay.id, body })
      historyRef.current.redo = []
      syncHistory()
      setActionError(null)
      void queryClient.invalidateQueries({ queryKey: overlayKey })
    },
    onError: () => setActionError('No se pudo guardar la anotación.'),
  })

  const deleteMutation = useMutation({
    mutationFn: (overlay: PdfOverlay) =>
      deleteTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, overlay.id),
    onSuccess: (_data, overlay) => {
      historyRef.current.undo.push({
        action: 'delete',
        id: overlay.id,
        body: {
          kind: overlay.kind,
          page: overlay.page,
          rects: overlay.rects,
          text: overlay.text ?? undefined,
        },
      })
      historyRef.current.redo = []
      syncHistory()
      setActionError(null)
      void queryClient.invalidateQueries({ queryKey: overlayKey })
    },
    onError: () => setActionError('No se pudo eliminar la anotación.'),
  })

  async function undoAction() {
    const op = historyRef.current.undo.pop()
    if (!op) return
    try {
      if (op.action === 'create') {
        await deleteTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, op.id)
      } else {
        const res = await createTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, {
          url,
          ...op.body,
        })
        op.id = res.overlay.id
      }
      historyRef.current.redo.push(op)
      setActionError(null)
      void queryClient.invalidateQueries({ queryKey: overlayKey })
    } catch {
      historyRef.current.undo.push(op)
      setActionError('No se pudo deshacer.')
    } finally {
      syncHistory()
    }
  }

  async function redoAction() {
    const op = historyRef.current.redo.pop()
    if (!op) return
    try {
      if (op.action === 'create') {
        const res = await createTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, {
          url,
          ...op.body,
        })
        op.id = res.overlay.id
      } else {
        await deleteTopicPdfOverlay(annot!.courseSlug, annot!.topicSlug, op.id)
      }
      historyRef.current.undo.push(op)
      setActionError(null)
      void queryClient.invalidateQueries({ queryKey: overlayKey })
    } catch {
      historyRef.current.redo.push(op)
      setActionError('No se pudo rehacer.')
    } finally {
      syncHistory()
    }
  }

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
    if (!isModal) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [isModal])

  const total = doc?.numPages ?? 0
  const current = doc ? Math.min(Math.max(page, 1), total) : 1
  const counterValue = isModal ? currentPage : current

  useEffect(() => {
    if (!isModal || !doc) return
    const ratios = new Map<number, number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const pageNumber = Number((entry.target as HTMLElement).dataset.page)
          ratios.set(pageNumber, entry.isIntersecting ? entry.intersectionRatio : 0)
        }
        let best = 1
        let bestRatio = 0
        ratios.forEach((ratio, pageNumber) => {
          if (ratio > bestRatio) {
            bestRatio = ratio
            best = pageNumber
          }
        })
        if (bestRatio > 0) setCurrentPage(best)
      },
      { threshold: [0, 0.1, 0.3, 0.55, 0.8] },
    )
    for (const el of pageRefs.current.values()) {
      if (el) observer.observe(el)
    }
    return () => {
      observer.disconnect()
    }
  }, [isModal, doc, total])

  function scrollToPage(pageNumber: number) {
    pageRefs.current.get(pageNumber)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function goPage(delta: number) {
    if (isModal) {
      scrollToPage(Math.min(Math.max(currentPage + delta, 1), total))
    } else {
      setPage((value) => Math.min(Math.max(value + delta, 1), total))
    }
  }

  function panPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (tool !== 'PAN') return
    panRef.current = { x: event.clientX, y: event.clientY }
    setPanning(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  function panPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const pan = panRef.current
    if (!pan) return
    event.currentTarget.scrollTop -= event.clientY - pan.y
    event.currentTarget.scrollLeft -= event.clientX - pan.x
    pan.x = event.clientX
    pan.y = event.clientY
  }

  function panPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!panRef.current) return
    panRef.current = null
    setPanning(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  function pagePoint(pageNumber: number, clientX: number, clientY: number) {
    const box = pageRefs.current.get(pageNumber)?.getBoundingClientRect()
    if (!box || box.width === 0 || box.height === 0) return null
    return {
      x: clampPercent(((clientX - box.left) / box.width) * 100),
      y: clampPercent(((clientY - box.top) / box.height) * 100),
    }
  }

  function drawPointerDown(event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) {
    if (!canAnnotate || (tool !== 'DRAW' && !freeHighlight)) return
    const point = pagePoint(pageNumber, event.clientX, event.clientY)
    if (!point) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setCommentDraft(null)
    setOpenCommentId(null)
    setStrokeDraft({ page: pageNumber, points: [point.x, point.y] })
  }

  function drawPointerMove(event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) {
    if (!strokeDraft || strokeDraft.page !== pageNumber) return
    const point = pagePoint(pageNumber, event.clientX, event.clientY)
    if (!point) return
    setStrokeDraft((previous) => {
      if (!previous || previous.page !== pageNumber) return previous
      const points = previous.points
      const lastX = points[points.length - 2]
      const lastY = points[points.length - 1]
      if (Math.hypot(point.x - lastX, point.y - lastY) < MIN_STROKE_DIST) return previous
      if (points.length >= 1500) return previous
      return { ...previous, points: [...points, point.x, point.y] }
    })
  }

  function drawPointerUp(event: ReactPointerEvent<HTMLDivElement>, pageNumber: number) {
    if (!strokeDraft || strokeDraft.page !== pageNumber) return
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    const draft = strokeDraft
    setStrokeDraft(null)
    if (!draft || draft.points.length < 4) return
    let minX = 100
    let minY = 100
    let maxX = 0
    let maxY = 0
    for (let index = 0; index + 1 < draft.points.length; index += 2) {
      minX = Math.min(minX, draft.points[index])
      maxX = Math.max(maxX, draft.points[index])
      minY = Math.min(minY, draft.points[index + 1])
      maxY = Math.max(maxY, draft.points[index + 1])
    }
    const style = freeHighlight ? hlStyle : { color: drawColor, strokeWidth: drawWidth, opacity: drawOpacity }
    createMutation.mutate({
      kind: 'DRAW',
      page: draft.page,
      rects: [
        {
          x: minX,
          y: minY,
          w: maxX - minX,
          h: maxY - minY,
          points: draft.points,
          color: style.color,
          strokeWidth: style.strokeWidth,
          opacity: style.opacity,
        },
      ],
    })
  }

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        if (strokeDraft || commentDraft) {
          setStrokeDraft(null)
          setCommentDraft(null)
          setCommentText('')
        }
        setPenOpen(false)
        setHlOpen(false)
        setHlStyleFor(null)
        return
      }
      if (!canAnnotate) return
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return
      }
      if (event.key.toLowerCase() === 'h') {
        setTool('HIGHLIGHT')
        setHlMode('text')
        setHlOpen(false)
        setHlStyleFor(null)
        setPenOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [strokeDraft, commentDraft, canAnnotate])

  function handlePinClick(overlay: PdfOverlay) {
    setOpenCommentId(overlay.id)
    setSelectedCommentId(overlay.id)
  }

  function handleDeleteOverlay(overlay: PdfOverlay) {
    deleteMutation.mutate(overlay)
    if (openCommentId === overlay.id) setOpenCommentId(null)
    if (selectedCommentId === overlay.id) setSelectedCommentId(null)
  }

  function handleSelectionEnd(pageNumber: number) {
    if (!canAnnotate) return
    if (tool !== 'HIGHLIGHT' && tool !== 'UNDERLINE' && tool !== 'STRIKE') return
    if (freeHighlight) return
    const box = pageRefs.current.get(pageNumber)?.getBoundingClientRect()
    if (!box || box.width === 0 || box.height === 0) return
    const rects = rectsFromSelection(box)
    if (!rects) return
    const text = window.getSelection()?.toString().trim().slice(0, 500)
    const extra =
      tool === 'HIGHLIGHT' ? { color: hlStyle.color, opacity: hlStyle.opacity } : undefined
    createMutation.mutate({
      kind: tool,
      page: pageNumber,
      rects: extra ? rects.map((rect) => ({ ...rect, ...extra })) : rects,
      text: text || undefined,
    })
  }

  function handlePageClick(event: ReactMouseEvent<HTMLDivElement>, pageNumber: number) {
    if (!canAnnotate || tool !== 'COMMENT') return
    const target = event.target as HTMLElement
    if (target.closest('button')) return
    const box = pageRefs.current.get(pageNumber)?.getBoundingClientRect()
    if (!box || box.width === 0 || box.height === 0) return
    setCommentText('')
    setActionError(null)
    setCommentDraft({
      x: clampPercent(((event.clientX - box.left) / box.width) * 100),
      y: clampPercent(((event.clientY - box.top) / box.height) * 100),
      page: pageNumber,
    })
  }

  function saveComment() {
    if (!commentDraft) return
    const text = commentText.trim()
    if (!text) return
    createMutation.mutate(
      {
        kind: 'COMMENT',
        page: commentDraft.page,
        rects: [{ x: commentDraft.x, y: commentDraft.y, w: 0, h: 0 }],
        text,
      },
      {
        onSuccess: () => {
          setCommentDraft(null)
          setCommentText('')
        },
      },
    )
  }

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

  const overlays = overlaysQuery.data?.overlays ?? []
  const outdatedCount = overlaysQuery.data?.outdatedCount ?? 0
  const comments = overlays.filter((overlay: PdfOverlay) => overlay.kind === 'COMMENT')

  const toolCursorClass =
    tool === 'PAN'
      ? styles.pageGrab
      : tool === 'ERASER'
        ? styles.pageErase
        : tool === 'DRAW' || freeHighlight
          ? styles.pageDraw
          : tool === 'COMMENT'
            ? styles.pageBoxCursor
            : MARK_TOOLS.has(tool)
              ? styles.pageBoxText
              : undefined

  const btnClass = isModal ? `${styles.tool} ${styles.toolDark}` : styles.tool

  const viewer = (
    <div className={isModal ? styles.viewerModal : styles.viewer}>
      <div
        className={isModal ? `${styles.toolbar} ${styles.toolbarDark}` : styles.toolbar}
        role="toolbar"
        aria-label="Controles del visor PDF"
      >
        {isModal ? (
          <span className={styles.toolGroup}>
            <button
              type="button"
              className={`${btnClass} ${styles.iconBtn}`}
              aria-expanded={thumbsOpen}
              title={thumbsOpen ? 'Ocultar miniaturas' : 'Mostrar miniaturas'}
              aria-label={thumbsOpen ? 'Ocultar miniaturas' : 'Mostrar miniaturas'}
              onClick={() => setThumbsOpen((value) => !value)}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <rect x="4.5" y="1.5" width="10" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
                <rect x="1.5" y="4.5" width="10" height="10" rx="1.5" fill="#1f1f1f" stroke="currentColor" strokeWidth="1.5" />
                <path d="M4 8h5M4 10.5h5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
              </svg>
            </button>
            {canAnnotate ? (
              <button
                type="button"
                className={`${btnClass} ${styles.iconBtn}`}
                aria-expanded={sidebarOpen}
                title={sidebarOpen ? 'Ocultar comentarios' : 'Mostrar comentarios'}
                aria-label={sidebarOpen ? 'Ocultar comentarios' : 'Mostrar comentarios'}
                onClick={() => {
                  setSidebarOpen((value) => !value)
                  setSelectedCommentId(null)
                }}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  <rect x="2.5" y="3" width="11" height="10" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M10 3v10" stroke="currentColor" strokeWidth="1.4" />
                </svg>
              </button>
            ) : null}
            {canAnnotate ? (
              <>
                <button
                  type="button"
                  className={`${btnClass} ${styles.iconBtn}`}
                  title="Deshacer"
                  aria-label="Deshacer"
                  disabled={historyState.undo === 0}
                  onClick={() => void undoAction()}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M6.5 3.5L3.5 6.5l3 3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M3.5 6.5H9a3.5 3.5 0 010 7H7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`${btnClass} ${styles.iconBtn}`}
                  title="Rehacer"
                  aria-label="Rehacer"
                  disabled={historyState.redo === 0}
                  onClick={() => void redoAction()}
                >
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                    <path
                      d="M9.5 3.5l3 3-3 3"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path d="M12.5 6.5H7a3.5 3.5 0 000 7h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                </button>
              </>
            ) : null}
          </span>
        ) : null}
        <span className={styles.navGroup}>
          <button
            type="button"
            className={btnClass}
            onClick={() => goPage(-1)}
            disabled={counterValue <= 1}
          >
            ← Anterior
          </button>
          <p className={styles.counter} aria-live="polite">
            Página {counterValue} de {total}
          </p>
          <button
            type="button"
            className={btnClass}
            onClick={() => goPage(1)}
            disabled={counterValue >= total}
          >
            Siguiente →
          </button>
        </span>
        <span className={styles.rightGroup}>
          {variant === 'inline' && annot ? (
            <a
              className={btnClass}
              href={`/cursos/${annot.courseSlug}/${annot.topicSlug}/pdf?doc=${encodeURIComponent(url)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Abrir visualizador
            </a>
          ) : null}
          <span className={styles.zoom}>
            <button
              type="button"
              className={`${btnClass} ${styles.iconBtn}`}
              onClick={() => setScale((value) => Math.max(0.5, value - 0.25))}
              aria-label="Reducir zoom"
            >
              −
            </button>
            <span className={styles.zoomPct}>{Math.round(scale * 100)}%</span>
            <button
              type="button"
              className={`${btnClass} ${styles.iconBtn}`}
              onClick={() => setScale((value) => Math.min(3, value + 0.25))}
              aria-label="Aumentar zoom"
            >
              +
            </button>
          </span>
          {canAnnotate ? (
            <span className={styles.tools} role="group" aria-label="Herramientas de anotación">
              {TOOLS.map((entry) => (
                <span key={entry.kind} className={styles.penWrap}>
                  <button
                    type="button"
                    className={`${btnClass} ${styles.iconBtn} ${tool === entry.kind ? styles.toolOn : ''}`}
                    aria-pressed={tool === entry.kind}
                    title={entry.label}
                    aria-label={entry.label}
                    onClick={() => {
                      setCommentDraft(null)
                      setStrokeDraft(null)
                      setOpenCommentId(null)
                      if (entry.kind === 'DRAW') {
                        setTool('DRAW')
                        setHlOpen(false)
                        setHlStyleFor(null)
                        setPenOpen((value) => (tool === 'DRAW' ? !value : true))
                      } else if (entry.kind === 'HIGHLIGHT') {
                        setTool('HIGHLIGHT')
                        setPenOpen(false)
                        const opening = !(tool === 'HIGHLIGHT' && hlOpen)
                        setHlOpen(opening)
                        if (!opening) setHlStyleFor(null)
                      } else {
                        setTool(entry.kind)
                        setPenOpen(false)
                        setHlOpen(false)
                        setHlStyleFor(null)
                        if (entry.kind === 'COMMENT') setSidebarOpen(true)
                      }
                    }}
                  >
                    <span className={styles.toolIcon}>{entry.icon}</span>
                  </button>
                  {entry.kind === 'DRAW' && penOpen ? (
                    <div className={styles.penPopover} role="group" aria-label="Ajustes del lápiz">
                      <label className={styles.penRow}>
                        <span className={styles.penLabel}>Grosor</span>
                        <input
                          className={styles.penSlider}
                          type="range"
                          min={1}
                          max={32}
                          value={drawWidth}
                          onChange={(event) => setDrawWidth(Number(event.target.value))}
                        />
                        <span className={styles.penValue}>{drawWidth} pt</span>
                      </label>
                      <div className={styles.penColors}>
                        {DRAW_COLORS.map((color) => (
                          <button
                            key={color}
                            type="button"
                            className={
                              drawColor === color ? `${styles.penSwatch} ${styles.penSwatchOn}` : styles.penSwatch
                            }
                            style={{ background: color }}
                            aria-label={`Color ${color}`}
                            aria-pressed={drawColor === color}
                            onClick={() => setDrawColor(color)}
                          />
                        ))}
                        <input
                          type="color"
                          className={styles.penCustom}
                          value={drawColor}
                          aria-label="Color personalizado"
                          onChange={(event) => setDrawColor(event.target.value)}
                        />
                      </div>
                      <label className={styles.penRow}>
                        <span className={styles.penLabel}>Opacidad</span>
                        <input
                          className={styles.penSlider}
                          type="range"
                          min={10}
                          max={100}
                          value={Math.round(drawOpacity * 100)}
                          onChange={(event) => setDrawOpacity(Number(event.target.value) / 100)}
                        />
                        <span className={styles.penValue}>{Math.round(drawOpacity * 100)}%</span>
                      </label>
                    </div>
                  ) : null}
                  {entry.kind === 'HIGHLIGHT' && hlOpen ? (
                    <div className={styles.penPopover} role="group" aria-label="Modo de resaltado">
                      <div className={styles.hlRowWrap}>
                        <button
                          type="button"
                          className={
                            hlMode === 'text' ? `${styles.hlRow} ${styles.hlRowOn}` : styles.hlRow
                          }
                          aria-pressed={hlMode === 'text'}
                          onClick={() => {
                            setHlMode('text')
                            setTool('HIGHLIGHT')
                            setHlOpen(false)
                            setHlStyleFor(null)
                          }}
                        >
                          <span className={styles.hlRowTitle}>Resaltar (H)</span>
                          <span className={styles.hlHint}>Selección de texto</span>
                        </button>
                        <button
                          type="button"
                          className={styles.hlDots}
                          aria-label="Ajustes de Resaltar (H)"
                          aria-expanded={hlStyleFor === 'text'}
                          onClick={(event) => {
                            event.stopPropagation()
                            setHlStyleFor((value) => (value === 'text' ? null : 'text'))
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                            <circle cx="3" cy="7" r="1.3" fill="currentColor" />
                            <circle cx="7" cy="7" r="1.3" fill="currentColor" />
                            <circle cx="11" cy="7" r="1.3" fill="currentColor" />
                          </svg>
                        </button>
                      </div>
                      <div className={styles.hlRowWrap}>
                        <button
                          type="button"
                          className={
                            hlMode === 'free' ? `${styles.hlRow} ${styles.hlRowOn}` : styles.hlRow
                          }
                          aria-pressed={hlMode === 'free'}
                          onClick={() => {
                            setHlMode('free')
                            setTool('HIGHLIGHT')
                            setHlOpen(false)
                            setHlStyleFor(null)
                          }}
                        >
                          <span className={styles.hlRowTitle}>Resaltado a mano alzada</span>
                          <span className={styles.hlHint}>Ideal para PDFs escaneados</span>
                        </button>
                        <button
                          type="button"
                          className={styles.hlDots}
                          aria-label="Ajustes de Resaltado a mano alzada"
                          aria-expanded={hlStyleFor === 'free'}
                          onClick={(event) => {
                            event.stopPropagation()
                            setHlStyleFor((value) => (value === 'free' ? null : 'free'))
                          }}
                        >
                          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                            <circle cx="3" cy="7" r="1.3" fill="currentColor" />
                            <circle cx="7" cy="7" r="1.3" fill="currentColor" />
                            <circle cx="11" cy="7" r="1.3" fill="currentColor" />
                          </svg>
                        </button>
                      </div>
                      {hlStyleFor ? (
                        <div className={styles.hlStyle}>
                          {hlStyleFor === 'free' ? (
                            <label className={styles.penRow}>
                              <span className={styles.penLabel}>Grosor</span>
                              <input
                                className={styles.penSlider}
                                type="range"
                                min={1}
                                max={32}
                                value={hlStyle.strokeWidth}
                                onChange={(event) =>
                                  setHlStyle((previous) => ({
                                    ...previous,
                                    strokeWidth: Number(event.target.value),
                                  }))
                                }
                              />
                              <span className={styles.penValue}>{hlStyle.strokeWidth} pt</span>
                            </label>
                          ) : null}
                          <div className={styles.penColors}>
                            {DRAW_COLORS.map((color) => (
                              <button
                                key={color}
                                type="button"
                                className={
                                  hlStyle.color === color
                                    ? `${styles.penSwatch} ${styles.penSwatchOn}`
                                    : styles.penSwatch
                                }
                                style={{ background: color }}
                                aria-label={`Color ${color}`}
                                aria-pressed={hlStyle.color === color}
                                onClick={() => setHlStyle((previous) => ({ ...previous, color }))}
                              />
                            ))}
                            <input
                              type="color"
                              className={styles.penCustom}
                              value={hlStyle.color}
                              aria-label="Color personalizado"
                              onChange={(event) =>
                                setHlStyle((previous) => ({
                                  ...previous,
                                  color: event.target.value,
                                }))
                              }
                            />
                          </div>
                          <label className={styles.penRow}>
                            <span className={styles.penLabel}>Opacidad</span>
                            <input
                              className={styles.penSlider}
                              type="range"
                              min={10}
                              max={100}
                              value={Math.round(hlStyle.opacity * 100)}
                              onChange={(event) =>
                                setHlStyle((previous) => ({
                                  ...previous,
                                  opacity: Number(event.target.value) / 100,
                                }))
                              }
                            />
                            <span className={styles.penValue}>
                              {Math.round(hlStyle.opacity * 100)}%
                            </span>
                          </label>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </span>
              ))}
            </span>
          ) : null}
        </span>
      </div>
      <div className={isModal ? styles.modalBody : undefined}>
        {isModal && thumbsOpen ? (
          <nav className={styles.thumbs} aria-label="Miniaturas de páginas">
            {Array.from({ length: total }, (_, index) => index + 1).map((pageNumber) => (
              <PdfThumb
                key={pageNumber}
                doc={doc}
                pageNumber={pageNumber}
                active={pageNumber === currentPage}
                onPick={scrollToPage}
              />
            ))}
          </nav>
        ) : null}
        {isModal ? (
          <div
            className={`${styles.pagesScroll} ${tool === 'PAN' ? (panning ? styles.pagesScrollPanning : styles.pagesScrollPan) : ''}`}
            onPointerDown={panPointerDown}
            onPointerMove={panPointerMove}
            onPointerUp={panPointerUp}
            onPointerCancel={panPointerUp}
          >
            {Array.from({ length: total }, (_, index) => index + 1).map((pageNumber) => (
              <PdfPageView
                key={pageNumber}
                doc={doc}
                pageNumber={pageNumber}
                scale={scale}
                title={title}
                overlays={overlays.filter((overlay) => overlay.page === pageNumber)}
                draftPin={
                  commentDraft && commentDraft.page === pageNumber
                    ? { x: commentDraft.x, y: commentDraft.y }
                    : null
                }
                draftText={commentText}
                draftSaving={createMutation.isPending}
                onDraftTextChange={setCommentText}
                onDraftSave={saveComment}
                onDraftCancel={() => {
                  setCommentDraft(null)
                  setCommentText('')
                }}
                textLayer={canAnnotate}
                interactive={canAnnotate}
                eraser={canAnnotate && tool === 'ERASER'}
                drawActive={canAnnotate && (tool === 'DRAW' || freeHighlight)}
                drawStyle={
                  freeHighlight
                    ? hlStyle
                    : { color: drawColor, strokeWidth: drawWidth, opacity: drawOpacity }
                }
                draftStroke={
                  strokeDraft && strokeDraft.page === pageNumber ? strokeDraft.points : null
                }
                selectedPinId={selectedCommentId}
                openCommentId={openCommentId}
                cursorClass={canAnnotate ? toolCursorClass : undefined}
                rootClass={styles.pageSlot}
                onMouseUpPage={canAnnotate ? handleSelectionEnd : undefined}
                onClickPage={canAnnotate ? handlePageClick : undefined}
                onRegister={(registeredPage, el) => {
                  if (el) {
                    pageRefs.current.set(registeredPage, el)
                  } else {
                    pageRefs.current.delete(registeredPage)
                  }
                }}
                onPinClick={handlePinClick}
                onDeleteOverlay={handleDeleteOverlay}
                onCloseComment={() => setOpenCommentId(null)}
                onDrawDown={drawPointerDown}
                onDrawMove={drawPointerMove}
                onDrawUp={drawPointerUp}
              />
            ))}
          </div>
        ) : (
          <div className={styles.canvasWrap}>
            <PdfPageView
              doc={doc}
              pageNumber={current}
              scale={scale}
              title={title}
              overlays={overlays.filter((overlay) => overlay.page === current)}
              draftPin={null}
              draftText=""
              draftSaving={false}
              onDraftTextChange={() => undefined}
              onDraftSave={() => undefined}
              onDraftCancel={() => undefined}
              textLayer={false}
              interactive={false}
              eraser={false}
              drawActive={false}
              drawStyle={{ color: drawColor, strokeWidth: drawWidth, opacity: drawOpacity }}
              draftStroke={null}
              selectedPinId={null}
              openCommentId={null}
              cursorClass={undefined}
              rootClass={styles.pageBox}
              onRegister={(registeredPage, el) => {
                if (el) {
                  pageRefs.current.set(registeredPage, el)
                } else {
                  pageRefs.current.delete(registeredPage)
                }
              }}
            />
          </div>
        )}
        {canAnnotate && sidebarOpen ? (
          <aside className={styles.comments} aria-label="Comentarios del PDF">
            <p className={styles.commentsHead}>Comentarios ({comments.length})</p>
            {outdatedCount > 0 ? (
              <p className={styles.note}>
                {outdatedCount} anotación{outdatedCount === 1 ? '' : 'es'} de versiones anteriores
                del PDF.
              </p>
            ) : null}
            {actionError ? (
              <p className={styles.sidebarError} role="alert">
                {actionError}
              </p>
            ) : null}
            {commentDraft ? (
              <p className={styles.note}>
                Escribiendo en página {commentDraft.page}… el cuadro está junto al punto en el
                papel.
              </p>
            ) : null}
            {comments.length === 0 && !commentDraft ? (
              <p className={styles.note}>
                Sin comentarios todavía. Elige la herramienta Comentario y haz clic sobre el papel
                para escribir ahí mismo.
              </p>
            ) : null}
            {comments.length > 0 ? (
              <ul className={styles.commentList}>
                {comments.map((comment) => (
                  <li key={comment.id} className={styles.commentItem}>
                    <button
                      type="button"
                      className={
                        selectedCommentId === comment.id
                          ? `${styles.commentJump} ${styles.commentJumpOn}`
                          : styles.commentJump
                      }
                      aria-pressed={selectedCommentId === comment.id}
                      onClick={() => {
                        setSelectedCommentId(comment.id)
                        if (isModal) {
                          scrollToPage(comment.page)
                        } else {
                          setPage(comment.page)
                        }
                      }}
                    >
                      <span className={styles.commentPage}>P. {comment.page}</span>
                      <span className={styles.commentText}>{comment.text || 'Comentario'}</span>
                    </button>
                    <button
                      type="button"
                      className={styles.commentDelete}
                      aria-label="Eliminar comentario"
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (openCommentId === comment.id) setOpenCommentId(null)
                        if (selectedCommentId === comment.id) setSelectedCommentId(null)
                        deleteMutation.mutate(comment)
                      }}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 14 14"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        aria-hidden="true"
                      >
                        <path d="M2 2l10 10M12 2L2 12" />
                      </svg>
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  )

  return viewer
}
