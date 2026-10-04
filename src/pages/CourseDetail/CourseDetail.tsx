import { useQuery } from '@tanstack/react-query'
import DOMPurify from 'dompurify'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import CourseCard from '@/components/CourseCard/CourseCard'
import Section from '@/components/Section/Section'
import { ApiError } from '@/lib/api'
import { getCourse, getCourseNeighbors, getRelatedCourses } from '@/lib/coursesApi'
import { portfolio } from '@/content/portfolio'
import NotFound from '@/pages/NotFound/NotFound'
import PrevNext from './components/PrevNext/PrevNext'
import styles from './CourseDetail.module.css'

export default function CourseDetail() {
  const { slug = '' } = useParams()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug])

  const detailQuery = useQuery({
    queryKey: ['course', slug],
    queryFn: () => getCourse(slug),
    retry: false,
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
            <p className={styles.badges}>
              {course.subject ? (
                <span className={styles.badge}>{course.subject}</span>
              ) : null}
              {course.topic ? (
                <span className={styles.badgeMuted}>{course.topic}</span>
              ) : null}
            </p>
            <h1 className={styles.title}>{course.title}</h1>
            {course.excerpt ? (
              <p className={styles.lead}>{course.excerpt}</p>
            ) : null}
          </header>

          {course.teaser || !course.content_html ? (
            <p className={styles.teaser}>
              Este curso requiere acceso. Contáctame para entrar.
            </p>
          ) : (
            <div
              className={styles.body}
              dangerouslySetInnerHTML={{
                __html: DOMPurify.sanitize(course.content_html),
              }}
            />
          )}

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
          <div className={styles.card}>
            <h2 className={styles.cardTitle}>El curso incluye</h2>
            <dl className={styles.facts}>
              {course.subject ? (
                <div className={styles.fact}>
                  <dt>Materia</dt>
                  <dd>{course.subject}</dd>
                </div>
              ) : null}
              {course.topic ? (
                <div className={styles.fact}>
                  <dt>Tema</dt>
                  <dd>{course.topic}</dd>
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
        </aside>
      </div>
    </div>
  )
}