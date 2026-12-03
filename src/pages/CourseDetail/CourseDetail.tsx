import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import CourseBody from '@/components/CourseBody/CourseBody'
import CourseCard from '@/components/CourseCard/CourseCard'
import PrevNext from '@/components/PrevNext/PrevNext'
import Section from '@/components/Section/Section'
import { ApiError } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { getCourse, getCourseNeighbors, getRelatedCourses } from '@/lib/coursesApi'
import { ensureCourseNotebook, getCourseNotebook, subscribe } from '@/lib/notebooks'
import type { Notebook } from '@/lib/notebooks'
import { getCourseProgress } from '@/lib/progressApi'
import { portfolio } from '@/content/portfolio'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './CourseDetail.module.css'

export default function CourseDetail() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const [courseNotebook, setCourseNotebook] = useState<Notebook | null>(null)
  const session = useSession()
  const loggedIn = Boolean(session.data?.user)
  const notebooksOn = !session.data || session.data.user.notebooks_enabled
  const [progressOpen, setProgressOpen] = useState(false)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug])

  useEffect(() => {
    let cancelled = false
    void getCourseNotebook(slug).then((next) => {
      if (!cancelled) setCourseNotebook(next)
    })
    const unsubscribe = subscribe(() => {
      void getCourseNotebook(slug).then((next) => {
        if (!cancelled) setCourseNotebook(next)
      })
    })
    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [slug])

  const detailQuery = useQuery({
    queryKey: ['course', slug],
    queryFn: () => getCourse(slug),
    retry: false,
  })

  const progressQuery = useQuery({
    queryKey: ['course-progress', slug],
    queryFn: () => getCourseProgress(slug),
    enabled: loggedIn && slug !== '',
  })

  const neighborsQuery = useQuery({
    queryKey: ['course-neighbors', slug],
    queryFn: () => getCourseNeighbors(slug),
    enabled: detailQuery.isSuccess,
    retry: false,
  })

  const relatedQuery = useQuery({
    queryKey: ['course-related', slug],
    queryFn: () => getRelatedCourses(slug),
    enabled: detailQuery.isSuccess,
    retry: false,
  })

  if (detailQuery.isPending) {
    return (
      <p className={styles.status} role="status">
        Cargando curso…
      </p>
    )
  }

  if (detailQuery.isError) {
    if (detailQuery.error instanceof ApiError && detailQuery.error.status === 404) {
      return <NotFound />
    }
    return (
      <div className={styles.error} role="alert">
        <p className={styles.errorTitle}>No se pudo cargar el curso</p>
        <button
          type="button"
          className={styles.retryButton}
          onClick={() => detailQuery.refetch()}
        >
          Reintentar
        </button>
      </div>
    )
  }

  const course = detailQuery.data.course

  async function handleNotebook() {
    const notebook = await ensureCourseNotebook(course.slug, course.title)
    navigate(`/cuadernos/${notebook.id}`)
  }

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
        <Link to="/" className={styles.crumbLink}>
          Inicio
        </Link>
        <span aria-hidden="true" className={styles.crumbSeparator}>
          /
        </span>
        <Link to="/cursos" className={styles.crumbLink}>
          Cursos
        </Link>
        <span aria-hidden="true" className={styles.crumbSeparator}>
          /
        </span>
        <span aria-current="page" className={styles.crumbCurrent}>
          {course.title}
        </span>
      </nav>

      <div className={styles.layout}>
        <div className={styles.main}>
          <header className={styles.header}>
            {course.cover_image ? (
              <img
                className={styles.cover}
                src={course.cover_image}
                alt={`Portada de ${course.title}`}
              />
            ) : null}
            <h1 className={styles.title}>{course.title}</h1>
            {course.tags && course.tags.length > 0 ? (
              <ul className={styles.tags} aria-label="Tags del curso">
                {course.tags.map((tag) => (
                  <li key={tag.slug}>
                    <Link
                      to={`/cursos?tag=${encodeURIComponent(tag.slug)}`}
                      className={styles.tag}
                    >
                      {tag.name}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            {course.excerpt ? (
              <p className={styles.lead}>{course.excerpt}</p>
            ) : null}
          </header>

          {course.requiresAccess && !course.access ? (
            <p className={styles.notice}>
              Este curso requiere acceso. Contáctame para entrar.
            </p>
          ) : null}

          {course.content_html ? (
            <CourseBody html={course.content_html} />
          ) : null}

          {course.topics && course.topics.length > 0 ? (
            <Section eyebrow="Temario" title={`Contenido · ${course.topics.length} temas`}>
              <ol className={styles.syllabus}>
                {course.topics.map((topic, index) => (
                  <li key={topic.slug} className={styles.syllabusItem}>
                    <Link
                      to={`/cursos/${course.slug}/${topic.slug}`}
                      className={styles.syllabusLink}
                    >
                      <span className={styles.syllabusNumber}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span>
                        <span className={styles.syllabusTitle}>{topic.title}</span>
                        {topic.excerpt ? (
                          <span className={styles.syllabusExcerpt}>{topic.excerpt}</span>
                        ) : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ol>
            </Section>
          ) : null}

          {relatedQuery.data && relatedQuery.data.courses.length > 0 ? (
            <Section eyebrow="Seguir leyendo" title="Cursos relacionados">
              <ul className={styles.related}>
                {relatedQuery.data.courses.map((related) => (
                  <CourseCard key={related.slug} course={related} />
                ))}
              </ul>
            </Section>
          ) : null}

          {neighborsQuery.data ? (
            <PrevNext
              prev={neighborsQuery.data.prev}
              next={neighborsQuery.data.next}
            />
          ) : null}
        </div>

        <aside className={styles.aside} aria-label="Información del curso">
          {loggedIn ? (
            progressQuery.data ? (
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Tu progreso</h2>
                <div className={styles.ringWrap}>
                  <svg className={styles.ring} viewBox="0 0 36 36" aria-hidden="true">
                    <circle
                      className={styles.ringTrack}
                      cx="18"
                      cy="18"
                      r="15.9155"
                      fill="none"
                      strokeWidth="3"
                    />
                    <circle
                      className={styles.ringFill}
                      cx="18"
                      cy="18"
                      r="15.9155"
                      fill="none"
                      strokeWidth="3"
                      strokeDasharray={`${progressQuery.data.percent} ${
                        100 - progressQuery.data.percent
                      }`}
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className={styles.ringLabel}>{progressQuery.data.percent}%</span>
                </div>
                <button
                  type="button"
                  className={styles.progressToggle}
                  aria-expanded={progressOpen}
                  aria-controls="course-progress-topics"
                  onClick={() => setProgressOpen((open) => !open)}
                >
                  <span className={styles.progressCaption}>
                    {progressQuery.data.completedUnits} de{' '}
                    {progressQuery.data.totalUnits} elementos
                  </span>
                  <span
                    className={`${styles.progressChevron} ${
                      progressOpen ? styles.progressChevronOn : ''
                    }`}
                    aria-hidden="true"
                  >
                    ⌄
                  </span>
                </button>
                {progressOpen ? (
                  <ul id="course-progress-topics" className={styles.topicProgressList}>
                    {progressQuery.data.topics.map((topic) => (
                      <li key={topic.topicId} className={styles.topicProgressItem}>
                        <Link
                          to={`/cursos/${slug}/${topic.slug}`}
                          className={styles.topicProgressLink}
                        >
                          <span className={styles.topicProgressName}>{topic.title}</span>
                          {topic.completed ? (
                            <span className={styles.topicProgressBadge}>100%</span>
                          ) : (
                            <span className={styles.topicProgressPct}>{topic.percent}%</span>
                          )}
                        </Link>
                        <div className={styles.barTrack}>
                          <div
                            className={styles.barFill}
                            style={{ width: `${topic.percent}%` }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : (
              <div className={styles.card}>
                <h2 className={styles.cardTitle}>Tu progreso</h2>
                <p className={styles.role}>
                  Inicia sesión para guardar tu avance en este curso.
                </p>
                <div className={styles.actions}>
                  <Button to="/login" variant="secondary" size="sm">
                    Iniciar sesión
                  </Button>
                </div>
              </div>
            )
          ) : null}

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>El curso incluye</h2>
            <dl className={styles.facts}>
              {course.level ? (
                <div className={styles.fact}>
                  <dt>Nivel</dt>
                  <dd>{course.level}</dd>
                </div>
              ) : null}
              {course.duration ? (
                <div className={styles.fact}>
                  <dt>Duración</dt>
                  <dd>{course.duration}</dd>
                </div>
              ) : null}
              {course.published_at ? (
                <div className={styles.fact}>
                  <dt>Actualizado</dt>
                  <dd>{course.published_at.slice(0, 10)}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          <div className={styles.card}>
            <h2 className={styles.cardTitle}>Autor</h2>
            <p className={styles.author}>{portfolio.profile.name}</p>
            <p className={styles.role}>{portfolio.profile.role}</p>
            <div className={styles.actions}>
              <Button href="/about#contacto" variant="secondary" size="sm">
                Hablemos
              </Button>
            </div>
          </div>

          {notebooksOn ? (
            <div className={styles.card}>
              <h2 className={styles.cardTitle}>Mi cuaderno</h2>
              {courseNotebook ? (
                <p className={styles.role}>{courseNotebook.pages.length} páginas en este curso</p>
              ) : (
                <p className={styles.role}>Apunta mientras lees cada tema.</p>
              )}
              <div className={styles.actions}>
                <Button onClick={handleNotebook} variant="secondary" size="sm">
                  {courseNotebook ? 'Abrir mi cuaderno' : 'Crear cuaderno para este curso'}
                </Button>
              </div>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  )
}