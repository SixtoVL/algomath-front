import type { ExcalidrawElement } from './types'

export interface MergeSceneState {
  elements: ExcalidrawElement[]
  files: Record<string, unknown>
  deletedInkIds: string[]
}

type MergeElement = {
  id: string
  updated?: number
  isDeleted?: boolean
  type?: string
  fileId?: string
  [key: string]: unknown
}

function asMergeElement(element: ExcalidrawElement): MergeElement {
  return element as unknown as MergeElement
}

function elementKey(element: MergeElement): string {
  return JSON.stringify(element)
}

function pickWinner(current: MergeElement, incoming: MergeElement): MergeElement {
  const currentUpdated = typeof current.updated === 'number' ? current.updated : 0
  const incomingUpdated = typeof incoming.updated === 'number' ? incoming.updated : 0
  if (incomingUpdated > currentUpdated) return incoming
  if (currentUpdated > incomingUpdated) return current
  return elementKey(incoming) > elementKey(current) ? incoming : current
}

function referencedFileIds(alive: MergeElement[]): Set<string> {
  const referenced = new Set<string>()
  for (const element of alive) {
    if (element.type === 'image' && typeof element.fileId === 'string') {
      referenced.add(element.fileId)
    }
  }
  return referenced
}

export function mergeScene(a: MergeSceneState, b: MergeSceneState): MergeSceneState {
  const dead = new Set<string>([...a.deletedInkIds, ...b.deletedInkIds])
  for (const raw of [...a.elements, ...b.elements]) {
    const element = asMergeElement(raw)
    if (element.isDeleted === true && typeof element.id === 'string') dead.add(element.id)
  }

  const byId = new Map<string, MergeElement>()
  for (const raw of [...a.elements, ...b.elements]) {
    const element = asMergeElement(raw)
    if (typeof element.id !== 'string' || element.isDeleted === true) continue
    if (dead.has(element.id)) continue
    const existing = byId.get(element.id)
    byId.set(element.id, existing ? pickWinner(existing, element) : element)
  }
  const elements = [...byId.values()] as unknown as ExcalidrawElement[]

  const referenced = referencedFileIds([...byId.values()])
  const files: Record<string, unknown> = {}
  for (const [fileId, entry] of Object.entries({ ...a.files, ...b.files })) {
    if (referenced.has(fileId)) files[fileId] = entry
  }

  return { elements, files, deletedInkIds: [...dead] }
}
