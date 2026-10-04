import { Suspense, lazy, useState } from 'react'
import { useParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING } from '@/lib/adminApi'
import styles from './CourseEditor.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

const SAMPLE = `## Ejemplo

La integral de $x^2$ en $[0,1]$:

$$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$$

\`\`\`ts
const total = [1, 2, 3].reduce((acc, n) => acc + n, 0)
\`\`\`
`

export default function CourseEditor() {
  const { slug } = useParams()
  const [title, setTitle] = useState(slug ?? 'Nuevo curso')
  const [content, setContent] = useState(SAMPLE)

  return (
    <div>
      <AdminPageHeader title="Editar curso" />

      <div className={styles.field}>
        <label className={styles.label} htmlFor="editor-title">
          Título
        </label>
        <input
          id="editor-title"
          className={styles.input}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>

      <div className={styles.split}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-content">
            Markdown
          </label>
          <textarea
            id="editor-content"
            className={styles.textarea}
            value={content}
            onChange={(event) => setContent(event.target.value)}
            spellCheck={false}
          />
        </div>

        <div className={styles.field}>
          <p className={styles.label} aria-hidden="true">
            Vista previa
          </p>
          <div className={styles.previewBox}>
            <Suspense fallback={<p className={styles.status}>Cargando vista previa…</p>}>
              <MarkdownPreview content={content} />
            </Suspense>
          </div>
        </div>
      </div>

      <div className={styles.actions}>
        <Button variant="secondary" disabled title={BACKEND_PENDING}>
          Guardar borrador
        </Button>
        <Button variant="primary" disabled title={BACKEND_PENDING}>
          Publicar
        </Button>
        <Button variant="secondary" disabled title={BACKEND_PENDING}>
          Archivar
        </Button>
      </div>
    </div>
  )
}