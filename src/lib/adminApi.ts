import { api } from './api'

export type AdminCourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type TopicPdfSource = 'auto' | 'manual'

export interface AdminCourse {
  id: number
  title: string
  slug: string
  excerpt: string | null
  status: AdminCourseStatus
  visibility: 'PUBLIC' | 'PRIVATE' | 'PROTECTED'
  updatedAt: string
}

export interface AdminCourseDetail extends AdminCourse {
  level: string | null
  duration: string | null
  cover_image: string | null
  content_md: string
  tags: string[]
  topics: AdminTopicDetail[]
}

export interface AdminTopicDetail {
  id: number
  title: string
  slug: string
  excerpt: string | null
  content_md: string
  sort_order: number
  pdf_url: string | null
  pdf_source: TopicPdfSource
}

export interface AdminUser {
  id: number
  email: string
  name: string
  role: 'ADMIN' | 'USER'
  status: 'ACTIVE' | 'DISABLED'
}

export interface AdminInvitation {
  id: number
  email: string
  role: 'ADMIN' | 'USER'
  expiresAt: string
}

export interface AdminCounts {
  draft: number
  published: number
  archived: number
  users: number
}

export interface CourseInput {
  title: string
  slug: string
  excerpt?: string
  level?: string
  duration?: string
  cover_image?: string
  visibility?: 'PUBLIC' | 'PRIVATE' | 'PROTECTED'
  content_md: string
  tags?: string[]
}

export interface TopicInput {
  title: string
  slug: string
  excerpt?: string
  content_md: string
}

export function getAdminCounts(): Promise<AdminCounts> {
  return api.get<AdminCounts>('/api/admin/counts')
}

export function getAdminCourses(status?: AdminCourseStatus): Promise<AdminCourse[]> {
  const query = status ? `?status=${status}` : ''
  return api
    .get<{ courses: AdminCourse[] }>(`/api/admin/courses${query}`)
    .then((body) => body.courses)
}

export function getAdminCourse(slug: string): Promise<{ course: AdminCourseDetail }> {
  return api.get(`/api/admin/courses/${encodeURIComponent(slug)}`)
}

export function createCourse(input: CourseInput): Promise<{ course: { id: number; slug: string } }> {
  return api.post('/api/courses', input)
}

export function updateCourse(
  slug: string,
  input: Partial<CourseInput>,
): Promise<{ ok: boolean }> {
  return api.patch(`/api/courses/${encodeURIComponent(slug)}`, input)
}

export function publishCourse(slug: string): Promise<{ ok: boolean; pdfRegenerated: number }> {
  return api.post(`/api/courses/${encodeURIComponent(slug)}/publish`)
}

export function archiveCourse(slug: string): Promise<{ ok: boolean }> {
  return api.post(`/api/courses/${encodeURIComponent(slug)}/archive`)
}

export function restoreCourse(slug: string): Promise<{ ok: boolean }> {
  return api.post(`/api/courses/${encodeURIComponent(slug)}/restore`)
}

export function deleteCourse(slug: string): Promise<void> {
  return api.del(`/api/courses/${encodeURIComponent(slug)}`)
}

export function createTopic(
  courseSlug: string,
  input: TopicInput,
): Promise<{ topic: { id: number; slug: string }; pdf: { generated: boolean } }> {
  return api.post(`/api/courses/${encodeURIComponent(courseSlug)}/topics`, input)
}

export function updateTopic(
  courseSlug: string,
  topicSlug: string,
  input: Partial<TopicInput>,
): Promise<{ ok: boolean; pdf: { generated: boolean } }> {
  return api.patch(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}`,
    input,
  )
}

export function deleteTopic(courseSlug: string, topicSlug: string): Promise<void> {
  return api.del(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}`,
  )
}

export function reorderTopics(courseSlug: string, order: number[]): Promise<{ ok: boolean }> {
  return api.put(`/api/courses/${encodeURIComponent(courseSlug)}/topics/reorder`, { order })
}

export function getAdminUsers(): Promise<AdminUser[]> {
  return api.get<{ users: AdminUser[] }>('/api/users').then((body) => body.users)
}

export function updateUser(
  id: number,
  input: { status?: 'ACTIVE' | 'DISABLED'; role?: 'ADMIN' | 'USER' },
): Promise<{ ok: boolean }> {
  return api.patch(`/api/users/${id}`, input)
}

interface ApiInvitation {
  id: number
  email: string
  role: 'ADMIN' | 'USER'
  expires_at: string
}

export function getAdminInvitations(): Promise<AdminInvitation[]> {
  return api
    .get<{ invitations: ApiInvitation[] }>('/api/invitations')
    .then((body) =>
      body.invitations.map((inv) => ({
        id: inv.id,
        email: inv.email,
        role: inv.role,
        expiresAt: inv.expires_at,
      })),
    )
}

export function createInvitation(
  email: string,
  role: 'ADMIN' | 'USER',
): Promise<{ invitation: { id: number; email: string }; registerToken: string }> {
  return api.post('/api/invitations', { email, role })
}

export function deleteInvitation(id: number): Promise<void> {
  return api.del(`/api/invitations/${id}`)
}

export function getAdminTags(): Promise<string[]> {
  return api
    .get<{ tags: { name: string; slug: string }[] }>('/api/admin/tags')
    .then((body) => body.tags.map((tag) => tag.name))
}

export interface UploadedPdf {
  key: string
  url: string
  mime: string
  size: number
}

async function uploadFile(file: File, kind: 'pdf' | 'image'): Promise<UploadedPdf> {
  const form = new FormData()
  form.append('file', file, file.name)
  const response = await fetch(`/api/files?kind=${kind}`, {
    method: 'POST',
    credentials: 'include',
    body: form,
  })
  if (!response.ok) {
    throw new Error(
      kind === 'pdf' ? 'No se pudo subir el PDF.' : 'No se pudo subir la imagen.',
    )
  }
  const body = (await response.json()) as { file: UploadedPdf }
  return body.file
}

export async function uploadPdfFile(file: File): Promise<UploadedPdf> {
  return uploadFile(file, 'pdf')
}

export async function uploadImageFile(file: File): Promise<UploadedPdf> {
  return uploadFile(file, 'image')
}

export async function regenerateTopicPdf(
  courseSlug: string,
  topicSlug: string,
): Promise<{ pdf_url: string }> {
  const body = await api.post<{ ok: boolean; pdf_url: string }>(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}/pdf/regenerate`,
    {},
  )
  return { pdf_url: body.pdf_url }
}

export async function setTopicPdf(
  courseSlug: string,
  topicSlug: string,
  patch: { pdf_url?: string | null; pdf_source?: TopicPdfSource },
): Promise<void> {
  await api.patch(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}`,
    patch,
  )
}
