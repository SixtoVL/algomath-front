import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'

export type { ExcalidrawElement }

export interface NotebookPage {
  id: string
  notebookId: string
  topicSlug: string | null
  topicTitle: string | null
  /** Escena Excalidraw (elementos). Formato viejo de trazos descartado en v3. */
  elements: ExcalidrawElement[]
  updatedAt: string
}

export interface Notebook {
  id: string
  title: string
  courseSlug: string | null
  courseTitle: string | null
  createdAt: string
  updatedAt: string
  pages: NotebookPage[]
  pinned: boolean
  sortOrder: number
}

export type NotebookSort = 'manual' | 'recent' | 'name' | 'course'

const STORAGE_KEY = 'algomath.notebooks.v1'

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function now(): string {
  return new Date().toISOString()
}

function isScenePage(page: unknown): page is NotebookPage {
  if (typeof page !== 'object' || page === null) return false
  const candidate = page as { elements?: unknown }
  return Array.isArray(candidate.elements)
}

function readAll(): Notebook[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as Notebook[]
    if (!Array.isArray(parsed)) return []
    let changed = false
    parsed.forEach((notebook, index) => {
      if (typeof notebook.pinned !== 'boolean') {
        notebook.pinned = false
        changed = true
      }
      if (typeof notebook.sortOrder !== 'number') {
        notebook.sortOrder = index
        changed = true
      }
      if (!Array.isArray(notebook.pages)) {
        notebook.pages = []
        changed = true
        return
      }
      const kept = notebook.pages.filter(isScenePage)
      if (kept.length !== notebook.pages.length) {
        notebook.pages = kept
        changed = true
      }
    })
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

function writeAll(notebooks: Notebook[]): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notebooks))
}

export function listNotebooks(sort: NotebookSort = 'manual'): Notebook[] {
  const notebooks = readAll()
  const pinnedFirst = (a: Notebook, b: Notebook) => Number(b.pinned) - Number(a.pinned)
  switch (sort) {
    case 'recent':
      return notebooks.sort((a, b) => pinnedFirst(a, b) || b.updatedAt.localeCompare(a.updatedAt))
    case 'name':
      return notebooks.sort((a, b) => pinnedFirst(a, b) || a.title.localeCompare(b.title, 'es'))
    case 'course':
      return notebooks.sort(
        (a, b) => pinnedFirst(a, b) || (a.courseTitle ?? 'zzz').localeCompare(b.courseTitle ?? 'zzz', 'es'),
      )
    case 'manual':
    default:
      return notebooks.sort((a, b) => pinnedFirst(a, b) || a.sortOrder - b.sortOrder)
  }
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
    pinned: false,
    sortOrder: notebooks.length,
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
    pinned: false,
    sortOrder: notebooks.length,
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

export function togglePin(id: string): Notebook | null {
  const notebooks = readAll()
  const found = notebooks.find((n) => n.id === id)
  if (!found) return null
  found.pinned = !found.pinned
  found.updatedAt = now()
  writeAll(notebooks)
  return found
}

export function reorderNotebooks(idsInOrder: string[]): void {
  const notebooks = readAll()
  const order = new Map(idsInOrder.map((id, index) => [id, index]))
  for (const notebook of notebooks) {
    const position = order.get(notebook.id)
    if (position !== undefined) {
      notebook.sortOrder = position
    }
  }
  writeAll(notebooks)
}

export function addPage(
  notebookId: string,
  init: { topicSlug?: string | null; topicTitle?: string | null } = {},
): NotebookPage | null {
  const notebooks = readAll()
  const notebook = notebooks.find((n) => n.id === notebookId)
  if (!notebook) return null
  const page: NotebookPage = {
    id: uid(),
    notebookId,
    topicSlug: init.topicSlug ?? null,
    topicTitle: init.topicTitle ?? null,
    elements: [],
    updatedAt: now(),
  }
  notebook.pages.push(page)
  notebook.updatedAt = now()
  writeAll(notebooks)
  return page
}

export function updatePageScene(
  notebookId: string,
  pageId: string,
  elements: ExcalidrawElement[],
): NotebookPage | null {
  const notebooks = readAll()
  const notebook = notebooks.find((n) => n.id === notebookId)
  if (!notebook) return null
  const page = notebook.pages.find((p) => p.id === pageId)
  if (!page) return null
  page.elements = elements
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
