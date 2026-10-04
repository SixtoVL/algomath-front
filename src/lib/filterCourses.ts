import type { Course, CourseLevel } from '@/content/courses'

export type LevelFilter = CourseLevel | 'all'

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function matchesQuery(course: Course, query: string): boolean {
  const haystack = normalize(
    [
      course.title,
      course.excerpt,
      course.level,
      ...course.topics.map((topic) => topic.title),
      ...course.objectives,
    ].join(' '),
  )
  return query
    .split(/\s+/)
    .filter(Boolean)
    .every((word) => haystack.includes(word))
}

export function filterCourses(
  courses: Course[],
  query: string,
  level: LevelFilter,
): Course[] {
  const words = normalize(query.trim())
  return courses.filter((course) => {
    if (level !== 'all' && course.level !== level) {
      return false
    }
    return words === '' || matchesQuery(course, words)
  })
}
