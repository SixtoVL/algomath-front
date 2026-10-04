import { useQuery } from '@tanstack/react-query'
import { Suspense, lazy, useRef, useState } from 'react'
import { useParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING, getAdminSubjects, getAdminTags } from '@/lib/adminApi'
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

const VISIBILITY_OPTIONS = [
  { value: 'PRIVATE', label: 'Privado' },
  { value: 'PUBLIC', label: 'Público' },
  { value: 'PROTECTED', label: 'Protegido' },
]

export default function CourseEditor() {
  const { slug } = useParams()
  const isNew = !slug || slug === 'nuevo'
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [title, setTitle] = useState(isNew ? '' : (slug ?? ''))
  const [slugValue, setSlugValue] = useState(isNew ? '' : (slug ?? ''))
  const [excerpt, setExcerpt] = useState('')
  const [subject, setSubject] = useState('')
  const [topic, setTopic] = useState('')
  const [visibility, setVisibility] = useState('PRIVATE')
  const [tags, setTags] = useState<string[]>([])
  const [content, setContent] = useState(isNew ? '' : SAMPLE)

  const subjectsQuery = useQuery({
    queryKey: ['admin-subjects'],
    queryFn: getAdminSubjects,
  })
  const tagsQuery = useQuery({
    queryKey: ['admin-tags'],
    queryFn: getAdminTags,
  })

  const topics =
    subjectsQuery.data?.find((subjectItem) => subjectItem.slug === subject)
      ?.topics ?? []

  const wordCount = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length

  function insertSnippet(before: string, after = '') {
    const textarea = textareaRef.current
    if (!textarea) {
      setContent((current) => current + before + after)
      return
    }
    const { selectionStart, selectionEnd, value } = textarea
    const selected = value.slice(selectionStart, selectionEnd)
    const next =
      value.slice(0, selectionStart) + before + selected + after + value.slice(selectionEnd)
    setContent(next)
    requestAnimationFrame(() => {
      textarea.focus()
      const cursor = selectionStart + before.length + selected.length + after.length
      textarea.setSelectionRange(cursor, cursor)
    })
  }

  function toggleTag(tag: string) {
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    )
  }

  return (
    <div>
      <AdminPageHeader title={isNew ? 'Nuevo curso' : 'Editar curso'} />

      <div className={styles.grid}>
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

        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-slug">
            Slug
          </label>
          <input
            id="editor-slug"
            className={styles.input}
            value={slugValue}
            onChange={(event) => setSlugValue(event.target.value)}
          />
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="editor-excerpt">
          Extracto
        </label>
        <textarea
          id="editor-excerpt"
          className={styles.excerpt}
          value={excerpt}
          onChange={(event) => setExcerpt(event.target.value)}
          rows={2}
        />
      </div>

      <div className={styles.grid}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-subject">
            Materia
          </label>
          <select
            id="editor-subject"
            className={styles.input}
            value={subject}
            onChange={(event) => {
              setSubject(event.target.value)
              setTopic('')
            }}
          >
            <option value="">Sin materia</option>
            {subjectsQuery.data?.map((subjectItem) => (
              <option key={subjectItem.id} value={subjectItem.slug}>
                {subjectItem.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-topic">
            Tema
          </label>
          <select
            id="editor-topic"
            className={styles.input}
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
            disabled={topics.length === 0}
          >
            <option value="">Sin tema</option>
            {topics.map((topicItem) => (
              <option key={topicItem.id} value={topicItem.slug}>
                {topicItem.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-visibility">
            Visibilidad
          </label>
          <select
            id="editor-visibility"
            className={styles.input}
            value={visibility}
            onChange={(event) => setVisibility(event.target.value)}
          >
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>Tags</legend>
        {tagsQuery.isPending ? (
          <p className={styles.status}>Cargando tags…</p>
        ) : (
          <div className={styles.tags}>
            {tagsQuery.data?.map((tag) => (
              <label
                key={tag}
                className={`${styles.tag} ${tags.includes(tag) ? styles.tagOn : ''}`}
              >
                <input
                  type="checkbox"
                  className={styles.checkbox}
                  checked={tags.includes(tag)}
                  onChange={() => toggleTag(tag)}
                />
                {tag}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <div className={styles.split}>
        <div className={styles.field}>
          <div className={styles.editorHead}>
            <label className={styles.label} htmlFor="editor-content">
              Markdown
            </label>
            <span className={styles.count}>{wordCount} palabras</span>
          </div>
          <div className={styles.toolbar} role="toolbar" aria-label="Insertar Markdown">
            <button type="button" className={styles.tool} onClick={() => insertSnippet('**', '**')} title="Negrita">B</button>
            <button type="button" className={styles.tool} onClick={() => insertSnippet('*', '*')} title="Itálica">I</button>
            <button type="button" className={styles.tool} onClick={() => insertSnippet('[', '](https://)')} title="Enlace">Link</button>
            <button type="button" className={styles.tool} onClick={() => insertSnippet('`', '`')} title="Código">{"</>"}</button>
            <button type="button" className={styles.tool} onClick={() => insertSnippet('\n```ts\n', '\n```\n')} title="Bloque de código">{"{ } "}</button>
            <button type="button" className={styles.tool} onClick={() => insertSnippet('$', '$')} title="Fórmula">∑</button>
          </div>
          <textarea
            id="editor-content"
            ref={textareaRef}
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