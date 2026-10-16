import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import CourseBody from '@/components/CourseBody/CourseBody'
import PdfViewer from '@/components/PdfViewer/PdfViewer'
import PrevNext from '@/components/PrevNext/PrevNext'
import QuizPlayer from '@/components/QuizPlayer/QuizPlayer'
import type { QuizPlayerQuestion } from '@/components/QuizPlayer/QuizPlayer'
import { ApiError } from '@/lib/api'
import { getTopic } from '@/lib/coursesApi'
import type { ApiTopicSection } from '@/lib/coursesApi'
import { stripDuplicateHeading } from '@/lib/stripDuplicateHeading'
import { toYouTubeEmbed } from '@/lib/video'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './TopicDetail.module.css'

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

// Legacy sin secciones: vacío si no hay PDF y el HTML no tiene texto real
// (p. ej. el placeholder genera <h1></h1>). Sin píldoras HTML|PDF.
function isBlankLegacy(contentHtml: string | undefined, hasPdf: boolean): boolean {
  if (hasPdf) return false
  if (!contentHtml) return true
  const text = contentHtml
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim()
  return text === ''
}

// Una sección = un div en orden. Si hay secciones mandan sobre el
// contenido legacy; si no, se muestra el comportamiento anterior.
function TopicSection({ section }: { section: ApiTopicSection }) {
  const payload = section.payload as Record<string, unknown>

  if (section.kind === 'TEXT') {
    const html = asText(payload.html).trim()
    if (!html) return null
    return <CourseBody html={html} />
  }

  if (section.kind === 'IMAGE') {
    const url = asText(payload.url).trim()
    if (!url) return null
    const caption = asText(payload.caption).trim()
    return (
      <figure className={styles.figure}>
        <img className={styles.media} src={url} alt={caption || 'Imagen del tema'} />
        {caption ? <figcaption className={styles.figcaption}>{caption}</figcaption> : null}
      </figure>
    )
  }

  if (section.kind === 'VIDEO') {
    const url = asText(payload.url).trim()
    const embed = url ? toYouTubeEmbed(url) : null
    if (!embed) {
      return url ? (
        <p>
          <a href={url} target="_blank" rel="noreferrer">
            Ver video
          </a>
        </p>
      ) : null
    }
    return (
      <div className={styles.videoWrap}>
        <iframe
          src={embed}
          title="Video del tema"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      </div>
    )
  }

  if (section.kind === 'PDF') {
    const url = asText(payload.url).trim()
    if (!url) return null
    const title = asText(payload.title).trim()
    return (
      <div className={styles.pdfStudio}>
        <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-left" />
        <PdfViewer key={url} url={url} title={title || 'Documento del tema'} />
        <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-right" />
      </div>
    )
  }

  if (section.kind === 'QUIZ') {
    const raw = Array.isArray(payload.questions) ? payload.questions : []
    const questions = (raw as QuizPlayerQuestion[]).filter(
      (question) =>
        typeof question?.q === 'string' &&
        Array.isArray(question.options) &&
        question.options.length >= 2 &&
        typeof question.answer === 'number' &&
        question.answer >= 0 &&
        question.answer < question.options.length,
    )
    if (questions.length === 0) return null
    return <QuizPlayer key={section.id} questions={questions} />
  }

  return null
}

export default function TopicDetail() {
  const { slug = '', topicSlug = '' } = useParams()

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug, topicSlug])

  const topicQuery = useQuery({
    queryKey: ['topic', slug, topicSlug],
    queryFn: () => getTopic(slug, topicSlug),
    retry: false,
  })

  if (topicQuery.isPending) {
    return (
      <p className={styles.status} role="status">
        Cargando tema…
      </p>
    )
  }

  if (topicQuery.isError) {
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 404) {
      return <NotFound />
    }
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 401) {
      return (
        <div className={styles.error} role="alert">
          <p className={styles.errorTitle}>Inicia sesión para ver este tema</p>
          <p className={styles.lead}>
            Este contenido requiere una cuenta. Si ya tienes una, entra aquí.
          </p>
          <Link
            to="/login"
            state={{ from: `/cursos/${slug}/${topicSlug}` }}
            className={styles.retryButton}
          >
            Ir a login
          </Link>
        </div>
      )
    }
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 403) {
      return (
        <div className={styles.error} role="alert">
          <p className={styles.errorTitle}>Este tema requiere acceso</p>
          <p className={styles.lead}>Contáctame para entrar.</p>
        </div>
      )
    }
    return (
      <div className={styles.error} role="alert">
        <p className={styles.errorTitle}>No se pudo cargar el tema</p>
        <button
          type="button"
          className={styles.retryButton}
          onClick={() => topicQuery.refetch()}
        >
          Reintentar
        </button>
      </div>
    )
  }

  const { course, topic, prev, next } = topicQuery.data
  const hasPdf = Boolean(topic.pdf_url)
  const sections = topic.sections ?? []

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
        <Link to={`/cursos/${course.slug}`} className={styles.crumbLink}>
          {course.title}
        </Link>
        <span aria-hidden="true" className={styles.crumbSeparator}>
          /
        </span>
        <span aria-current="page" className={styles.crumbCurrent}>
          {topic.title}
        </span>
      </nav>

      <div className={styles.layout}>
        <div className={styles.main}>
          <header className={styles.header}>
            <h1 className={styles.title}>{topic.title}</h1>
          </header>

          {sections.length > 0 ? (
            <div className={styles.sections}>
              {sections.map((section) => (
                <TopicSection key={section.id} section={section} />
              ))}
            </div>
          ) : isBlankLegacy(topic.content_html, hasPdf) ? (
            <div className={styles.empty} role="status">
              <p className={styles.emptyTitle}>Sin contenido</p>
              <p className={styles.emptyText}>No hay contenido en este momento.</p>
            </div>
          ) : hasPdf && topic.pdf_url ? (
            <div className={styles.pdfStudio}>
              <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-left" />
              <PdfViewer
                key={topic.pdf_url}
                url={topic.pdf_url}
                title={topic.title}
              />
              <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-right" />
            </div>
          ) : (
            <CourseBody html={stripDuplicateHeading(topic.content_html ?? '', topic.title)} />
          )}

          <PrevNext prev={prev} next={next} basePath={`/cursos/${course.slug}`} />
        </div>
      </div>
    </div>
  )
}
