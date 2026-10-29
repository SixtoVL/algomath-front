import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useParams, useSearchParams } from 'react-router'
import Button from '@/components/Button/Button'
import PdfViewer from '@/components/PdfViewer/PdfViewer'
import { ApiError } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { getTopic } from '@/lib/coursesApi'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './TopicPdf.module.css'

export default function TopicPdf() {
  const { slug = '', topicSlug = '' } = useParams()
  const [searchParams] = useSearchParams()
  const doc = searchParams.get('doc') ?? ''
  const session = useSession()
  const loggedIn = Boolean(session.data?.user)

  const topicQuery = useQuery({
    queryKey: ['topic', slug, topicSlug],
    queryFn: () => getTopic(slug, topicSlug),
    retry: false,
  })

  const title = topicQuery.data?.topic.title ?? ''

  useEffect(() => {
    if (!title) return
    const previous = document.title
    document.title = `${title} · PDF`
    return () => {
      document.title = previous
    }
  }, [title])

  if (topicQuery.isPending) {
    return (
      <div className={styles.state}>
        <p className={styles.status} role="status">
          Cargando documento…
        </p>
      </div>
    )
  }

  if (topicQuery.isError) {
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 404) {
      return <NotFound />
    }
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 401) {
      return (
        <div className={styles.state} role="alert">
          <p className={styles.status}>Inicia sesión para ver este documento</p>
          <p className={styles.lead}>Este contenido requiere una cuenta. Si ya tienes una, entra aquí.</p>
          <Button to="/login">Ir a login</Button>
        </div>
      )
    }
    if (topicQuery.error instanceof ApiError && topicQuery.error.status === 403) {
      return (
        <div className={styles.state} role="alert">
          <p className={styles.status}>Este tema requiere acceso</p>
          <p className={styles.lead}>Contáctame para entrar.</p>
        </div>
      )
    }
    return (
      <div className={styles.state} role="alert">
        <p className={styles.status}>No se pudo cargar el documento</p>
        <Button variant="secondary" onClick={() => topicQuery.refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }

  if (!doc) {
    return (
      <div className={styles.state} role="alert">
        <p className={styles.status}>Documento no encontrado.</p>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <PdfViewer
        url={doc}
        title={topicQuery.data.topic.title}
        variant="modal"
        annot={{ courseSlug: slug, topicSlug }}
        loggedIn={loggedIn}
      />
    </div>
  )
}
