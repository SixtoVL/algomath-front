import type { ExcalidrawElement, NotebookRecord, NotebookPage } from './types'

const DB_NAME = 'algomath-notebooks'
const DB_VERSION = 1
const LEGACY_KEY = 'algomath.notebooks.v1'

const NOTEBOOKS = 'notebooks'
const PAGES = 'pages'
const META = 'meta'

let openPromise: Promise<IDBDatabase> | null = null
let migratePromise: Promise<void> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (!openPromise) {
    openPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION)
      request.onupgradeneeded = () => {
        const database = request.result
        if (!database.objectStoreNames.contains(NOTEBOOKS)) {
          database.createObjectStore(NOTEBOOKS, { keyPath: 'id' })
        }
        if (!database.objectStoreNames.contains(PAGES)) {
          const pages = database.createObjectStore(PAGES, { keyPath: 'id' })
          pages.createIndex('notebookId', 'notebookId', { unique: false })
        }
        if (!database.objectStoreNames.contains(META)) {
          database.createObjectStore(META, { keyPath: 'key' })
        }
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error ?? new Error('No se pudo abrir IndexedDB'))
    })
  }
  return openPromise
}

function toPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Error de IndexedDB'))
  })
}

function txCompletion(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Transacción de IndexedDB fallida'))
    tx.onabort = () => reject(tx.error ?? new Error('Transacción de IndexedDB abortada'))
  })
}

export async function getAll<T>(storeName: string): Promise<T[]> {
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readonly')
  const result = await toPromise(tx.objectStore(storeName).getAll())
  return result as T[]
}

export async function getOne<T>(storeName: string, key: string): Promise<T | undefined> {
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readonly')
  const result = await toPromise(tx.objectStore(storeName).get(key))
  return result as T | undefined
}

export async function getByIndex<T>(
  storeName: string,
  indexName: string,
  key: string,
): Promise<T[]> {
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readonly')
  const result = await toPromise(tx.objectStore(storeName).index(indexName).getAll(key))
  return result as T[]
}

export async function putMany(storeName: string, values: unknown[]): Promise<void> {
  if (values.length === 0) return
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readwrite')
  const store = tx.objectStore(storeName)
  for (const value of values) store.put(value)
  await txCompletion(tx)
}

export async function putOne(storeName: string, value: unknown): Promise<void> {
  await putMany(storeName, [value])
}

export async function deleteMany(storeName: string, keys: string[]): Promise<void> {
  if (keys.length === 0) return
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readwrite')
  const store = tx.objectStore(storeName)
  for (const key of keys) store.delete(key)
  await txCompletion(tx)
}

export async function deleteByIndex(
  storeName: string,
  indexName: string,
  key: string,
): Promise<void> {
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readwrite')
  const request = tx.objectStore(storeName).index(indexName).getAll(key)
  const rows = (await toPromise(request)) as { id: string }[]
  const store = tx.objectStore(storeName)
  for (const row of rows) store.delete(row.id)
  await txCompletion(tx)
}

export async function getMeta<T>(key: string): Promise<T | undefined> {
  const row = await getOne<{ key: string; value: T }>(META, key)
  return row?.value
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  await putOne(META, { key, value })
}

export type MutateOutcome<T> = { op: 'none' } | { op: 'put'; value: T } | { op: 'delete' }

export async function mutateOne<T extends { id: string }>(
  storeName: string,
  id: string,
  mutate: (current: T | undefined) => MutateOutcome<T>,
): Promise<boolean> {
  const database = await openDatabase()
  const tx = database.transaction(storeName, 'readwrite')
  const store = tx.objectStore(storeName)
  const current = (await toPromise(store.get(id))) as T | undefined
  const outcome = mutate(current)
  if (outcome.op === 'put') store.put(outcome.value)
  if (outcome.op === 'delete') store.delete(id)
  await txCompletion(tx)
  return outcome.op !== 'none'
}

function isoOrNow(value: unknown): string {
  if (typeof value === 'string' && !Number.isNaN(Date.parse(value))) {
    return new Date(value).toISOString()
  }
  return new Date().toISOString()
}

function normalizePage(raw: unknown, notebookId: string): NotebookPage | null {
  if (typeof raw !== 'object' || raw === null) return null
  const candidate = raw as Partial<NotebookPage>
  if (typeof candidate.id !== 'string' || !candidate.id) return null
  if (!Array.isArray(candidate.elements)) return null
  const updatedAt = isoOrNow(candidate.updatedAt)
  return {
    id: candidate.id,
    notebookId,
    topicSlug: typeof candidate.topicSlug === 'string' ? candidate.topicSlug : null,
    topicTitle: typeof candidate.topicTitle === 'string' ? candidate.topicTitle : null,
    elements: candidate.elements as ExcalidrawElement[],
    files: {},
    deletedInkIds: [],
    createdAt: updatedAt,
    updatedAt,
  }
}

async function migrateFromLocalStorage(): Promise<void> {
  const flag = await getOne<{ key: string; value: boolean }>(META, 'migratedFromLs')
  if (flag) return
  let legacy: unknown
  try {
    const raw = localStorage.getItem(LEGACY_KEY)
    legacy = raw ? (JSON.parse(raw) as unknown) : null
  } catch {
    legacy = null
  }
  if (Array.isArray(legacy)) {
    const notebookValues: NotebookRecord[] = []
    const pageValues: NotebookPage[] = []
    for (const rawNotebook of legacy) {
      if (typeof rawNotebook !== 'object' || rawNotebook === null) continue
      const candidate = rawNotebook as Partial<NotebookRecord> & { pages?: unknown }
      if (typeof candidate.id !== 'string' || !candidate.id) continue
      const updatedAt = isoOrNow(candidate.updatedAt)
      notebookValues.push({
        id: candidate.id,
        title:
          typeof candidate.title === 'string' && candidate.title.trim()
            ? candidate.title
            : 'Cuaderno sin título',
        courseSlug: typeof candidate.courseSlug === 'string' ? candidate.courseSlug : null,
        courseTitle: typeof candidate.courseTitle === 'string' ? candidate.courseTitle : null,
        createdAt: isoOrNow(candidate.createdAt),
        updatedAt,
        pinned: candidate.pinned === true,
        sortOrder: typeof candidate.sortOrder === 'number' ? candidate.sortOrder : notebookValues.length,
        dirty: true,
      })
      if (Array.isArray(candidate.pages)) {
        for (const rawPage of candidate.pages) {
          const page = normalizePage(rawPage, candidate.id)
          if (page) pageValues.push({ ...page, dirty: true })
        }
      }
    }
    await putMany(NOTEBOOKS, notebookValues)
    await putMany(PAGES, pageValues)
  }
  await putOne(META, { key: 'migratedFromLs', value: true })
}

export function ensureMigrated(): Promise<void> {
  if (!migratePromise) {
    migratePromise = migrateFromLocalStorage().catch((error: unknown) => {
      migratePromise = null
      throw error
    })
  }
  return migratePromise
}
