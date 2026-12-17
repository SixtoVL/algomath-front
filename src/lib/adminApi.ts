import { api, apiRequest } from './api'

export type AdminCourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type TopicPdfSource = 'auto' | 'manual'
export type CourseVisibility = 'PUBLIC' | 'PRIVATE' | 'CUSTOM'

export const VISIBILITY_LABELS: Record<CourseVisibility, string> = {
  PUBLIC: 'Público',
  PRIVATE: 'Solo admin',
  CUSTOM: 'Personalizado',
}

export interface AdminCourse {
  id: number
  title: string
  slug: string
  excerpt: string | null
  status: AdminCourseStatus
  visibility: CourseVisibility
  updatedAt: string
}

export interface AdminGrant {
  user_id: number
  email: string
  name: string
}

export interface AdminCourseDetail extends AdminCourse {
  level: string | null
  duration: string | null
  cover_image: string | null
  content_md: string
  tags: string[]
  topics: AdminTopicDetail[]
  grants: AdminGrant[]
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
  sections: TopicSection[]
}

export type SectionKind =
  | 'TEXT'
  | 'IMAGE'
  | 'VIDEO'
  | 'PDF'
  | 'QUIZ'
  | 'CAROUSEL'
  | 'FLASHCARD'
  | 'EXAM'

export interface TopicSection {
  id: number
  kind: SectionKind
  payload: Record<string, unknown>
  sort_order: number
}

export interface QuizQuestion {
  q: string
  options: string[]
  answer: number
  explanation?: string
}

export interface Flashcard {
  front: string
  back: string
}

export interface CarouselSlide {
  url: string
  caption?: string
}

export type SectionInput =
  | { kind: 'TEXT'; markdown: string; title?: string }
  | { kind: 'IMAGE'; url: string; caption?: string; title?: string }
  | { kind: 'VIDEO'; url: string; title?: string }
  | { kind: 'PDF'; url: string; title?: string }
  | { kind: 'QUIZ'; questions: QuizQuestion[]; title?: string }
  | { kind: 'CAROUSEL'; images: CarouselSlide[]; title?: string }
  | { kind: 'FLASHCARD'; cards: Flashcard[]; title?: string }
  | {
      kind: 'EXAM'
      questions: QuizQuestion[]
      passScore: number
      shuffle: boolean
      title?: string
    }

export interface SectionPatch {
  markdown?: string
  url?: string
  caption?: string | null
  title?: string | null
  questions?: QuizQuestion[]
  images?: CarouselSlide[]
  cards?: Flashcard[]
  passScore?: number
  shuffle?: boolean
}

export type UserPlan = 'MONTHLY' | 'SEMESTRAL' | 'ANNUAL' | null

export const PLAN_LABELS: Record<string, string> = {
  MONTHLY: 'Mensual',
  SEMESTRAL: 'Semestral',
  ANNUAL: 'Anual',
}

export interface AdminUser {
  id: number
  email: string
  name: string
  role: 'ADMIN' | 'USER'
  status: 'ACTIVE' | 'DISABLED'
  plan: UserPlan
  notebooks_enabled: boolean
  max_devices: number
  must_change_password: boolean
}

export interface AdminCounts {
  draft: number
  published: number
  archived: number
  users: number
  revenue: AdminRevenue
}

export interface AdminRevenue {
  total: number
  byPlan: {
    monthly: { count: number; amount: number }
    semestral: { count: number; amount: number }
    annual: { count: number; amount: number }
  }
  monthlySeries: { month: string; revenue: number }[]
}

export interface CourseInput {
  title: string
  excerpt?: string
  level?: string
  duration?: string
  cover_image?: string
  visibility?: CourseVisibility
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

export function getAdminCourses(
  status?: AdminCourseStatus,
  q?: string,
): Promise<AdminCourse[]> {
  const params = new URLSearchParams()
  if (status) params.set('status', status)
  if (q?.trim()) params.set('q', q.trim())
  const query = params.toString()
  return api
    .get<{ courses: AdminCourse[] }>(`/api/admin/courses${query ? `?${query}` : ''}`)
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
  input: Partial<Omit<CourseInput, 'cover_image'>> & { cover_image?: string | null },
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

export function unpublishCourse(slug: string): Promise<{ ok: boolean }> {
  return api.post(`/api/courses/${encodeURIComponent(slug)}/unpublish`)
}

export function getGrants(slug: string): Promise<AdminGrant[]> {
  return api
    .get<{ grants: AdminGrant[] }>(`/api/courses/${encodeURIComponent(slug)}/grants`)
    .then((body) => body.grants)
}

export function addGrant(slug: string, userId: number): Promise<{ ok: boolean }> {
  return api.post(`/api/courses/${encodeURIComponent(slug)}/grants`, { user_id: userId })
}

export function removeGrant(slug: string, userId: number): Promise<void> {
  return api.del(`/api/courses/${encodeURIComponent(slug)}/grants/${userId}`)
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

export function createSection(
  courseSlug: string,
  topicSlug: string,
  input: SectionInput,
): Promise<{ section: { id: number; kind: SectionKind } }> {
  return api.post(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}/sections`,
    input,
  )
}

export function updateSection(
  courseSlug: string,
  topicSlug: string,
  id: number,
  input: SectionPatch,
): Promise<{ ok: boolean }> {
  return api.patch(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}/sections/${id}`,
    input,
  )
}

export function deleteSection(
  courseSlug: string,
  topicSlug: string,
  id: number,
): Promise<void> {
  return api.del(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}/sections/${id}`,
  )
}

export function reorderSections(
  courseSlug: string,
  topicSlug: string,
  order: number[],
): Promise<{ ok: boolean }> {
  return api.put(
    `/api/courses/${encodeURIComponent(courseSlug)}/${encodeURIComponent(topicSlug)}/sections/reorder`,
    { order },
  )
}

export function getAdminUsers(): Promise<AdminUser[]> {
  return api.get<{ users: AdminUser[] }>('/api/users').then((body) => body.users)
}

export function createAdminUser(input: {
  email: string
  name: string
  role: 'ADMIN' | 'USER'
  plan?: UserPlan
  notebooks_enabled?: boolean
}): Promise<{ user: AdminUser; tempPassword: string }> {
  return api.post('/api/users', input)
}

export function resetUserPassword(id: number): Promise<{ tempPassword: string }> {
  return api.post(`/api/users/${id}/reset-password`)
}

export function updateUser(
  id: number,
  input: {
    status?: 'ACTIVE' | 'DISABLED'
    role?: 'ADMIN' | 'USER'
    plan?: UserPlan
    notebooks_enabled?: boolean
    max_devices?: number
  },
): Promise<{ ok: boolean }> {
  return api.patch(`/api/users/${id}`, input)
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
  try {
    const body = await apiRequest<{ file: UploadedPdf }>(`/api/files?kind=${kind}`, {
      method: 'POST',
      body: form,
      signal: AbortSignal.timeout(60_000),
    })
    return body.file
  } catch {
    throw new Error(
      kind === 'pdf' ? 'No se pudo subir el PDF.' : 'No se pudo subir la imagen.',
    )
  }
}

export async function uploadPdfFile(file: File): Promise<UploadedPdf> {
  return uploadFile(file, 'pdf')
}

export async function uploadImageFile(file: File): Promise<UploadedPdf> {
  return uploadFile(file, 'image')
}

export interface AdminFile {
  id: number
  name: string
  url: string
  mime: string
  size: number
  created_at: string
  uploaded_by_name: string | null
  locations: string[]
  in_use: boolean
}

export function getAdminFiles(): Promise<{ files: AdminFile[] }> {
  return api.get('/api/files')
}

export function deleteAdminFile(id: number): Promise<{ ok: boolean }> {
  return api.del(`/api/files/${id}`)
}
