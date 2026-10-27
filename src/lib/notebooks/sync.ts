import { ApiError } from '../api'
import { getMeta, setMeta } from './idb'
import { mergeScene } from './mergeScene'
import {
  deleteNotebookRemote,
  deletePageRemote,
  pullNotebooks,
  pushNotebookMeta,
  pushPage,
} from './notebooksApi'
import type { SyncedNotebook, SyncedPage } from './notebooksApi'
import {
  hardDeleteNotebook,
  hardDeletePage,
  loadNotebookRecord,
  loadNotebookRecords,
  loadPageRecord,
  loadPageRecords,
  mutateNotebookRecord,
  mutatePageRecord,
  notify,
  saveNotebookRecord,
  savePageRecord,
  subscribe,
} from './store'
import type { ExcalidrawElement, NotebookPage, NotebookRecord, SceneFiles } from './types'

const DEBOUNCE_MS = 1500
const INTERVAL_MS = 60_000
const BACKOFF_START_MS = 1_000
const BACKOFF_MAX_MS = 300_000

function cursorKey(userId: number): string {
  return `syncedAt:${userId}`
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404
}

function isConflict(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409
}

function metaFromServer(notebook: SyncedNotebook): NotebookRecord {
  return {
    id: notebook.id,
    title: notebook.title,
    courseSlug: notebook.course_slug,
    courseTitle: notebook.course_title,
    createdAt: notebook.created_at,
    updatedAt: notebook.updated_at,
    pinned: notebook.pinned,
    sortOrder: notebook.sort_order,
    dirty: false,
  }
}

function pageFromServer(notebookId: string, page: SyncedPage): NotebookPage {
  return {
    id: page.id,
    notebookId,
    topicSlug: page.topic_slug,
    topicTitle: page.topic_title,
    elements: page.elements as ExcalidrawElement[],
    files: page.files as SceneFiles,
    deletedInkIds: page.deleted_ink_ids,
    createdAt: page.created_at,
    updatedAt: page.updated_at,
    dirty: false,
    serverVersion: page.version,
  }
}

function metaShape(record: NotebookRecord): string {
  return JSON.stringify({
    id: record.id,
    title: record.title,
    courseSlug: record.courseSlug,
    courseTitle: record.courseTitle,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
    pinned: record.pinned,
    sortOrder: record.sortOrder,
  })
}

function pageShape(page: NotebookPage): string {
  return JSON.stringify({
    id: page.id,
    notebookId: page.notebookId,
    topicSlug: page.topicSlug,
    topicTitle: page.topicTitle,
    elements: page.elements,
    files: page.files,
    deletedInkIds: page.deletedInkIds,
    createdAt: page.createdAt,
    updatedAt: page.updatedAt,
  })
}

function pageState(page: NotebookPage) {
  return {
    elements: page.elements,
    files: page.files as Record<string, unknown>,
    deletedInkIds: page.deletedInkIds,
  }
}

class NotebooksSyncEngine {
  private readonly userId: number
  private stopped = false
  private running: Promise<void> | null = null
  private backoffMs = 0
  private debounceTimer: number | null = null
  private intervalId: number | null = null
  private unsubscribe: (() => void) | null = null
  private changed = false

  constructor(userId: number) {
    this.userId = userId
  }

  start(): void {
    this.unsubscribe = subscribe(() => this.schedule())
    window.addEventListener('online', this.handleWake)
    document.addEventListener('visibilitychange', this.handleWake)
    this.intervalId = window.setInterval(() => this.handleWake(), INTERVAL_MS)
    this.wake()
  }

  stop(): void {
    this.stopped = true
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer)
    if (this.intervalId !== null) window.clearInterval(this.intervalId)
    window.removeEventListener('online', this.handleWake)
    document.removeEventListener('visibilitychange', this.handleWake)
    this.unsubscribe?.()
    this.unsubscribe = null
  }

  private handleWake = (): void => {
    if (document.visibilityState === 'hidden') return
    this.wake()
  }

  private wake(): void {
    this.backoffMs = 0
    this.schedule(0)
  }

  private schedule(delay = DEBOUNCE_MS): void {
    if (this.stopped) return
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer)
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = null
      void this.syncNow()
    }, delay)
  }

  private syncNow(): Promise<void> {
    if (this.stopped) return Promise.resolve()
    if (!this.running) {
      this.running = this.cycle()
        .then(() => {
          this.backoffMs = 0
        })
        .catch((error: unknown) => {
          console.error('[notebooks sync]', error)
          this.backoffMs = Math.min(
            this.backoffMs > 0 ? this.backoffMs * 2 : BACKOFF_START_MS,
            BACKOFF_MAX_MS,
          )
          this.schedule(this.backoffMs)
        })
        .finally(() => {
          this.running = null
        })
    }
    return this.running
  }

  private async cycle(): Promise<void> {
    this.changed = false
    await this.pushAll()
    if (this.stopped) return
    const since = (await getMeta<string>(cursorKey(this.userId))) ?? null
    const pulled = await this.applyPull(since)
    if (this.changed || pulled) {
      notify({ origin: 'sync' })
    }
    if (await this.hasDirty()) {
      this.schedule()
    }
  }

  private async hasDirty(): Promise<boolean> {
    const records = await loadNotebookRecords()
    if (records.some((record) => record.dirty)) return true
    const pages = await loadPageRecords()
    return pages.some((page) => page.dirty)
  }

  private async pushAll(): Promise<void> {
    const records = await loadNotebookRecords()
    const pages = await loadPageRecords()
    const removedNotebooks = new Set<string>()

    for (const record of records) {
      if (!record.deletedAt || !record.dirty) continue
      try {
        await deleteNotebookRemote(record.id)
      } catch (error) {
        if (!isNotFound(error)) throw error
      }
      await hardDeleteNotebook(record.id)
      removedNotebooks.add(record.id)
      this.changed = true
    }

    for (const page of pages) {
      if (removedNotebooks.has(page.notebookId) || !page.deletedAt || !page.dirty) continue
      try {
        await deletePageRemote(page.notebookId, page.id)
      } catch (error) {
        if (!isNotFound(error)) throw error
      }
      await hardDeletePage(page.id)
      this.changed = true
    }

    for (const record of records) {
      if (record.deletedAt || !record.dirty || removedNotebooks.has(record.id)) continue
      try {
        await this.pushNotebook(record)
      } catch (error) {
        if (isNotFound(error)) {
          await hardDeleteNotebook(record.id)
          removedNotebooks.add(record.id)
          this.changed = true
          continue
        }
        if (isConflict(error)) {
          await this.resolveCourseSlugConflict(record.id)
          return
        }
        throw error
      }
    }

    for (const page of pages) {
      if (removedNotebooks.has(page.notebookId) || page.deletedAt || !page.dirty) continue
      await this.pushOnePage(page)
    }
  }

  private async pushNotebook(record: NotebookRecord): Promise<void> {
    const response = await pushNotebookMeta(record.id, record)
    const meta = response.notebook
    const changed = await mutateNotebookRecord(record.id, (current) => {
      if (!current || current.deletedAt) return { op: 'none' }
      if (current.updatedAt !== record.updatedAt) return { op: 'none' }
      return {
        op: 'put',
        value: {
          ...current,
          title: meta.title,
          courseSlug: meta.course_slug,
          courseTitle: meta.course_title,
          pinned: meta.pinned,
          sortOrder: meta.sort_order,
          createdAt: meta.created_at,
          updatedAt: meta.updated_at,
          dirty: false,
        },
      }
    })
    if (changed) this.changed = true
  }

  private async pushOnePage(page: NotebookPage): Promise<void> {
    try {
      const response = await pushPage(page.notebookId, page)
      const server = response.page
      const changed = await mutatePageRecord(page.id, (current) => {
        if (!current || current.deletedAt) return { op: 'none' }
        if (current.updatedAt !== page.updatedAt) {
          const merged = mergeScene(
            {
              elements: server.elements as ExcalidrawElement[],
              files: server.files,
              deletedInkIds: server.deleted_ink_ids,
            },
            pageState(current),
          )
          return {
            op: 'put',
            value: {
              ...current,
              elements: merged.elements,
              files: merged.files as SceneFiles,
              deletedInkIds: merged.deletedInkIds,
              serverVersion: server.version,
              dirty: true,
            },
          }
        }
        return {
          op: 'put',
          value: {
            ...current,
            topicSlug: server.topic_slug,
            topicTitle: server.topic_title,
            elements: server.elements as ExcalidrawElement[],
            files: server.files as SceneFiles,
            deletedInkIds: server.deleted_ink_ids,
            createdAt: server.created_at,
            updatedAt: server.updated_at,
            serverVersion: server.version,
            dirty: false,
          },
        }
      })
      if (changed) this.changed = true
    } catch (error) {
      if (isNotFound(error)) {
        const removed = await mutatePageRecord(page.id, (current) => {
          if (!current || current.deletedAt) return { op: 'none' }
          return { op: 'delete' }
        })
        if (removed) this.changed = true
        return
      }
      throw error
    }
  }

  private async resolveCourseSlugConflict(failedId: string): Promise<void> {
    await this.applyPull(null)
    const failed = await loadNotebookRecord(failedId)
    if (!failed || failed.deletedAt || !failed.courseSlug) return
    const records = await loadNotebookRecords()
    const target = records.find(
      (record) =>
        record.id !== failedId &&
        !record.deletedAt &&
        !record.dirty &&
        record.courseSlug === failed.courseSlug,
    )
    if (!target) return
    const pages = (await loadPageRecords()).filter(
      (page) => page.notebookId === failedId && !page.deletedAt,
    )
    for (const page of pages) {
      await savePageRecord({ ...page, notebookId: target.id, dirty: true })
    }
    await hardDeleteNotebook(failedId)
    this.changed = true
  }

  private async applyPull(since: string | null): Promise<boolean> {
    const response = await pullNotebooks(since)
    let changed = false

    for (const notebook of response.notebooks) {
      const existed = await loadNotebookRecord(notebook.id)
      if (!existed) {
        await saveNotebookRecord(metaFromServer(notebook))
        changed = true
      } else {
        const adopted = await mutateNotebookRecord(notebook.id, (current) => {
          if (!current || current.dirty || current.deletedAt) return { op: 'none' }
          const next = metaFromServer(notebook)
          if (metaShape(next) === metaShape(current)) return { op: 'none' }
          return { op: 'put', value: next }
        })
        if (adopted) changed = true
      }

      for (const page of notebook.pages) {
        const pageExisted = existed ? await loadPageRecord(page.id) : undefined
        if (!pageExisted) {
          await savePageRecord(pageFromServer(notebook.id, page))
          changed = true
        } else {
          const adoptedPage = await mutatePageRecord(page.id, (current) => {
            if (!current || current.dirty || current.deletedAt) return { op: 'none' }
            const next = pageFromServer(notebook.id, page)
            if (pageShape(next) === pageShape(current)) return { op: 'none' }
            return { op: 'put', value: next }
          })
          if (adoptedPage) changed = true
        }
      }

      for (const pageId of notebook.deleted_page_ids) {
        const removed = await mutatePageRecord(pageId, (current) => {
          if (!current || current.dirty) return { op: 'none' }
          return { op: 'delete' }
        })
        if (removed) changed = true
      }
    }

    for (const notebookId of response.deleted) {
      const local = await loadNotebookRecord(notebookId)
      if (local && !local.dirty) {
        await hardDeleteNotebook(notebookId)
        changed = true
      }
    }

    await setMeta(cursorKey(this.userId), response.syncedAt)
    return changed
  }
}

export function startNotebookSync(userId: number): () => void {
  const engine = new NotebooksSyncEngine(userId)
  engine.start()
  return () => engine.stop()
}
