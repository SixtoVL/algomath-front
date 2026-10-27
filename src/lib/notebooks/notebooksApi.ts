import { api } from '../api'
import type { NotebookPage, NotebookRecord } from './types'

export interface SyncedPage {
  id: string
  topic_slug: string | null
  topic_title: string | null
  created_at: string
  updated_at: string
  version: number
  elements: unknown[]
  files: Record<string, unknown>
  deleted_ink_ids: string[]
}

export interface SyncedNotebookMeta {
  id: string
  title: string
  course_slug: string | null
  course_title: string | null
  pinned: boolean
  sort_order: number
  created_at: string
  updated_at: string
}

export interface SyncedNotebook extends SyncedNotebookMeta {
  pages: SyncedPage[]
  deleted_page_ids: string[]
}

export interface SyncPullResponse {
  notebooks: SyncedNotebook[]
  deleted: string[]
  syncedAt: string
}

export function pullNotebooks(since: string | null): Promise<SyncPullResponse> {
  const query = since ? `?since=${encodeURIComponent(since)}` : ''
  return api.get<SyncPullResponse>(`/api/notebooks${query}`)
}

export function pushNotebookMeta(
  id: string,
  record: NotebookRecord,
): Promise<{ notebook: SyncedNotebookMeta }> {
  return api.put<{ notebook: SyncedNotebookMeta }>(`/api/notebooks/${encodeURIComponent(id)}`, {
    title: record.title,
    course_slug: record.courseSlug,
    course_title: record.courseTitle,
    pinned: record.pinned,
    sort_order: record.sortOrder,
    created_at: record.createdAt,
    updated_at: record.updatedAt,
  })
}

export function pushPage(
  notebookId: string,
  page: NotebookPage,
): Promise<{ page: SyncedPage }> {
  return api.put<{ page: SyncedPage }>(
    `/api/notebooks/${encodeURIComponent(notebookId)}/pages/${encodeURIComponent(page.id)}`,
    {
      topic_slug: page.topicSlug,
      topic_title: page.topicTitle,
      created_at: page.createdAt,
      updated_at: page.updatedAt,
      base_version: page.serverVersion ?? 0,
      elements: page.elements,
      files: page.files,
      deleted_ink_ids: page.deletedInkIds,
    },
  )
}

export function deleteNotebookRemote(id: string): Promise<null> {
  return api.del<null>(`/api/notebooks/${encodeURIComponent(id)}`)
}

export function deletePageRemote(notebookId: string, pageId: string): Promise<null> {
  return api.del<null>(
    `/api/notebooks/${encodeURIComponent(notebookId)}/pages/${encodeURIComponent(pageId)}`,
  )
}
