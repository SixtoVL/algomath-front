import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import CourseBody from '@/components/CourseBody/CourseBody'
import CourseCard from '@/components/CourseCard/CourseCard'
import PrevNext from '@/components/PrevNext/PrevNext'
import Section from '@/components/Section/Section'
import { ApiError } from '@/lib/api'
import { getCourse, getCourseNeighbors, getRelatedCourses } from '@/lib/coursesApi'
import { ensureCourseNotebook, getCourseNotebook } from '@/lib/notebooks'
import { portfolio } from '@/content/portfolio'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './CourseDetail.module.css'

export default function CourseDetail() {
  const { slug = '' } = useParams()
  const navigate = useNavigate()
  const [notebookVersion, setNotebookVersion] = useState(0)

  void notebookVersion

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
  const courseNotebook = getCourseNotebook(course.slug)

  function handleNotebook() {
    const notebook = ensureCourseNotebook(course.slug, course.title)
    setNotebookVersion((v) => v + 1)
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
            <p className={styles.teaser}>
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
        </aside>
      </div>
    </div>
  )
}