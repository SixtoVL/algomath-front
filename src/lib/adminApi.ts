export type AdminCourseStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'

export interface AdminCourse {
  id: number
  title: string
  slug: string
  excerpt: string | null
  status: AdminCourseStatus
  visibility: 'PUBLIC' | 'PRIVATE' | 'PROTECTED'
  subject: string | null
  topic: string | null
  updatedAt: string
}

export interface AdminSubject {
  id: number
  name: string
  slug: string
  topics: { id: number; name: string; slug: string }[]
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

const MOCK_COURSES: AdminCourse[] = [
  {
    id: 1,
    title: 'Cálculo diferencial e integral',
    slug: 'calculo-diferencial-integral',
    excerpt: 'Límites, derivadas e integrales.',
    status: 'PUBLISHED',
    visibility: 'PUBLIC',
    subject: 'calculo',
    topic: null,
    updatedAt: '2026-09-28',
  },
  {
    id: 2,
    title: 'Álgebra lineal',
    slug: 'algebra-lineal',
    excerpt: 'Vectores, matrices y espacios vectoriales.',
    status: 'PUBLISHED',
    visibility: 'PUBLIC',
    subject: 'algebra',
    topic: null,
    updatedAt: '2026-08-30',
  },
  {
    id: 3,
    title: 'Estadística (borrador)',
    slug: 'estadistica',
    excerpt: 'Descriptiva y probabilidad.',
    status: 'DRAFT',
    visibility: 'PRIVATE',
    subject: null,
    topic: null,
    updatedAt: '2026-08-09',
  },
]

const MOCK_SUBJECTS: AdminSubject[] = [
  {
    id: 1,
    name: 'Cálculo',
    slug: 'calculo',
    topics: [{ id: 1, name: 'Límites', slug: 'limites' }],
  },
  { id: 2, name: 'Álgebra lineal', slug: 'algebra', topics: [] },
]

const MOCK_USERS: AdminUser[] = [
  { id: 1, email: 'angel.sixtovl@gmail.com', name: 'Angel Sixto', role: 'ADMIN', status: 'ACTIVE' },
]

const MOCK_TAGS = ['límites', 'derivadas', 'integrales', 'vectores', 'matrices']

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(value), 150))
}

export function getAdminCounts(): Promise<AdminCounts> {
  return delay({
    draft: MOCK_COURSES.filter((course) => course.status === 'DRAFT').length,
    published: MOCK_COURSES.filter((course) => course.status === 'PUBLISHED').length,
    archived: MOCK_COURSES.filter((course) => course.status === 'ARCHIVED').length,
    users: MOCK_USERS.length,
  })
}

export function getAdminCourses(status?: AdminCourseStatus): Promise<AdminCourse[]> {
  return delay(
    status ? MOCK_COURSES.filter((course) => course.status === status) : MOCK_COURSES,
  )
}

export function getAdminSubjects(): Promise<AdminSubject[]> {
  return delay(MOCK_SUBJECTS)
}

export function getAdminUsers(): Promise<AdminUser[]> {
  return delay(MOCK_USERS)
}

export function getAdminInvitations(): Promise<AdminInvitation[]> {
  return delay([])
}

export function getAdminTags(): Promise<string[]> {
  return delay(MOCK_TAGS)
}

export const BACKEND_PENDING = 'Disponible cuando exista el backend.'
