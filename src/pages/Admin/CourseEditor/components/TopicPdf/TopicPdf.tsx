import { useRef, useState } from 'react'
import { ApiError } from '@/lib/api'
import {
  regenerateTopicPdf,
  setTopicPdf,
  uploadPdfFile,
  type TopicPdfSource,
} from '@/lib/adminApi'
import styles from './TopicPdf.module.css'

interface TopicPdfProps {
  courseSlug: string
  topicSlug: string
  topicTitle: string
  pdfUrl: string | null
  pdfSource: TopicPdfSource
  onSourceChange: (source: TopicPdfSource) => void
  onPdfUrl: (url: string | null) => void
}

function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 404) {
      return 'El tema aún no existe en el servidor. Guárdalo primero.'
    }
    return error.message
  }
  return 'Algo falló. Inténtalo de nuevo.'
}

export default function TopicPdf({
  courseSlug,
  topicSlug,
  topicTitle,
  pdfUrl,
  pdfSource,
  onSourceChange,
  onPdfUrl,
}: TopicPdfProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSource(source: TopicPdfSource) {
    onSourceChange(source)
    if (source !== 'manual') return
  }

  async function handleFile(file: File | undefined) {
    if (!file) return
    setBusy(true)
    setError(null)
    try {
      const uploaded = await uploadPdfFile(file)
      await setTopicPdf(courseSlug, topicSlug, {
        pdf_url: uploaded.url,
        pdf_source: 'manual',
      })
      onPdfUrl(uploaded.url)
      onSourceChange('manual')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function handleRegenerate() {
    setBusy(true)
    setError(null)
    try {
      const result = await regenerateTopicPdf(courseSlug, topicSlug)
      onPdfUrl(result.pdf_url)
      onSourceChange('auto')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleBackToAuto() {
    setBusy(true)
    setError(null)
    try {
      await setTopicPdf(courseSlug, topicSlug, { pdf_source: 'auto' })
      onSourceChange('auto')
    } catch (err) {
      setError(friendlyError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={styles.box}>
      <div className={styles.row}>
        <span className={styles.label} id="pdf-source-label">
          Fuente del PDF
        </span>
        <div
          className={styles.segmented}
          role="group"
          aria-labelledby="pdf-source-label"
        >
          <button
            type="button"
            className={`${styles.option} ${pdfSource === 'auto' ? styles.optionOn : ''}`}
            aria-pressed={pdfSource === 'auto'}
            onClick={() => handleSource('auto')}
          >
            Automático
          </button>
          <button
            type="button"
            className={`${styles.option} ${pdfSource === 'manual' ? styles.optionOn : ''}`}
            aria-pressed={pdfSource === 'manual'}
            onClick={() => handleSource('manual')}
          >
            Manual
          </button>
        </div>
      </div>

      {pdfSource === 'auto' ? (
        <p className={styles.hint}>
          Se genera solo al publicar o guardar el tema.
          {pdfUrl ? (
            <>
              {' '}
              <a
                className={styles.link}
                href={pdfUrl}
                target="_blank"
                rel="noreferrer"
              >
                Ver PDF actual
              </a>
            </>
          ) : null}
        </p>
      ) : (
        <p className={styles.hint}>
          Adjunta tu PDF: congela el automático y republicar no lo pisa.
        </p>
      )}

      <div className={styles.row}>
        <input
          ref={fileRef}
          type="file"
          accept="application/pdf"
          className={styles.file}
          aria-label={`Subir PDF manual para ${topicTitle}`}
          disabled={busy}
          onChange={(event) => handleFile(event.target.files?.[0])}
        />
        <button
          type="button"
          className={styles.secondary}
          disabled={busy}
          onClick={handleRegenerate}
        >
          {busy ? 'Generando…' : 'Regenerar automático'}
        </button>
        {pdfSource === 'manual' ? (
          <button
            type="button"
            className={styles.secondary}
            disabled={busy}
            onClick={handleBackToAuto}
          >
            Volver a automático
          </button>
        ) : null}
      </div>

      {error ? (
        <p className={styles.error} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
