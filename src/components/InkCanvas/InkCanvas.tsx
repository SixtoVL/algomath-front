import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_VIEW, clampZoom } from '@/lib/inkTools'
import type { BoardView } from '@/lib/inkTools'
import { drawGrid, drawStrokes } from '@/lib/inkRender'
import type { InkStroke, TextNote } from '@/lib/notebooks'
import type { StudioTool } from '@/lib/inkTools'
import styles from './InkCanvas.module.css'

interface InkCanvasProps {
  strokes: InkStroke[]
  texts: TextNote[]
  tool: StudioTool
  color: string
  size: number
  onStrokesChange: (strokes: InkStroke[]) => void
  onTextsChange: (texts: TextNote[]) => void
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export default function InkCanvas({ strokes, texts, tool, color, size, onStrokesChange, onTextsChange }: InkCanvasProps) {
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const currentRef = useRef<InkStroke | null>(null)
  const panRef = useRef<{ startX: number; startY: number; viewX: number; viewY: number } | null>(null)
  const pinchRef = useRef<{ dist: number; midX: number; midY: number; view: BoardView } | null>(null)
  const spaceRef = useRef(false)
  const dragNoteRef = useRef<{ id: string; grabDX: number; grabDY: number } | null>(null)
  const [view, setView] = useState<BoardView>(DEFAULT_VIEW)
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 })
  const [spaceDown, setSpaceDown] = useState(false)
  const viewRef = useRef(view)

  useEffect(() => {
    viewRef.current = view
  }, [view])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const observer = new ResizeObserver(() => {
      const rect = stage.getBoundingClientRect()
      setStageSize({ w: Math.floor(rect.width), h: Math.floor(rect.height) })
    })
    observer.observe(stage)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    function onKey(down: boolean) {
      return (e: KeyboardEvent) => {
        if (e.code === 'Space') {
          spaceRef.current = down
          setSpaceDown(down)
          if (down) e.preventDefault()
        }
      }
    }
    const down = onKey(true)
    const up = onKey(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || stageSize.w === 0) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = Math.floor(stageSize.w * dpr)
    canvas.height = Math.floor(stageSize.h * dpr)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    drawGrid(ctx, view, stageSize.w, stageSize.h)
    drawStrokes(ctx, strokes, view)
  }, [strokes, view, stageSize])

  /* Rueda: zoom al cursor con Ctrl, pan en caso contrario (no pasivo). */
  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const el: HTMLElement = stage
    function onWheel(e: WheelEvent) {
      e.preventDefault()
      const rect = el.getBoundingClientRect()
      const cx = e.clientX - rect.left
      const cy = e.clientY - rect.top
      setView((v) => {
        if (e.ctrlKey || e.metaKey) {
          const zoom = clampZoom(v.zoom * Math.exp(-e.deltaY * 0.002))
          const wx = cx / v.zoom + v.x
          const wy = cy / v.zoom + v.y
          return { zoom, x: wx - cx / zoom, y: wy - cy / zoom }
        }
        return { ...v, x: v.x + e.deltaX / v.zoom, y: v.y + e.deltaY / v.zoom }
      })
    }
    stage.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const toWorld = useCallback(
    (clientX: number, clientY: number) => {
      const stage = stageRef.current
      if (!stage) return { x: 0, y: 0 }
      const rect = stage.getBoundingClientRect()
      const v = viewRef.current
      return { x: (clientX - rect.left) / v.zoom + v.x, y: (clientY - rect.top) / v.zoom + v.y }
    },
    [],
  )

  function zoomBy(factor: number) {
    setView((v) => {
      const zoom = clampZoom(v.zoom * factor)
      const cx = stageSize.w / 2
      const cy = stageSize.h / 2
      const wx = cx / v.zoom + v.x
      const wy = cy / v.zoom + v.y
      return { zoom, x: wx - cx / zoom, y: wy - cy / zoom }
    })
  }

  function fitView() {
    if (strokes.length === 0 && texts.length === 0) {
      setView(DEFAULT_VIEW)
      return
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const s of strokes) {
      for (const p of s.points) {
        minX = Math.min(minX, p.x)
        minY = Math.min(minY, p.y)
        maxX = Math.max(maxX, p.x)
        maxY = Math.max(maxY, p.y)
      }
    }
    for (const t of texts) {
      minX = Math.min(minX, t.x)
      minY = Math.min(minY, t.y)
      maxX = Math.max(maxX, t.x + 200)
      maxY = Math.max(maxY, t.y + 120)
    }
    const pad = 120
    minX -= pad
    minY -= pad
    maxX += pad
    maxY += pad
    const zoom = clampZoom(Math.min(stageSize.w / Math.max(1, maxX - minX), stageSize.h / Math.max(1, maxY - minY)))
    setView({ zoom, x: minX, y: minY })
  }

  function handlePointerDown(event: React.PointerEvent) {
    const stage = stageRef.current
    stage?.setPointerCapture?.(event.pointerId)
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()]
      const dist = Math.hypot(a.x - b.x, a.y - b.y)
      pinchRef.current = {
        dist: Math.max(1, dist),
        midX: (a.x + b.x) / 2,
        midY: (a.y + b.y) / 2,
        view: viewRef.current,
      }
      currentRef.current = null
      panRef.current = null
      return
    }
    const panning = tool === 'pan' || spaceRef.current || event.button === 1
    if (panning) {
      const v = viewRef.current
      panRef.current = { startX: event.clientX, startY: event.clientY, viewX: v.x, viewY: v.y }
      return
    }
    if (tool === 'text') {
      const w = toWorld(event.clientX, event.clientY)
      onTextsChange([...texts, { id: uid(), x: w.x, y: w.y, text: '', color: '#111827' }])
      return
    }
    const w = toWorld(event.clientX, event.clientY)
    currentRef.current = { id: uid(), tool, color, size, points: [w], page: 0 }
  }

  function handlePointerMove(event: React.PointerEvent) {
    const prev = pointersRef.current.get(event.pointerId)
    if (prev) pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (pinchRef.current && pointersRef.current.size >= 2) {
      const [a, b] = [...pointersRef.current.values()]
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y))
      const midX = (a.x + b.x) / 2
      const midY = (a.y + b.y) / 2
      const start = pinchRef.current
      const stage = stageRef.current
      const rect = stage?.getBoundingClientRect()
      setView(() => {
        const zoom = clampZoom(start.view.zoom * (dist / start.dist))
        const dx = rect ? (midX - start.midX) / zoom : 0
        const dy = rect ? (midY - start.midY) / zoom : 0
        return { zoom, x: start.view.x - dx, y: start.view.y - dy }
      })
      return
    }
    if (panRef.current) {
      const v = viewRef.current
      setView({
        ...v,
        x: panRef.current.viewX + (panRef.current.startX - event.clientX) / v.zoom,
        y: panRef.current.viewY + (panRef.current.startY - event.clientY) / v.zoom,
      })
      return
    }
    const current = currentRef.current
    if (!current) return
    current.points.push(toWorld(event.clientX, event.clientY))
  }

  function handlePointerUp(event: React.PointerEvent) {
    pointersRef.current.delete(event.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    panRef.current = null
    const current = currentRef.current
    currentRef.current = null
    if (current && current.points.length > 0) {
      onStrokesChange([...strokes, current])
    }
  }

  function updateText(id: string, text: string) {
    onTextsChange(texts.map((t) => (t.id === id ? { ...t, text } : t)))
  }

  function removeText(id: string) {
    onTextsChange(texts.filter((t) => t.id !== id))
  }

  function handleNotePointerDown(event: React.PointerEvent, id: string) {
    if (tool !== 'pan' && !spaceRef.current) return
    event.stopPropagation()
    const note = texts.find((t) => t.id === id)
    if (!note) return
    const w = toWorld(event.clientX, event.clientY)
    dragNoteRef.current = { id, grabDX: w.x - note.x, grabDY: w.y - note.y }
    ;(event.target as HTMLElement).setPointerCapture?.(event.pointerId)
  }

  function handleNotePointerMove(event: React.PointerEvent) {
    const drag = dragNoteRef.current
    if (!drag) return
    const w = toWorld(event.clientX, event.clientY)
    onTextsChange(texts.map((t) => (t.id === drag.id ? { ...t, x: w.x - drag.grabDX, y: w.y - drag.grabDY } : t)))
  }

  function handleNotePointerUp() {
    dragNoteRef.current = null
  }

  const cursor = tool === 'pan' || spaceDown ? 'grab' : tool === 'text' ? 'text' : 'crosshair'

  return (
    <div className={styles.board}>
      <div ref={stageRef} className={styles.stage} style={{ cursor }}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          style={{ width: '100%', height: '100%', cursor }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onContextMenu={(e) => e.preventDefault()}
        />
        {texts.map((t) => {
          const sx = (t.x - view.x) * view.zoom
          const sy = (t.y - view.y) * view.zoom
          return (
            <div
              key={t.id}
              className={styles.textNote}
              style={{ left: sx, top: sy }}
              onPointerDown={(e) => handleNotePointerDown(e, t.id)}
              onPointerMove={handleNotePointerMove}
              onPointerUp={handleNotePointerUp}
            >
              <textarea
                value={t.text}
                onChange={(e) => updateText(t.id, e.target.value)}
                placeholder="Cuadro de texto…"
                rows={2}
                style={{ width: '100%', border: 'none', background: 'transparent', resize: 'none' }}
              />
              <button type="button" className={styles.miniBtn} onClick={() => removeText(t.id)}>
                Quitar
              </button>
            </div>
          )
        })}
      </div>
      <div className={styles.viewbar} role="toolbar" aria-label="Vista de la pizarra">
        <button type="button" className={styles.viewBtn} onClick={() => zoomBy(1 / 1.25)} aria-label="Reducir zoom">
          −
        </button>
        <span className={styles.zoomLabel}>{Math.round(view.zoom * 100)}%</span>
        <button type="button" className={styles.viewBtn} onClick={() => zoomBy(1.25)} aria-label="Aumentar zoom">
          +
        </button>
        <button type="button" className={styles.viewBtn} onClick={fitView} title="Encuadrar contenido">
          Encuadrar
        </button>
        <span className={styles.viewHint}>Mano o Espacio para mover · rueda para zoom/pan</span>
      </div>
    </div>
  )
}
