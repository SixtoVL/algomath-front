import {
  deleteByIndex,
  deleteMany,
  ensureMigrated,
  getAll,
  getByIndex,
  getOne,
  mutateOne,
  putMany,
  putOne,
} from './idb'
import type { MutateOutcome } from './idb'
import type {
  BinaryFiles,
  ExcalidrawElement,
  Notebook,
  NotebookPage,
  NotebookRecord,
  NotebookSort,
  SceneFiles,
  StoreChange,
} from './types'

const NOTEBOOKS = 'notebooks'
const PAGES = 'pages'

type Listener = (change: StoreChange) => void

const listeners = new Set<Listener>()

export function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function notify(change: StoreChange): void {
  for (const listener of [...listeners]) listener(change)
}

function uid(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function now(): string {
  return new Date().toISOString()
}

function sortNotebooks(notebooks: Notebook[], sort: NotebookSort): Notebook[] {
  const pinnedFirst = (a: Notebook, b: Notebook) => Number(b.pinned) - Number(a.pinned)
  switch (sort) {
    case 'recent':
      return notebooks.sort((a, b) => pinnedFirst(a, b) || b.updatedAt.localeCompare(a.updatedAt))
    case 'name':
      return notebooks.sort((a, b) => pinnedFirst(a, b) || a.title.localeCompare(b.title, 'es'))
    case 'course':
      return notebooks.sort(
        (a, b) =>
          pinnedFirst(a, b) ||
          (a.courseTitle ?? 'zzz').localeCompare(b.courseTitle ?? 'zzz', 'es'),
      )
    case 'manual':
    default:
      return notebooks.sort((a, b) => pinnedFirst(a, b) || a.sortOrder - b.sortOrder)
  }
}

function sortPages(pages: NotebookPage[]): NotebookPage[] {
  return pages.sort(
    (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
  )
}

function assemble(record: NotebookRecord, pagesByNotebook: Map<string, NotebookPage[]>): Notebook {
  return { ...record, pages: sortPages(pagesByNotebook.get(record.id) ?? []) }
}

async function readAllPages(): Promise<Map<string, NotebookPage[]>> {
  const pages = await getAll<NotebookPage>(PAGES)
  const grouped = new Map<string, NotebookPage[]>()
  for (const page of pages) {
    const list = grouped.get(page.notebookId) ?? []
    list.push(page)
    grouped.set(page.notebookId, list)
  }
  return grouped
}

async function readPagesOf(notebookId: string): Promise<NotebookPage[]> {
  return sortPages(await getByIndex<NotebookPage>(PAGES, 'notebookId', notebookId))
}

async function activeRecords(): Promise<NotebookRecord[]> {
  const records = await getAll<NotebookRecord>(NOTEBOOKS)
  return records.filter((record) => !record.deletedAt)
}

export async function listNotebooks(sort: NotebookSort = 'manual'): Promise<Notebook[]> {
  await ensureMigrated()
  const records = await activeRecords()
  const pagesByNotebook = await readAllPages()
  return sortNotebooks(
    records.map((record) => assemble(record, pagesByNotebook)),
    sort,
  )
}

export async function getNotebook(id: string): Promise<Notebook | null> {
  await ensureMigrated()
  const record = await getOne<NotebookRecord>(NOTEBOOKS, id)
  if (!record || record.deletedAt) return null
  return { ...record, pages: await readPagesOf(id) }
}

export async function getCourseNotebook(courseSlug: string): Promise<Notebook | null> {
  await ensureMigrated()
  const records = await activeRecords()
  const record = records.find((entry) => entry.courseSlug === courseSlug)
  if (!record) return null
  return { ...record, pages: await readPagesOf(record.id) }
}

async function insertNotebook(record: NotebookRecord): Promise<Notebook> {
  await putOne(NOTEBOOKS, record)
  notify({ origin: 'local', notebookId: record.id })
  return { ...record, pages: [] }
}

export async function ensureCourseNotebook(
  courseSlug: string,
  courseTitle: string,
): Promise<Notebook> {
  await ensureMigrated()
  const existing = await getCourseNotebook(courseSlug)
  if (existing) return existing
  const records = await getAll<NotebookRecord>(NOTEBOOKS)
  return insertNotebook({
    id: uid(),
    title: `Cuaderno · ${courseTitle}`,
    courseSlug,
    courseTitle,
    createdAt: now(),
    updatedAt: now(),
    pinned: false,
    sortOrder: records.length,
    dirty: true,
  })
}

export async function createNotebook(title: string): Promise<Notebook> {
  await ensureMigrated()
  const records = await getAll<NotebookRecord>(NOTEBOOKS)
  return insertNotebook({
    id: uid(),
    title: title.trim() || 'Cuaderno sin título',
    courseSlug: null,
    courseTitle: null,
    createdAt: now(),
    updatedAt: now(),
    pinned: false,
    sortOrder: records.length,
    dirty: true,
  })
}

export async function renameNotebook(id: string, title: string): Promise<Notebook | null> {
  await ensureMigrated()
  const record = await getOne<NotebookRecord>(NOTEBOOKS, id)
  if (!record || record.deletedAt) return null
  const next: NotebookRecord = {
    ...record,
    title: title.trim() || record.title,
    updatedAt: now(),
    dirty: true,
  }
  await putOne(NOTEBOOKS, next)
  notify({ origin: 'local', notebookId: id })
  return { ...next, pages: await readPagesOf(id) }
}

export async function deleteNotebook(id: string): Promise<void> {
  await ensureMigrated()
  const record = await getOne<NotebookRecord>(NOTEBOOKS, id)
  if (!record) return
  await putOne(NOTEBOOKS, {
    ...record,
    deletedAt: now(),
    updatedAt: now(),
    dirty: true,
  })
  notify({ origin: 'local', notebookId: id })
}

export async function togglePin(id: string): Promise<Notebook | null> {
  await ensureMigrated()
  const record = await getOne<NotebookRecord>(NOTEBOOKS, id)
  if (!record || record.deletedAt) return null
  const next: NotebookRecord = {
    ...record,
    pinned: !record.pinned,
    updatedAt: now(),
    dirty: true,
  }
  await putOne(NOTEBOOKS, next)
  notify({ origin: 'local', notebookId: id })
  return { ...next, pages: await readPagesOf(id) }
}

export async function reorderNotebooks(idsInOrder: string[]): Promise<void> {
  await ensureMigrated()
  const records = await getAll<NotebookRecord>(NOTEBOOKS)
  const order = new Map(idsInOrder.map((id, index) => [id, index]))
  const changed: NotebookRecord[] = []
  for (const record of records) {
    const position = order.get(record.id)
    if (position !== undefined && record.sortOrder !== position) {
      changed.push({ ...record, sortOrder: position, dirty: true })
    }
  }
  if (changed.length > 0) {
    await putMany(NOTEBOOKS, changed)
    notify({ origin: 'local' })
  }
}

export async function addPage(
  notebookId: string,
  init: { topicSlug?: string | null; topicTitle?: string | null } = {},
): Promise<NotebookPage | null> {
  await ensureMigrated()
  const notebook = await getOne<NotebookRecord>(NOTEBOOKS, notebookId)
  if (!notebook || notebook.deletedAt) return null
  const timestamp = now()
  const page: NotebookPage = {
    id: uid(),
    notebookId,
    topicSlug: init.topicSlug ?? null,
    topicTitle: init.topicTitle ?? null,
    elements: [],
    files: {},
    deletedInkIds: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    dirty: true,
  }
  await putOne(PAGES, page)
  await putOne(NOTEBOOKS, { ...notebook, updatedAt: timestamp })
  notify({ origin: 'local', notebookId, pageId: page.id })
  return page
}

const IMAGE_LIMIT = 1_500_000
const MAX_EDGE = 2560

const optimizedCache = new Map<string, BinaryFiles[string]>()

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('No se pudo leer la imagen'))
    image.src = src
  })
}

function hasAlpha(ctx: CanvasRenderingContext2D, width: number, height: number): boolean {
  const data = ctx.getImageData(0, 0, width, height).data
  for (let index = 3; index < data.length; index += 4) {
    if (data[index] < 255) return true
  }
  return false
}

async function optimizeFile(
  fileId: string,
  file: BinaryFiles[string],
): Promise<BinaryFiles[string]> {
  const cached = optimizedCache.get(fileId)
  if (cached) return cached
  if (typeof file.dataURL !== 'string' || file.dataURL.length <= IMAGE_LIMIT) return file
  try {
    const image = await loadImage(file.dataURL)
    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight, 1))
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) return file
    ctx.drawImage(image, 0, 0, width, height)
    const keepPng = file.mimeType === 'image/png' && hasAlpha(ctx, width, height)
    const dataURL = (keepPng
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.85)) as BinaryFiles[string]['dataURL']
    const next: BinaryFiles[string] = {
      ...file,
      dataURL,
      mimeType: keepPng ? 'image/png' : 'image/jpeg',
    }
    optimizedCache.set(fileId, next)
    return next
  } catch {
    optimizedCache.set(fileId, file)
    return file
  }
}

async function optimizeFiles(files: SceneFiles): Promise<SceneFiles> {
  const entries = Object.entries(files)
  if (entries.length === 0) return files
  const next: SceneFiles = {}
  for (const [fileId, file] of entries) {
    next[fileId] = await optimizeFile(fileId, file)
  }
  return next
}

export async function updatePageScene(
  notebookId: string,
  pageId: string,
  elements: ExcalidrawElement[],
  files: SceneFiles,
): Promise<NotebookPage | null> {
  await ensureMigrated()
  const notebook = await getOne<NotebookRecord>(NOTEBOOKS, notebookId)
  const page = await getOne<NotebookPage>(PAGES, pageId)
  if (!notebook || notebook.deletedAt || !page || page.deletedAt) return null

  const alive = elements.filter((element) => !element.isDeleted)
  const tombstones = new Set(page.deletedInkIds)
  const nextIds = new Set(alive.map((element) => element.id))
  for (const previous of page.elements) {
    if (!previous.isDeleted && !nextIds.has(previous.id)) tombstones.add(previous.id)
  }
  for (const element of alive) tombstones.delete(element.id)

  const deletedInkIds = [...tombstones]
  if (
    JSON.stringify(alive) === JSON.stringify(page.elements) &&
    JSON.stringify(deletedInkIds) === JSON.stringify(page.deletedInkIds) &&
    Object.keys(files).every((fileId) => fileId in page.files)
  ) {
    return page
  }

  const timestamp = now()
  const next: NotebookPage = {
    ...page,
    elements: alive,
    files: await optimizeFiles(files),
    deletedInkIds,
    updatedAt: timestamp,
    dirty: true,
  }
  await putOne(PAGES, next)
  await putOne(NOTEBOOKS, { ...notebook, updatedAt: timestamp })
  notify({ origin: 'local', notebookId, pageId })
  return next
}

export async function deletePage(notebookId: string, pageId: string): Promise<void> {
  await ensureMigrated()
  const notebook = await getOne<NotebookRecord>(NOTEBOOKS, notebookId)
  const page = await getOne<NotebookPage>(PAGES, pageId)
  if (!notebook || !page) return
  const timestamp = now()
  await putOne(PAGES, {
    ...page,
    deletedAt: timestamp,
    updatedAt: timestamp,
    dirty: true,
  })
  await putOne(NOTEBOOKS, { ...notebook, updatedAt: timestamp })
  notify({ origin: 'local', notebookId, pageId })
}

export async function loadNotebookRecords(): Promise<NotebookRecord[]> {
  await ensureMigrated()
  return getAll<NotebookRecord>(NOTEBOOKS)
}

export async function loadPageRecords(): Promise<NotebookPage[]> {
  await ensureMigrated()
  return getAll<NotebookPage>(PAGES)
}

export async function loadNotebookRecord(id: string): Promise<NotebookRecord | undefined> {
  await ensureMigrated()
  return getOne<NotebookRecord>(NOTEBOOKS, id)
}

export async function loadPageRecord(id: string): Promise<NotebookPage | undefined> {
  await ensureMigrated()
  return getOne<NotebookPage>(PAGES, id)
}

export async function saveNotebookRecord(record: NotebookRecord): Promise<void> {
  await putOne(NOTEBOOKS, record)
}

export async function savePageRecord(page: NotebookPage): Promise<void> {
  await putOne(PAGES, page)
}

export async function hardDeleteNotebook(id: string): Promise<void> {
  await deleteByIndex(PAGES, 'notebookId', id)
  await deleteMany(NOTEBOOKS, [id])
}

export async function hardDeletePage(id: string): Promise<void> {
  await deleteMany(PAGES, [id])
}

export type RecordMutation<T> = (current: T | undefined) => MutateOutcome<T>

export function mutateNotebookRecord(
  id: string,
  mutate: RecordMutation<NotebookRecord>,
): Promise<boolean> {
  return mutateOne<NotebookRecord>(NOTEBOOKS, id, mutate)
}

export function mutatePageRecord(
  id: string,
  mutate: RecordMutation<NotebookPage>,
): Promise<boolean> {
  return mutateOne<NotebookPage>(PAGES, id, mutate)
}
