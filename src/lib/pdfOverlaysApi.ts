import { api } from './api'

export type PdfOverlayKind = 'HIGHLIGHT' | 'UNDERLINE' | 'STRIKE' | 'COMMENT' | 'DRAW'

export interface PdfOverlayRect {
  x: number
  y: number
  w: number
  h: number
  points?: number[]
  color?: string
  strokeWidth?: number
  opacity?: number
}

export interface PdfOverlay {
  id: number
  kind: PdfOverlayKind
  page: number
  rects: PdfOverlayRect[]
  text: string | null
  created_at: string
}

export interface PdfOverlayList {
  overlays: PdfOverlay[]
  outdatedCount: number
}

export function getTopicPdfOverlays(
  courseSlug: string,
  topicSlug: string,
  url: string,
): Promise<PdfOverlayList> {
  return api.get(
    `/api/courses/${courseSlug}/${topicSlug}/pdf/overlays?url=${encodeURIComponent(url)}`,
  )
}

export function createTopicPdfOverlay(
  courseSlug: string,
  topicSlug: string,
  body: {
    url: string
    kind: PdfOverlayKind
    page: number
    rects: PdfOverlayRect[]
    text?: string
  },
): Promise<{ overlay: { id: number } }> {
  return api.post(`/api/courses/${courseSlug}/${topicSlug}/pdf/overlays`, body)
}

export function deleteTopicPdfOverlay(
  courseSlug: string,
  topicSlug: string,
  id: number,
): Promise<null> {
  return api.del(`/api/courses/${courseSlug}/${topicSlug}/pdf/overlays/${id}`)
}
