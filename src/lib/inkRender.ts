import { strokeAlpha, strokeWidth } from './inkTools'
import type { BoardView } from './inkTools'
import type { InkStroke } from './notebooks'

/** Dibuja retícula de puntos estilo pizarra sobre el mundo visible. */
export function drawGrid(
  ctx: CanvasRenderingContext2D,
  view: BoardView,
  canvasW: number,
  canvasH: number,
): void {
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvasW, canvasH)
  const gap = 32
  const startX = Math.floor(view.x / gap) * gap
  const startY = Math.floor(view.y / gap) * gap
  ctx.fillStyle = '#e2e8f0'
  for (let wx = startX; wx < view.x + canvasW / view.zoom; wx += gap) {
    for (let wy = startY; wy < view.y + canvasH / view.zoom; wy += gap) {
      const sx = (wx - view.x) * view.zoom
      const sy = (wy - view.y) * view.zoom
      ctx.beginPath()
      ctx.arc(sx, sy, Math.max(1, 1.2 * view.zoom), 0, Math.PI * 2)
      ctx.fill()
    }
  }
}

export function drawStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: InkStroke[],
  view: BoardView,
): void {
  ctx.save()
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue
    ctx.globalAlpha = strokeAlpha(stroke.tool)
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color
    ctx.lineWidth = strokeWidth(stroke.tool, stroke.size) * view.zoom
    ctx.beginPath()
    stroke.points.forEach((p, i) => {
      const sx = (p.x - view.x) * view.zoom
      const sy = (p.y - view.y) * view.zoom
      if (i === 0) ctx.moveTo(sx, sy)
      else ctx.lineTo(sx, sy)
    })
    ctx.stroke()
  }
  ctx.restore()
  ctx.globalAlpha = 1
}

/** Miniatura estática para PageStrip: encuadra todos los trazos. */
export function drawThumbnail(canvas: HTMLCanvasElement, strokes: InkStroke[]): void {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const w = canvas.width
  const h = canvas.height
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, w, h)
  if (strokes.length === 0) return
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
  if (!Number.isFinite(minX)) return
  const pad = 60
  minX -= pad
  minY -= pad
  maxX += pad
  maxY += pad
  const zoom = Math.min(w / Math.max(1, maxX - minX), h / Math.max(1, maxY - minY))
  drawStrokes(ctx, strokes, { x: minX, y: minY, zoom })
}
