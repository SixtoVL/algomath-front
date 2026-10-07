import type { InkTool } from './notebooks'

export type StudioTool = InkTool | 'text' | 'pan'

export interface PenType {
  id: string
  label: string
  tool: InkTool
  baseSize: number
}

export const PEN_TYPES: PenType[] = [
  { id: 'pan', label: 'Mano', tool: 'pen', baseSize: 4 },
  { id: 'fountain', label: 'Pluma', tool: 'pen', baseSize: 3 },
  { id: 'ballpoint', label: 'Bolígrafo', tool: 'pen', baseSize: 5 },
  { id: 'marker', label: 'Marcador', tool: 'highlight', baseSize: 8 },
  { id: 'pencil', label: 'Lápiz', tool: 'pen', baseSize: 2 },
  { id: 'eraser', label: 'Borrador', tool: 'eraser', baseSize: 12 },
  { id: 'text', label: 'Cuadro de texto', tool: 'pen', baseSize: 4 },
]

export const PALETTE: string[][] = [
  ['#ef4444', '#f59e0b', '#facc15', '#22d3ee', '#3b82f6', '#8b5cf6', '#111827'],
  ['#f87171', '#ef4444', '#134e4a', '#0f766e', '#1e3a8a', '#92400e', '#d6d3d1'],
  ['#facc15', '#f472b6', '#4ade80', '#60a5fa', '#e5e7eb', '#57534e', '#a16207', '#16a34a'],
  ['#7dd3fc', '#a5b4fc', '#a7f3d0', '#fde68a', '#f97316', '#9333ea', '#ec4899', '#b45309'],
  ['#f472b6', '#312e81', '#7dd3fc', '#ffffff', '#111827', '#16a34a', '#eab308'],
]

export const FLAT_COLORS: string[] = Array.from(new Set(PALETTE.flat()))

export const MIN_SIZE = 1
export const MAX_SIZE = 24
export const DEFAULT_COLOR = '#1e3a8a'
export const DEFAULT_SIZE = 4

export interface StudioState {
  tool: StudioTool
  color: string
  size: number
}

export const STUDIO_DEFAULTS: StudioState = { tool: 'pen', color: DEFAULT_COLOR, size: DEFAULT_SIZE }

/* ---------- Pizarra infinita: mundo en px + vista ---------- */

export const WORLD_W = 2000
export const WORLD_H = 1400
export const WORLD_GROW = 400

/** Tamaño que tenía el stage cuando los trazos se guardaban normalizados 0-1. */
export const LEGACY_W = 1600
export const LEGACY_H = 1000

export const MIN_ZOOM = 0.25
export const MAX_ZOOM = 3

export interface BoardView {
  x: number
  y: number
  zoom: number
}

export const DEFAULT_VIEW: BoardView = { x: 0, y: 0, zoom: 1 }

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function strokeWidth(tool: InkTool, size: number): number {
  if (tool === 'highlight') return size * 3
  return size
}

export function strokeAlpha(tool: InkTool): number {
  return tool === 'highlight' ? 0.35 : 1
}
