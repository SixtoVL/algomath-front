import { LEGACY_H, LEGACY_W } from './inkTools'

export type InkTool = 'pen' | 'highlight' | 'eraser'

export interface InkPoint {
  x: number
  y: number
}

export interface InkStroke {
  id: string
  tool: InkTool
  color: string
  size: number
  pen?: string
  points: InkPoint[]
  page: number
}

export interface TextNote {
  id: string
  x: number
  y: number
  text: string
  color: string
}

export interface NotebookPage {
  id: string
  notebookId: string
  topicSlug: string | null
  topicTitle: string | null
  /** Conservado por compatibilidad; fase pizarra: se auto-migra a cuadro de texto. */
  markdown: string
  strokes: InkStroke[]
  texts: TextNote[]
  updatedAt: string
  /** 2 = coords de mundo (px) + markdown migrado. Ausente = formato 0-1 antiguo. */
  v?: number
}

export interface Notebook {
  id: string
  title: string
  courseSlug: string | null
  courseTitle: string | null
  createdAt: string
  updatedAt: string
  pages: NotebookPage[]
}

const STORAGE_KEY = 'algomath.notebooks.v1'

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function now(): string {
  return new Date().toISOString()
}

function readAll(): Notebook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Notebook[]
    if (!Array.isArray(parsed)) return []
    let changed = false
    for (const notebook of parsed) {
      for (const page of notebook.pages) {
        if (migratePage(page)) changed = true
      }
    }
    if (changed) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed))
      } catch {
        /* almacenamiento lleno o bloqueado */
      }
    }
    return parsed
  } catch {
    return []
  }
}

/**
 * Migra una página del formato antiguo (puntos 0-1 + markdown) al formato
 * pizarra (mundo en px + cuadros de texto). Devuelve true si cambió algo.
 */
function migratePage(page: NotebookPage): boolean {
  if (page.v === 2) return false
  let changed = false
  const legacy = page.strokes.length > 0 && page.strokes.every((s) => s.points.every((p) => p.x <= 1 && p.y <= 1))
  if (legacy) {
    for (const stroke of page.strokes) {
      for (const point of stroke.points) {
        point.x *= LEGACY_W
        point.y *= LEGACY_H
      }
    }
    for (const text of page.texts) {
      text.x *= LEGACY_W
      text.y *= LEGACY_H
    }
    changed = true
  }
  const body = page.markdown.trim()
  if (body !== '') {
    page.texts.push({ id: uid(), x: 80, y: 80, text: page.markdown, color: '#111827' })
    page.markdown = ''
    changed = true
  }
  page.v = 2
  return changed || page.v === 2
}

function writeAll(notebooks: Notebook[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks))
}

export function listNotebooks(): Notebook[] {
  return readAll().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}

export function getNotebook(id: string): Notebook | null {
  return readAll().find((n) => n.id === id) ?? null
}

export function getCourseNotebook(courseSlug: string): Notebook | null {
  return readAll().find((n) => n.courseSlug === courseSlug) ?? null
}

export function ensureCourseNotebook(courseSlug: string, courseTitle: string): Notebook {
  const existing = getCourseNotebook(courseSlug)
  if (existing) return existing
  const notebooks = readAll()
  const notebook: Notebook = {
    id: uid(),
    title: `Cuaderno · ${courseTitle}`,
    courseSlug,
    courseTitle,
    createdAt: now(),
    updatedAt: now(),
    pages: [],
  }
  notebooks.push(notebook)
  writeAll(notebooks)
  return notebook
}

export function createNotebook(title: string): Notebook {
  const notebooks = readAll()
  const notebook: Notebook = {
    id: uid(),
    title: title.trim() || 'Cuaderno sin título',
    courseSlug: null,
    courseTitle: null,
    createdAt: now(),
    updatedAt: now(),
    pages: [],
  }
  notebooks.push(notebook)
  writeAll(notebooks)
  return notebook
}

export function renameNotebook(id: string, title: string): Notebook | null {
  const notebooks = readAll()
  const found = notebooks.find((n) => n.id === id)
  if (!found) return null
  found.title = title.trim() || found.title
  found.updatedAt = now()
  writeAll(notebooks)
  return found
}

export function deleteNotebook(id: string): void {
  writeAll(readAll().filter((n) => n.id !== id))
}

export function addPage(
  notebookId: string,
  init: { topicSlug?: string | null; topicTitle?: string | null; markdown?: string } = {},
): NotebookPage | null {
  const notebooks = readAll()
  const notebook = notebooks.find((n) => n.id === notebookId)
  if (!notebook) return null
  const page: NotebookPage = {
    id: uid(),
    notebookId,
    topicSlug: init.topicSlug ?? null,
    topicTitle: init.topicTitle ?? null,
    markdown: init.markdown ?? '',
    strokes: [],
    texts: [],
    updatedAt: now(),
    v: 2,
  }
  notebook.pages.push(page)
  notebook.updatedAt = now()
  writeAll(notebooks)
  return page
}

export function updatePage(
  notebookId: string,
  pageId: string,
  patch: Partial<Pick<NotebookPage, 'markdown' | 'strokes' | 'texts'>>,
): NotebookPage | null {
  const notebooks = readAll()
  const notebook = notebooks.find((n) => n.id === notebookId)
  if (!notebook) return null
  const page = notebook.pages.find((p) => p.id === pageId)
  if (!page) return null
  if (patch.markdown !== undefined) page.markdown = patch.markdown
  if (patch.strokes !== undefined) page.strokes = patch.strokes
  if (patch.texts !== undefined) page.texts = patch.texts
  page.updatedAt = now()
  notebook.updatedAt = now()
  writeAll(notebooks)
  return page
}

export function deletePage(notebookId: string, pageId: string): void {
  const notebooks = readAll()
  const notebook = notebooks.find((n) => n.id === notebookId)
  if (!notebook) return
  notebook.pages = notebook.pages.filter((p) => p.id !== pageId)
  notebook.updatedAt = now()
  writeAll(notebooks)
}
