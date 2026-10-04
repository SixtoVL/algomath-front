import { api } from './api'

export interface ApiCourseListItem {
  slug: string
  title: string
  excerpt: string | null
  subject: string | null
  topic: string | null
  published_at: string | null
}

export interface ApiCourseList {
  courses: ApiCourseListItem[]
  total: number
  page: number
  limit: number
}

export interface ApiCourseDetail {
  slug: string
  title: string
  excerpt: string | null
  content_html?: string
  subject: string | null
  topic: string | null
  published_at?: string | null
  teaser?: boolean
}

export interface ApiSubject {
  id: number
  name: string
  slug: string
  description: string | null
  cover_image: string | null
}

export interface CourseFilters {
  q?: string
  subject?: string
  page?: number
}

export function getCourses(filters: CourseFilters = {}): Promise<ApiCourseList> {
  const params = new URLSearchParams()
  if (filters.q?.trim()) {
    params.set('q', filters.q.trim())
  }
  if (filters.subject) {
    params.set('subject', filters.subject)
  }
  if (filters.page) {
    params.set('page', String(filters.page))
  }
  const query = params.toString()
  return api.get<ApiCourseList>(`/api/courses${query ? `?${query}` : ''}`)
}

export function getCourse(slug: string): Promise<{ course: ApiCourseDetail }> {
  return api.get<{ course: ApiCourseDetail }>(
    `/api/courses/${encodeURIComponent(slug)}`,
  )
}

export function getRelatedCourses(
  slug: string,
): Promise<{ courses: ApiCourseListItem[] }> {
  return api.get<{ courses: ApiCourseListItem[] }>(
    `/api/courses/${encodeURIComponent(slug)}/related`,
  )
}

export function getCourseNeighbors(slug: string): Promise<{
  prev: { slug: string; title: string } | null
  next: { slug: string; title: string } | null
}> {
  return api.get(`/api/courses/${encodeURIComponent(slug)}/neighbors`)
}

export function getSubjects(): Promise<{ subjects: ApiSubject[] }> {
  return api.get<{ subjects: ApiSubject[] }>('/api/subjects')
}
