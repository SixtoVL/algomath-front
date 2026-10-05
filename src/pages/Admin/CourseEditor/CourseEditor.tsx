import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import { ApiError } from '@/lib/api'
import {
  archiveCourse,
  createCourse,
  createTopic,
  deleteCourse,
  deleteTopic,
  getAdminCourse,
  getAdminTags,
  publishCourse,
  restoreCourse,
  updateCourse,
  updateTopic as updateTopicApi,
  uploadImageFile,
  type AdminCourseStatus,
} from '@/lib/adminApi'
import TopicPdf from './components/TopicPdf/TopicPdf'
import styles from './CourseEditor.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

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
  id?: number
  title: string
  slug: string
  excerpt: string
  content: string
  pdfUrl: string | null
  pdfSource: 'auto' | 'manual'
}

const INTRO_KEY = '__intro__'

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

export default function CourseEditor() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !slug || slug === 'nuevo'
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const hydratedSlug = useRef<string | null>(null)

  const [title, setTitle] = useState('')
  const [slugValue, setSlugValue] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [level, setLevel] = useState('')
  const [duration, setDuration] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [visibility, setVisibility] = useState('PRIVATE')
  const [status, setStatus] = useState<AdminCourseStatus>('DRAFT')
  const [tags, setTags] = useState<string[]>([])
  const [introContent, setIntroContent] = useState('')
  const [topics, setTopics] = useState<DraftTopic[]>([])
  const [removedSlugs, setRemovedSlugs] = useState<string[]>([])
  const [activeDoc, setActiveDoc] = useState<string>(INTRO_KEY)
  const [newTopicTitle, setNewTopicTitle] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [formOk, setFormOk] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  const courseQuery = useQuery({
    queryKey: ['admin-course', slug],
    queryFn: () => getAdminCourse(slug as string),
    enabled: !isNew,
    retry: false,
  })

  useEffect(() => {
    if (isNew || !courseQuery.data || hydratedSlug.current === slug) return
    hydratedSlug.current = slug ?? null
    const course = courseQuery.data.course
    setTitle(course.title)
    setSlugValue(course.slug)
    setExcerpt(course.excerpt ?? '')
    setLevel(course.level ?? '')
    setDuration(course.duration ?? '')
    setCoverImage(course.cover_image ?? '')
    setVisibility(course.visibility)
    setStatus(course.status)
    setTags(course.tags)
    setIntroContent(course.content_md)
    setTopics(
      course.topics.map((topic) => ({
        key: `db-${topic.id}`,
        id: topic.id,
        title: topic.title,
        slug: topic.slug,
        excerpt: topic.excerpt ?? '',
        content: topic.content_md,
        pdfUrl: topic.pdf_url,
        pdfSource: topic.pdf_source,
      })),
    )
    setRemovedSlugs([])
    setActiveDoc(INTRO_KEY)
  }, [isNew, courseQuery.data, slug])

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
    const topicTitle = newTopicTitle.trim()
    if (!topicTitle) return
    const baseSlug = slugify(topicTitle) || `tema-${topics.length + 1}`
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
      {
        key,
        title: topicTitle,
        slug: candidate,
        excerpt: '',
        content: '',
        pdfUrl: null,
        pdfSource: 'auto' as const,
      },
    ])
    setNewTopicTitle('')
    setActiveDoc(key)
  }

  function removeTopic(key: string) {
    setTopics((current) => {
      const target = current.find((topic) => topic.key === key)
      if (target) {
        setRemovedSlugs((slugs) => [...slugs, target.slug])
      }
      return current.filter((topic) => topic.key !== key)
    })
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

  function updateTopic(key: string, patch: Partial<DraftTopic>) {
    setTopics((current) =>
      current.map((topic) => (topic.key === key ? { ...topic, ...patch } : topic)),
    )
  }

  function fail(error: unknown) {
    setFormError(
      error instanceof ApiError ? error.message : 'No se pudo guardar. Inténtalo de nuevo.',
    )
  }

  function courseInput() {
    return {
      title: title.trim(),
      slug: slugValue.trim() || slugify(title),
      excerpt: excerpt.trim() || undefined,
      level: level || undefined,
      duration: duration.trim() || undefined,
      cover_image: coverImage.trim() || undefined,
      visibility: visibility as 'PUBLIC' | 'PRIVATE' | 'PROTECTED',
      content_md: introContent.trim() === '' ? '# ' : introContent,
      tags,
    }
  }

  async function persistTopics(courseSlug: string, current: DraftTopic[]) {
    for (const topic of current) {
      if (topic.id === undefined) {
        await createTopic(courseSlug, {
          title: topic.title || '(sin título)',
          slug: topic.slug,
          excerpt: topic.excerpt || undefined,
          content_md: topic.content.trim() === '' ? '# ' : topic.content,
        })
      } else {
        await updateTopicApi(courseSlug, topic.slug, {
          title: topic.title || '(sin título)',
          excerpt: topic.excerpt || undefined,
          content_md: topic.content,
        })
      }
    }
    const fresh = await getAdminCourse(courseSlug)
    const ids = fresh.course.topics.map((row) => row.id)
    if (ids.length > 0) {
      const { reorderTopics } = await import('@/lib/adminApi')
      await reorderTopics(courseSlug, ids)
    }
  }

  async function handleSave() {
    const input = courseInput()
    if (!input.title || !input.slug) {
      setFormError('El curso necesita título y slug.')
      return
    }
    setFormError(null)
    setFormOk(null)
    setPending(true)
    try {
      if (isNew) {
        const created = await createCourse(input)
        await persistTopics(created.course.slug, topics)
        await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
        navigate(`/admin/cursos/${created.course.slug}`, { replace: true })
        return
      }
      const targetSlug = slug as string
      for (const removed of removedSlugs) {
        await deleteTopic(targetSlug, removed).catch(() => undefined)
      }
      await updateCourse(targetSlug, input)
      await persistTopics(input.slug, topics)
      const finalSlug = input.slug
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
      await queryClient.invalidateQueries({ queryKey: ['admin-course', targetSlug] })
      setRemovedSlugs([])
      setFormOk('Guardado.')
      if (finalSlug !== targetSlug) {
        navigate(`/admin/cursos/${finalSlug}`, { replace: true })
      }
    } catch (error) {
      fail(error)
    } finally {
      setPending(false)
    }
  }

  async function handlePublish() {
    if (isNew || !slug) return
    setFormError(null)
    setPending(true)
    try {
      const result = await publishCourse(slug)
      setStatus('PUBLISHED')
      setFormOk(
        result.pdfRegenerated > 0
          ? `Publicado. PDFs regenerados: ${result.pdfRegenerated}.`
          : 'Publicado.',
      )
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
    } catch (error) {
      fail(error)
    } finally {
      setPending(false)
    }
  }

  async function handleArchive() {
    if (isNew || !slug) return
    setFormError(null)
    setPending(true)
    try {
      await archiveCourse(slug)
      setStatus('ARCHIVED')
      setFormOk('Archivado.')
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
    } catch (error) {
      fail(error)
    } finally {
      setPending(false)
    }
  }

  async function handleRestore() {
    if (isNew || !slug) return
    setFormError(null)
    setPending(true)
    try {
      await restoreCourse(slug)
      setStatus('DRAFT')
      setFormOk('Restaurado como borrador.')
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
    } catch (error) {
      fail(error)
    } finally {
      setPending(false)
    }
  }

  async function handleDelete() {
    if (isNew || !slug) return
    if (!window.confirm(`¿Borrar "${title || slug}"? Se puede recuperar restaurando.`)) return
    setFormError(null)
    setPending(true)
    try {
      await deleteCourse(slug)
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
      navigate('/admin/cursos', { replace: true })
    } catch (error) {
      fail(error)
      setPending(false)
    }
  }

  if (!isNew && courseQuery.isPending) {
    return <p role="status">Cargando curso…</p>
  }

  if (!isNew && (courseQuery.isError || !courseQuery.data)) {
    return (
      <p role="alert">
        No se pudo cargar el curso.{' '}
        <button type="button" onClick={() => courseQuery.refetch()}>
          Reintentar
        </button>
      </p>
    )
  }

  return (
    <div>
      <AdminPageHeader title={isNew ? 'Nuevo curso' : 'Editar curso'} />
      {formError ? (
        <p className={styles.formError} role="alert">
          {formError}
        </p>
      ) : null}
      {formOk ? (
        <p className={styles.formOk} role="status">
          {formOk}
        </p>
      ) : null}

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
          <label className={styles.uploadLabel}>
            o sube una imagen
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className={styles.uploadInput}
              onChange={async (event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (!file) return
                setFormError(null)
                try {
                  const uploaded = await uploadImageFile(file)
                  setCoverImage(uploaded.url)
                } catch {
                  setFormError('No se pudo subir la imagen.')
                }
              }}
            />
          </label>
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

      {activeTopic ? (
        <>
          <h2 className={styles.zoneTitle}>PDF del tema</h2>
          <TopicPdf
            courseSlug={slugValue || slug || 'nuevo'}
            topicSlug={activeTopic.slug}
            topicTitle={activeTopic.title || '(sin título)'}
            pdfUrl={activeTopic.pdfUrl}
            pdfSource={activeTopic.pdfSource}
            onSourceChange={(pdfSource) => updateTopic(activeTopic.key, { pdfSource })}
            onPdfUrl={(pdfUrl) => updateTopic(activeTopic.key, { pdfUrl })}
          />
        </>
      ) : null}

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
        <Button variant="secondary" onClick={handleSave} disabled={pending}>
          {pending ? 'Guardando…' : 'Guardar borrador'}
        </Button>
        {!isNew && status === 'ARCHIVED' ? (
          <Button variant="secondary" onClick={handleRestore} disabled={pending}>
            Restaurar
          </Button>
        ) : (
          <Button variant="primary" onClick={handlePublish} disabled={pending || isNew}>
            Publicar
          </Button>
        )}
        {!isNew && (
          <>
            {status !== 'ARCHIVED' ? (
              <Button variant="secondary" onClick={handleArchive} disabled={pending}>
                Archivar
              </Button>
            ) : null}
            <Button variant="secondary" onClick={handleDelete} disabled={pending}>
              Borrar
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
