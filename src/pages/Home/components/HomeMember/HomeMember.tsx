import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useQuery } from '@tanstack/react-query'
import CourseCard from '@/components/CourseCard/CourseCard'
import Section from '@/components/Section/Section'
import { PLAN_LABELS } from '@/lib/adminApi'
import type { SessionUser } from '@/lib/auth'
import { getCourses } from '@/lib/coursesApi'
import type { ApiCourseListItem } from '@/lib/coursesApi'
import { listNotebooks, subscribe } from '@/lib/notebooks'
import type { Notebook } from '@/lib/notebooks'
import { getProgressSummary } from '@/lib/progressApi'
import styles from './HomeMember.module.css'

interface HomeMemberProps {
  user: SessionUser
}

function formatShortDate(value: string): string {
  return new Date(value).toLocaleDateString('es-MX', {
    day: 'numeric',
    month: 'short',
  })
}

export default function HomeMember({ user }: HomeMemberProps) {
  const [notebooks, setNotebooks] = useState<Notebook[] | null>(null)

  const progressQuery = useQuery({
    queryKey: ['progress-summary'],
    queryFn: getProgressSummary,
  })
  const coursesQuery = useQuery({
    queryKey: ['courses', 'home-progress'],
    queryFn: () => getCourses({ limit: 50 }),
  })

  useEffect(() => {
    if (!user.notebooks_enabled) return
    let cancelled = false
    void listNotebooks('recent').then((next) => {
      if (!cancelled) setNotebooks(next)
    })
    const unsubscribe = subscribe(() => {
      void listNotebooks('recent').then((next) => {
        if (!cancelled) setNotebooks(next)
      })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [user.notebooks_enabled])

  const progress = useMemo(
    () => progressQuery.data?.courses ?? [],
    [progressQuery.data],
  )

  const inProgress = useMemo(
    () => progress.filter((entry) => entry.percent > 0 && entry.percent < 100),
    [progress],
  )

  const averagePercent = useMemo(() => {
    if (progress.length === 0) return 0
    const total = progress.reduce((sum, entry) => sum + entry.percent, 0)
    return Math.round(total / progress.length)
  }, [progress])

  const coursesBySlug = useMemo(() => {
    const map = new Map<string, ApiCourseListItem>()
    for (const course of coursesQuery.data?.courses ?? []) {
      map.set(course.slug, course)
    }
    return map
  }, [coursesQuery.data])

  const continueCourses = useMemo(
    () =>
      inProgress
        .flatMap((entry) => {
          const course = coursesBySlug.get(entry.slug)
          return course ? [{ course, percent: entry.percent }] : []
        })
        .sort((a, b) => b.percent - a.percent)
        .slice(0, 3),
    [inProgress, coursesBySlug],
  )

  const planLabel = user.plan ? (PLAN_LABELS[user.plan] ?? user.plan) : 'Sin plan'

  const stats: { value: string; label: string }[] = [
    {
      value: progressQuery.isPending ? '—' : String(inProgress.length),
      label: 'En progreso',
    },
    {
      value: progressQuery.isPending ? '—' : `${averagePercent}%`,
      label: 'Progreso medio',
    },
    ...(user.notebooks_enabled
      ? [
          {
            value: notebooks === null ? '—' : String(notebooks.length),
            label: 'Cuadernos',
          },
        ]
      : []),
    { value: planLabel, label: 'Plan' },
  ]

  return (
    <div className={styles.member}>
      <p className={styles.eyebrow}>De vuelta por aquí</p>
      <h1 className={styles.title}>Hola, {user.name}</h1>
      <p className={styles.lead}>¿Seguimos donde lo dejaste?</p>

      <ul className={styles.stats}>
        {stats.map((stat) => (
          <li key={stat.label} className={styles.stat}>
            <span className={styles.statValue}>{stat.value}</span>
            <span className={styles.statLabel}>{stat.label}</span>
          </li>
        ))}
      </ul>

      <div className={styles.sections}>
        <Section id="continuar" eyebrow="Progreso" title="Continuar aprendiendo">
          {progressQuery.isPending || coursesQuery.isPending ? (
            <p className={styles.status} role="status">
              Cargando tu progreso…
            </p>
          ) : progressQuery.isError || coursesQuery.isError ? (
            <p className={styles.status} role="alert">
              No se pudo cargar tu progreso por ahora.
            </p>
          ) : continueCourses.length === 0 ? (
            <p className={styles.status}>
              Aún no has empezado ningún curso.{' '}
              <Link to="/cursos" className={styles.inlineLink}>
                Explora el catálogo →
              </Link>
            </p>
          ) : (
            <ul className={styles.grid}>
              {continueCourses.map(({ course, percent }) => (
                <CourseCard
                  key={course.slug}
                  course={course}
                  progressPercent={percent}
                />
              ))}
            </ul>
          )}
        </Section>

        {user.notebooks_enabled ? (
          <Section
            id="cuadernos"
            eyebrow="Cuadernos"
            title="Mis cuadernos recientes"
          >
            {notebooks === null ? (
              <p className={styles.status} role="status">
                Cargando cuadernos…
              </p>
            ) : notebooks.length === 0 ? (
              <p className={styles.status}>
                Aún no tienes cuadernos.{' '}
                <Link to="/cuadernos" className={styles.inlineLink}>
                  Crear uno →
                </Link>
              </p>
            ) : (
              <ul className={styles.notebookList}>
                {notebooks.slice(0, 3).map((notebook) => (
                  <li key={notebook.id}>
                    <Link
                      to={`/cuadernos/${notebook.id}`}
                      className={styles.notebookItem}
                    >
                      <span className={styles.notebookTitle}>
                        {notebook.title}
                      </span>
                      <span className={styles.notebookMeta}>
                        {notebook.courseTitle
                          ? `${notebook.courseTitle} · `
                          : ''}
                        {formatShortDate(notebook.updatedAt)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        ) : null}
      </div>
    </div>
  )
}
