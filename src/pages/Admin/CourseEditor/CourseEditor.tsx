import { useQuery } from '@tanstack/react-query'
import { Suspense, lazy, useRef, useState } from 'react'
import { useParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { BACKEND_PENDING, getAdminTags } from '@/lib/adminApi'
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

const LEVEL_OPTIONS = [
  { value: '', label: 'Sin nivel' },
  { value: 'Principiante', label: 'Principiante' },
  { value: 'Intermedio', label: 'Intermedio' },
  { value: 'Avanzado', label: 'Avanzado' },
]

interface DraftTopic {
  key: string
  title: string
  slug: string
  excerpt: string
  content: string
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

let topicCounter = 0
function nextTopicKey(): string {
  topicCounter += 1
  return `topic-${Date.now()}-${topicCounter}`
}

const INTRO_KEY = '__intro__'

export default function CourseEditor() {
  const { slug } = useParams()
  const isNew = !slug || slug === 'nuevo'
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const [title, setTitle] = useState(isNew ? '' : (slug ?? ''))
  const [slugValue, setSlugValue] = useState(isNew ? '' : (slug ?? ''))
  const [excerpt, setExcerpt] = useState('')
  const [level, setLevel] = useState('')
  const [duration, setDuration] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [visibility, setVisibility] = useState('PRIVATE')
  const [tags, setTags] = useState<string[]>([])
  const [introContent, setIntroContent] = useState(isNew ? '' : SAMPLE)
  const [topics, setTopics] = useState<DraftTopic[]>([])
  const [activeDoc, setActiveDoc] = useState<string>(INTRO_KEY)
  const [newTopicTitle, setNewTopicTitle] = useState('')

  const tagsQuery = useQuery({
    queryKey: ['admin-tags'],
    queryFn: getAdminTags,
  })

  const activeTopic = topics.find((topic) => topic.key === activeDoc) ?? null
  const content = activeTopic ? activeTopic.content : introContent

  function setContent(value: string) {
    if (activeTopic) {
      setTopics((current) =>
        current.map((topic) =>
          topic.key === activeTopic.key ? { ...topic, content: value } : topic,
        ),
      )
    } else {
      setIntroContent(value)
    }
  }

  const wordCount = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length

  function insertSnippet(before: string, after = '') {
    const textarea = textareaRef.current
    if (!textarea) {
      setContent(content + before + after)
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

  function addTopic() {
    const title = newTopicTitle.trim()
    if (!title) return
    const baseSlug = slugify(title) || `tema-${topics.length + 1}`
    let candidate = baseSlug
    let suffix = 2
    const taken = new Set(topics.map((topic) => topic.slug))
    while (taken.has(candidate)) {
      candidate = `${baseSlug}-${suffix}`
      suffix += 1
    }
    const key = nextTopicKey()
    setTopics((current) => [
      ...current,
      { key, title, slug: candidate, excerpt: '', content: '' },
    ])
    setNewTopicTitle('')
    setActiveDoc(key)
  }

  function removeTopic(key: string) {
    setTopics((current) => current.filter((topic) => topic.key !== key))
    if (activeDoc === key) {
      setActiveDoc(INTRO_KEY)
    }
  }

  function moveTopic(key: string, direction: -1 | 1) {
    setTopics((current) => {
      const position = current.findIndex((topic) => topic.key === key)
      const target = position + direction
      if (position < 0 || target < 0 || target >= current.length) return current
      const next = [...current]
      const [moved] = next.splice(position, 1)
      next.splice(target, 0, moved)
      return next
    })
  }

  function renameTopic(key: string, title: string) {
    setTopics((current) =>
      current.map((topic) => (topic.key === key ? { ...topic, title } : topic)),
    )
  }

  return (
    <div>
      <AdminPageHeader title={isNew ? 'Nuevo curso' : 'Editar curso'} />

      <h2 className={styles.zoneTitle}>Datos del curso</h2>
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

      <div className={styles.grid3}>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-level">
            Nivel
          </label>
          <select
            id="editor-level"
            className={styles.input}
            value={level}
            onChange={(event) => setLevel(event.target.value)}
          >
            {LEVEL_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-duration">
            Duración
          </label>
          <input
            id="editor-duration"
            className={styles.input}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            placeholder="6 h"
          />
        </div>

        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-cover">
            Portada (URL)
          </label>
          <input
            id="editor-cover"
            className={styles.input}
            value={coverImage}
            onChange={(event) => setCoverImage(event.target.value)}
            placeholder="https://…"
          />
        </div>
      </div>

      <div className={styles.grid}>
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

      <h2 className={styles.zoneTitle}>Temario</h2>
      <div className={styles.topicAdd}>
        <input
          className={styles.input}
          value={newTopicTitle}
          onChange={(event) => setNewTopicTitle(event.target.value)}
          placeholder="Título del nuevo tema"
          aria-label="Título del nuevo tema"
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              addTopic()
            }
          }}
        />
        <Button variant="secondary" size="sm" onClick={addTopic}>
          Agregar tema
        </Button>
      </div>
      {topics.length === 0 ? (
        <p className={styles.status}>Sin temas. Agrega el primero arriba.</p>
      ) : (
        <ul className={styles.topicList}>
          {topics.map((topic, index) => (
            <li
              key={topic.key}
              className={`${styles.topicRow} ${activeDoc === topic.key ? styles.topicActive : ''}`}
            >
              <span className={styles.topicNumber}>
                {String(index + 1).padStart(2, '0')}
              </span>
              <input
                className={styles.topicTitle}
                value={topic.title}
                onChange={(event) => renameTopic(topic.key, event.target.value)}
                aria-label={`Título del tema ${index + 1}`}
              />
              <span className={styles.topicSlug}>{topic.slug}</span>
              <div className={styles.topicActions}>
                <button
                  type="button"
                  className={styles.mini}
                  onClick={() => setActiveDoc(topic.key)}
                  title="Editar contenido"
                >
                  Editar
                </button>
                <button
                  type="button"
                  className={styles.mini}
                  onClick={() => moveTopic(topic.key, -1)}
                  disabled={index === 0}
                  title="Subir"
                >
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.mini}
                  onClick={() => moveTopic(topic.key, 1)}
                  disabled={index === topics.length - 1}
                  title="Bajar"
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.miniDanger}
                  onClick={() => removeTopic(topic.key)}
                  title="Quitar tema"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <h2 className={styles.zoneTitle}>Contenido</h2>
      <div className={styles.docTabs} role="tablist" aria-label="Documento en edición">
        <button
          type="button"
          role="tab"
          aria-selected={activeDoc === INTRO_KEY}
          className={`${styles.docTab} ${activeDoc === INTRO_KEY ? styles.docTabOn : ''}`}
          onClick={() => setActiveDoc(INTRO_KEY)}
        >
          Intro del curso
        </button>
        {topics.map((topic) => (
          <button
            key={topic.key}
            type="button"
            role="tab"
            aria-selected={activeDoc === topic.key}
            className={`${styles.docTab} ${activeDoc === topic.key ? styles.docTabOn : ''}`}
            onClick={() => setActiveDoc(topic.key)}
          >
            {topic.title || '(sin título)'}
          </button>
        ))}
      </div>

      <div className={styles.split}>
        <div className={styles.field}>
          <div className={styles.editorHead}>
            <label className={styles.label} htmlFor="editor-content">
              Markdown · {activeTopic ? activeTopic.title || '(sin título)' : 'Intro del curso'}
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