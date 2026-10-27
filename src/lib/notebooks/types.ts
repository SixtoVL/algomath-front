import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import type { BinaryFiles } from '@excalidraw/excalidraw/types'

export type { BinaryFiles, ExcalidrawElement }

export type SceneFiles = BinaryFiles

export interface NotebookPage {
  id: string
  notebookId: string
  topicSlug: string | null
  topicTitle: string | null
  elements: ExcalidrawElement[]
  files: SceneFiles
  deletedInkIds: string[]
  createdAt: string
  updatedAt: string
  deletedAt?: string
  dirty?: boolean
  serverVersion?: number
}

export interface NotebookRecord {
  id: string
  title: string
  courseSlug: string | null
  courseTitle: string | null
  createdAt: string
  updatedAt: string
  pinned: boolean
  sortOrder: number
  deletedAt?: string
  dirty?: boolean
}

export interface Notebook extends NotebookRecord {
  pages: NotebookPage[]
}

export type NotebookSort = 'manual' | 'recent' | 'name' | 'course'

export interface StoreChange {
  origin: 'local' | 'sync'
  notebookId?: string | null
  pageId?: string | null
}
