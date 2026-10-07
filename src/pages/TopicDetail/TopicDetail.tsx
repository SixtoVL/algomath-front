import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import CourseBody from '@/components/CourseBody/CourseBody'
import PdfViewer from '@/components/PdfViewer/PdfViewer'
import PrevNext from '@/components/PrevNext/PrevNext'
import { ApiError } from '@/lib/api'
import { getTopic } from '@/lib/coursesApi'
import { stripDuplicateHeading } from '@/lib/stripDuplicateHeading'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './TopicDetail.module.css'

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
  const [tab, setTab] = useState<'html' | 'pdf'>('html')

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

          {topic.teaser || (!topic.content_html && !hasPdf) ? (
            <p className={styles.teaser}>
              Este tema requiere acceso. Contáctame para entrar.
            </p>
          ) : (
            <>
              {hasPdf ? (
                <div className={styles.tabs} role="tablist" aria-label="Formato del tema">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'html'}
                    className={`${styles.tab} ${tab === 'html' ? styles.tabOn : ''}`}
                    onClick={() => setTab('html')}
                  >
                    HTML
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === 'pdf'}
                    className={`${styles.tab} ${tab === 'pdf' ? styles.tabOn : ''}`}
                    onClick={() => setTab('pdf')}
                  >
                    PDF
                  </button>
                </div>
              ) : null}
              {tab === 'pdf' && hasPdf && topic.pdf_url ? (
                <div className={styles.pdfStudio}>
                  <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-left" />
                  <PdfViewer
                    key={topic.pdf_url}
                    url={topic.pdf_url}
                    title={topic.title}
                  />
                  <div className={styles.rail} aria-hidden="true" data-future="pdf-tools-right" />
                </div>
              ) : topic.content_html ? (
                <CourseBody html={stripDuplicateHeading(topic.content_html, topic.title)} />
              ) : null}
            </>
          )}

          <PrevNext prev={prev} next={next} basePath={`/cursos/${course.slug}`} />
        </div>
      </div>
    </div>
  )
}