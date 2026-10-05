import { api } from './api'

export interface ApiCourseListItem {
  slug: string
  title: string
  excerpt: string | null
  level: string | null
  duration: string | null
  cover_image: string | null
  topics_count: number
  published_at: string | null
}

export interface ApiCourseList {
  courses: ApiCourseListItem[]
  total: number
  page: number
  limit: number
}

export interface ApiCourseTopic {
  id: number
  title: string
  slug: string
  excerpt: string | null
  sort_order: number
}

export interface ApiCourseDetail {
  slug: string
  title: string
  excerpt: string | null
  content_html?: string
  level?: string | null
  duration?: string | null
  cover_image?: string | null
  published_at?: string | null
  topics?: ApiCourseTopic[]
  teaser?: boolean
}

export interface CourseFilters {
  q?: string
  tag?: string
  page?: number
}

export function getCourses(filters: CourseFilters = {}): Promise<ApiCourseList> {
  const params = new URLSearchParams()
  if (filters.q?.trim()) {
    params.set('q', filters.q.trim())
  }
  if (filters.tag) {
    params.set('tag', filters.tag)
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

export interface ApiTopicDetail {
  slug: string
  title: string
  excerpt: string | null
  content_html?: string
  pdf_url?: string | null
  teaser?: boolean
}

export interface ApiTopicNeighbor {
  slug: string
  title: string
}

export function getCourseTopics(
  slug: string,
): Promise<{ topics: ApiCourseTopic[] }> {
  return api.get<{ topics: ApiCourseTopic[] }>(
    `/api/courses/${encodeURIComponent(slug)}/topics`,
  )
}

export function getCourseNeighbors(slug: string): Promise<{
  prev: { slug: string; title: string } | null
  next: { slug: string; title: string } | null
}> {
  return api.get(`/api/courses/${encodeURIComponent(slug)}/neighbors`)
}

export function getTopic(
  slug: string,
  topicSlug: string,
): Promise<{
  course: { slug: string; title: string }
  topic: ApiTopicDetail
  prev: ApiTopicNeighbor | null
  next: ApiTopicNeighbor | null
}> {
  return api.get(
    `/api/courses/${encodeURIComponent(slug)}/${encodeURIComponent(topicSlug)}`,
  )
}
