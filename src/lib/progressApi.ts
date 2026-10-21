import { api } from './api'

export interface ApiTopicProgress {
  topicId: number
  slug: string
  title: string
  totalSections: number
  completedSections: number
  completedSectionIds: number[]
  completed: boolean
  percent: number
}

export interface ApiCourseProgress {
  topics: ApiTopicProgress[]
  totalUnits: number
  completedUnits: number
  percent: number
}

export interface ApiProgressSummary {
  courses: { slug: string; percent: number }[]
}

export function getCourseProgress(slug: string): Promise<ApiCourseProgress> {
  return api.get<ApiCourseProgress>(
    `/api/progress/courses/${encodeURIComponent(slug)}`,
  )
}

export function getProgressSummary(): Promise<ApiProgressSummary> {
  return api.get<ApiProgressSummary>('/api/progress/summary')
}

export function setSectionCompleted(sectionId: number, completed: boolean): Promise<null> {
  return api.put<null>(`/api/progress/sections/${sectionId}`, { completed })
}

export function setTopicCompleted(topicId: number, completed: boolean): Promise<null> {
  return api.put<null>(`/api/progress/topics/${topicId}`, { completed })
}
