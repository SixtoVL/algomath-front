import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { useNavigate, useParams, useBlocker } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import Button from '@/components/Button/Button'
import CardMenu from '@/components/CardMenu/CardMenu'
import MarkdownEditor from '@/components/MarkdownEditor/MarkdownEditor'
import PhotoEditorDialog from '@/components/PhotoEditorDialog/PhotoEditorDialog'
import StatusBadge from '@/components/StatusBadge/StatusBadge'
import { ApiError } from '@/lib/api'
import { toYouTubeEmbed } from '@/lib/video'
import {
  addGrant,
  archiveCourse,
  createCourse,
  createSection,
  createTopic,
  deleteCourse,
  deleteSection,
  deleteTopic,
  getAdminCourse,
  getAdminTags,
  getAdminUsers,
  publishCourse,
  removeGrant,
  reorderSections,
  restoreCourse,
  unpublishCourse,
  updateCourse,
  updateSection as updateSectionApi,
  updateTopic as updateTopicApi,
  uploadImageFile,
  uploadPdfFile,
  type AdminCourseStatus,
  type AdminGrant,
  type CourseVisibility,
  type QuizQuestion,
  type SectionInput,
  type SectionKind,
  type TopicSection,
} from '@/lib/adminApi'
import styles from './CourseEditor.module.css'

const VISIBILITY_OPTIONS: { value: CourseVisibility; label: string }[] = [
  { value: 'PUBLIC', label: 'Público' },
  { value: 'PRIVATE', label: 'Solo admin' },
  { value: 'CUSTOM', label: 'Personalizado' },
]

const LEVEL_OPTIONS = [
  { value: '', label: 'Sin nivel' },
  { value: 'Principiante', label: 'Principiante' },
  { value: 'Intermedio', label: 'Intermedio' },
  { value: 'Avanzado', label: 'Avanzado' },
]

// Etiquetas del admin: Borrador=DRAFT, Activo=PUBLISHED, Inactivo=ARCHIVED.
// El back solo conoce los valores en inglés; el mapeo vive aquí.
const STATUS_LABELS: Record<AdminCourseStatus, string> = {
  DRAFT: 'Borrador',
  PUBLISHED: 'Activo',
  ARCHIVED: 'Inactivo',
}

const STATUS_TONES = {
  DRAFT: 'warning',
  PUBLISHED: 'success',
  ARCHIVED: 'neutral',
} as const

// Todas las transiciones son directas en un solo Guardar (2.13):
// publicar, inactivar, despublicar (nuevo) y restaurar existen en el back.
const ALL_STATUSES: AdminCourseStatus[] = ['DRAFT', 'PUBLISHED', 'ARCHIVED']

function allowedStatuses(): AdminCourseStatus[] {
  return ALL_STATUSES
}

// Qué verá el lector con la combinación Estado + Visibilidad elegida.
// Son ejes independientes (§7.1): el estado es el ciclo editorial,
// la visibilidad es quién puede leerlo.
function effectiveResult(statusValue: AdminCourseStatus, visibilityValue: string): string {
  if (statusValue === 'DRAFT') return 'Con Borrador nadie lo ve, ni en /cursos.'
  if (statusValue === 'ARCHIVED')
    return 'Con Inactivo el curso sale de /cursos pero sigue editable aquí.'
  if (visibilityValue === 'PUBLIC')
    return 'Con Activo + Público el curso es visible en /cursos.'
  if (visibilityValue === 'CUSTOM')
    return 'Con Activo + Personalizado la página es pública pero los temas piden pase.'
  return 'Con Activo + Solo admin solo tú lo ves (no sale en /cursos).'
}

interface DraftTopic {
  key: string
  id?: number
  title: string
  slug: string
  excerpt: string
  content: string
  sections: DraftSection[]
  removedSections: number[]
}

interface DraftQuestion {
  key: string
  q: string
  options: string[]
  answer: number
  explanation: string
}

interface DraftSlide {
  key: string
  url: string
  caption: string
}

interface DraftCard {
  key: string
  front: string
  back: string
}

interface DraftSection {
  key: string
  id?: number
  kind: SectionKind
  markdown: string
  url: string
  caption: string
  title: string
  questions: DraftQuestion[]
  slides: DraftSlide[]
  cards: DraftCard[]
  examPass: number
  examShuffle: boolean
}

const SECTION_LABELS: Record<SectionKind, string> = {
  TEXT: 'Texto',
  IMAGE: 'Imagen',
  VIDEO: 'Video',
  PDF: 'PDF',
  QUIZ: 'Quiz',
  CAROUSEL: 'Carrusel',
  FLASHCARD: 'Flashcards',
  EXAM: 'Examen',
}

const CAROUSEL_MAX_SLIDES = 20

const INTRO_KEY = '__intro__'

function GrantsField({
  grants,
  pick,
  onPick,
  onAdd,
  onRemove,
}: {
  grants: AdminGrant[]
  pick: string
  onPick: (value: string) => void
  onAdd: (grant: AdminGrant) => void
  onRemove: (userId: number) => void
}) {
  const usersQuery = useQuery({
    queryKey: ['admin-users-list'],
    queryFn: getAdminUsers,
  })
  const available = (usersQuery.data ?? []).filter(
    (user) => user.status === 'ACTIVE' && !grants.some((grant) => grant.user_id === user.id),
  )

  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.label}>Pases (Personalizado)</legend>
      {grants.length === 0 ? (
        <p className={styles.status}>Sin pases: además de ti, nadie lo verá.</p>
      ) : (
        <ul className={styles.topicList}>
          {grants.map((grant) => (
            <li key={grant.user_id} className={styles.topicRow}>
              <span className={styles.topicTitle}>
                {grant.name} · {grant.email}
              </span>
              <div className={styles.topicActions}>
                <button
                  type="button"
                  className={styles.miniDanger}
                  onClick={() => onRemove(grant.user_id)}
                  title="Quitar pase"
                >
                  ✕
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className={styles.topicAdd}>
        <select
          className={styles.input}
          value={pick}
          onChange={(event) => onPick(event.target.value)}
          aria-label="Usuario para el pase"
        >
          <option value="">Elegir usuario…</option>
          {available.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name} · {user.email}
            </option>
          ))}
        </select>
        <Button
          variant="secondary"
          size="sm"
          disabled={!pick}
          onClick={() => {
            const user = available.find((item) => String(item.id) === pick)
            if (user) {
              onAdd({ user_id: user.id, email: user.email, name: user.name })
            }
          }}
        >
          Agregar pase
        </Button>
      </div>
      {usersQuery.isPending ? <p className={styles.status}>Cargando usuarios…</p> : null}
    </fieldset>
  )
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

let sectionCounter = 0
function nextSectionKey(): string {
  sectionCounter += 1
  return `section-${Date.now()}-${sectionCounter}`
}

function toDraftSection(section: TopicSection): DraftSection {
  const payload = section.payload as {
    markdown?: unknown
    html?: unknown
    url?: unknown
    caption?: unknown
    title?: unknown
    questions?: unknown
    images?: unknown
    cards?: unknown
    passScore?: unknown
    shuffle?: unknown
  }
  const text = (value: unknown): string => (typeof value === 'string' ? value : '')
  const rawQuestions = Array.isArray(payload.questions)
    ? (payload.questions as QuizQuestion[])
    : []
  const rawImages = Array.isArray(payload.images)
    ? (payload.images as { url?: unknown; caption?: unknown }[])
    : []
  const rawCards = Array.isArray(payload.cards)
    ? (payload.cards as { front?: unknown; back?: unknown }[])
    : []
  return {
    key: `dbsec-${section.id}`,
    id: section.id,
    kind: section.kind,
    markdown: text(payload.markdown ?? payload.html ?? ''),
    url: text(payload.url),
    caption: text(payload.caption),
    title: text(payload.title),
    questions: rawQuestions.map((question) => ({
      key: nextSectionKey(),
      q: text(question.q),
      options:
        Array.isArray(question.options) && question.options.length > 0
          ? question.options.map((option) => String(option))
          : ['', ''],
      answer: typeof question.answer === 'number' ? question.answer : 0,
      explanation: text(question.explanation),
    })),
    slides: rawImages.map((image) => ({
      key: nextSectionKey(),
      url: text(image.url),
      caption: text(image.caption),
    })),
    cards: rawCards.map((card) => ({
      key: nextSectionKey(),
      front: text(card.front),
      back: text(card.back),
    })),
    examPass: typeof payload.passScore === 'number' ? payload.passScore : 60,
    examShuffle: payload.shuffle === true,
  }
}

function blankSection(kind: SectionKind): DraftSection {
  return {
    key: nextSectionKey(),
    kind,
    markdown: '',
    url: '',
    caption: '',
    title: '',
    questions:
      kind === 'QUIZ' || kind === 'EXAM'
        ? [{ key: nextSectionKey(), q: '', options: ['', ''], answer: 0, explanation: '' }]
        : [],
    slides: [],
    cards:
      kind === 'FLASHCARD'
        ? [{ key: nextSectionKey(), front: '', back: '' }]
        : [],
    examPass: 60,
    examShuffle: false,
  }
}

function QuestionsField({
  questions,
  max,
  onPatchQuestion,
  onPatchOption,
  onAddOption,
  onRemoveOption,
  onAddQuestion,
  onRemoveQuestion,
}: {
  questions: DraftQuestion[]
  max: number
  onPatchQuestion: (questionKey: string, patch: Partial<DraftQuestion>) => void
  onPatchOption: (questionKey: string, optionIndex: number, value: string) => void
  onAddOption: (questionKey: string) => void
  onRemoveOption: (questionKey: string, optionIndex: number) => void
  onAddQuestion: () => void
  onRemoveQuestion: (questionKey: string) => void
}) {
  return (
    <>
      {questions.map((question, questionIndex) => (
        <div key={question.key} className={styles.quizItem}>
          <MarkdownEditor
            id={`sec-q-${question.key}`}
            label={`Pregunta ${questionIndex + 1}`}
            value={question.q}
            onChange={(value) => onPatchQuestion(question.key, { q: value })}
            placeholder="¿…?"
            variant="compact"
            rows={3}
            action={
              questions.length > 1 ? (
                <button
                  type="button"
                  className={styles.miniDanger}
                  onClick={() => onRemoveQuestion(question.key)}
                >
                  Quitar
                </button>
              ) : null
            }
          />
          {question.options.map((option, optionIndex) => (
            <div key={optionIndex} className={styles.optionRow}>
              <input
                type="radio"
                name={`answer-${question.key}`}
                checked={question.answer === optionIndex}
                onChange={() => onPatchQuestion(question.key, { answer: optionIndex })}
                aria-label={`Opción correcta ${optionIndex + 1}`}
              />
              <MarkdownEditor
                label={`Opción ${optionIndex + 1}`}
                value={option}
                onChange={(value) => onPatchOption(question.key, optionIndex, value)}
                placeholder={`Opción ${optionIndex + 1}`}
                variant="compact"
                rows={2}
                showCount={false}
              />
              {question.options.length > 2 ? (
                <button
                  type="button"
                  className={styles.miniDanger}
                  onClick={() => onRemoveOption(question.key, optionIndex)}
                  title="Quitar opción"
                >
                  ✕
                </button>
              ) : null}
            </div>
          ))}
          <div className={styles.topicActions}>
            {question.options.length < 5 ? (
              <button
                type="button"
                className={styles.mini}
                onClick={() => onAddOption(question.key)}
              >
                + Opción
              </button>
            ) : null}
          </div>
          <MarkdownEditor
            id={`sec-exp-${question.key}`}
            label="Explicación (opcional)"
            value={question.explanation}
            onChange={(value) => onPatchQuestion(question.key, { explanation: value })}
            placeholder="Por qué esta respuesta"
            variant="compact"
            rows={2}
            showCount={false}
          />
        </div>
      ))}
      {questions.length < max ? (
        <div className={styles.topicActions}>
          <button type="button" className={styles.mini} onClick={onAddQuestion}>
            + Pregunta
          </button>
        </div>
      ) : null}
    </>
  )
}

// Serialización estable de todo el formulario para detectar "suciedad":
// si el snapshot actual difiere del baseline (guardado o hidratado del
// servidor), hay cambios sin guardar. No incluye campos transitorios
// (activeDoc, pending, errores, picks).
interface SnapshotInput {
  title: string
  excerpt: string
  level: string
  duration: string
  coverImage: string
  visibility: CourseVisibility
  statusField: AdminCourseStatus
  tags: string[]
  grants: AdminGrant[]
  introContent: string
  topics: DraftTopic[]
  removedSlugs: string[]
}

function snapshot(input: SnapshotInput): string {
  return JSON.stringify({
    title: input.title,
    excerpt: input.excerpt,
    level: input.level,
    duration: input.duration,
    coverImage: input.coverImage,
    visibility: input.visibility,
    statusField: input.statusField,
    tags: input.tags,
    grants: input.grants.map((grant) => grant.user_id),
    introContent: input.introContent,
    removedSlugs: input.removedSlugs,
    topics: input.topics.map((topic) => ({
      id: topic.id ?? null,
      title: topic.title,
      slug: topic.slug,
      excerpt: topic.excerpt,
      content: topic.content,
      removedSections: topic.removedSections,
      sections: topic.sections.map((section) => ({
        id: section.id ?? null,
        kind: section.kind,
        markdown: section.markdown,
        url: section.url,
        caption: section.caption,
        title: section.title,
        slides: section.slides.map((slide) => ({ url: slide.url, caption: slide.caption })),
        questions: section.questions.map((question) => ({
          q: question.q,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation,
        })),
        cards: section.cards.map((card) => ({ front: card.front, back: card.back })),
        examPass: section.examPass,
        examShuffle: section.examShuffle,
      })),
    })),
  })
}

// Payload para crear/actualizar: el kind viaja aparte en el update.
function sectionPayload(section: DraftSection): SectionInput {
  const title = section.title.trim() || undefined
  switch (section.kind) {
    case 'TEXT':
      return { kind: 'TEXT', markdown: section.markdown, title }
    case 'IMAGE':
      return { kind: 'IMAGE', url: section.url, caption: section.caption || undefined, title }
    case 'VIDEO':
      return { kind: 'VIDEO', url: section.url, title }
    case 'PDF':
      return { kind: 'PDF', url: section.url, title }
    case 'QUIZ':
      return {
        kind: 'QUIZ',
        title,
        questions: section.questions.map((question) => ({
          q: question.q,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation || undefined,
        })),
      }
    case 'CAROUSEL':
      return {
        kind: 'CAROUSEL',
        title,
        images: section.slides
          .filter((slide) => slide.url.trim())
          .map((slide) => ({
            url: slide.url,
            caption: slide.caption.trim() || undefined,
          })),
      }
    case 'FLASHCARD':
      return {
        kind: 'FLASHCARD',
        title,
        cards: section.cards.map((card) => ({
          front: card.front.trim(),
          back: card.back.trim(),
        })),
      }
    case 'EXAM':
      return {
        kind: 'EXAM',
        title,
        questions: section.questions.map((question) => ({
          q: question.q,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation || undefined,
        })),
        passScore: section.examPass,
        shuffle: section.examShuffle,
      }
  }
}

// Destino de una imagen elegida en el editor: la portada del curso, una
// sección IMAGE concreta o una slide de un CAROUSEL (el recorte se aplica
// al destino elegido).
type ImageTarget =
  | { kind: 'cover' }
  | { kind: 'section'; topicKey: string; sectionKey: string }
  | { kind: 'carousel-slide'; topicKey: string; sectionKey: string; slideKey: string }

export default function CourseEditor() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isNew = !slug || slug === 'nuevo'
  const hydratedSlug = useRef<string | null>(null)

  const [title, setTitle] = useState('')
  const [excerpt, setExcerpt] = useState('')
  const [level, setLevel] = useState('')
  const [duration, setDuration] = useState('')
  const [coverImage, setCoverImage] = useState('')
  const [visibility, setVisibility] = useState<CourseVisibility>('PRIVATE')
  const [status, setStatus] = useState<AdminCourseStatus>('DRAFT')
  const [statusField, setStatusField] = useState<AdminCourseStatus>('DRAFT')
  const [tags, setTags] = useState<string[]>([])
  const [grants, setGrants] = useState<AdminGrant[]>([])
  const [grantPick, setGrantPick] = useState('')
  const [introContent, setIntroContent] = useState('')
  const [topics, setTopics] = useState<DraftTopic[]>([])
  const [removedSlugs, setRemovedSlugs] = useState<string[]>([])
  const [activeDoc, setActiveDoc] = useState<string>(INTRO_KEY)
  const [newTopicTitle, setNewTopicTitle] = useState('')
  const [newTag, setNewTag] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [formOk, setFormOk] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (!formOk) return
    const timer = window.setTimeout(() => setFormOk(null), 4000)
    return () => window.clearTimeout(timer)
  }, [formOk])
  const [uploadingKey, setUploadingKey] = useState<string | null>(null)

  const imageInputRef = useRef<HTMLInputElement>(null)
  const imageTargetRef = useRef<ImageTarget | null>(null)
  const [imagePick, setImagePick] = useState<{
    target: ImageTarget
    file: File
    previewUrl: string
  } | null>(null)

  function closeImagePick() {
    if (imagePick) {
      URL.revokeObjectURL(imagePick.previewUrl)
    }
    setImagePick(null)
  }

  function pickImage(target: ImageTarget) {
    imageTargetRef.current = target
    imageInputRef.current?.click()
  }

  function handleImageFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null
    event.target.value = ''
    const target = imageTargetRef.current
    imageTargetRef.current = null
    if (!file || !target) return
    setFormError(null)
    if (file.type === 'image/svg+xml') {
      void uploadImageDirect(target, file)
      return
    }
    closeImagePick()
    setImagePick({ target, file, previewUrl: URL.createObjectURL(file) })
  }

  async function uploadImageDirect(target: ImageTarget, file: File) {
    try {
      if (target.kind === 'cover') {
        const uploaded = await uploadImageFile(file)
        setCoverImage(uploaded.url)
      } else if (target.kind === 'section') {
        await uploadSectionImage(target.topicKey, target.sectionKey, file)
      } else {
        await uploadCarouselSlide(target.topicKey, target.sectionKey, target.slideKey, file)
      }
    } catch {
      setFormError('No se pudo subir la imagen.')
    }
  }

  async function handleImageCropped(file: File) {
    if (!imagePick) return
    const target = imagePick.target
    if (target.kind === 'cover') {
      const uploaded = await uploadImageFile(file)
      setCoverImage(uploaded.url)
      return
    }
    if (target.kind === 'section') {
      await uploadSectionImage(target.topicKey, target.sectionKey, file)
      return
    }
    await uploadCarouselSlide(target.topicKey, target.sectionKey, target.slideKey, file)
  }

  // Línea base del formulario: snapshot tras hidratar del servidor (o el
  // estado vacío en curso nuevo). Guardar queda deshabilitado mientras el
  // snapshot actual no difiera del baseline.
  const [baseline, setBaseline] = useState<string | null>(() =>
    isNew
      ? snapshot({
          title: '',
          excerpt: '',
          level: '',
          duration: '',
          coverImage: '',
          visibility: 'PRIVATE',
          statusField: 'DRAFT',
          tags: [],
          grants: [],
          introContent: '',
          topics: [],
          removedSlugs: [],
        })
      : null,
  )
  const currentSnapshot = useMemo(
    () =>
      snapshot({
        title,
        excerpt,
        level,
        duration,
        coverImage,
        visibility,
        statusField,
        tags,
        grants,
        introContent,
        topics,
        removedSlugs,
      }),
    [
      title,
      excerpt,
      level,
      duration,
      coverImage,
      visibility,
      statusField,
      tags,
      grants,
      introContent,
      topics,
      removedSlugs,
    ],
  )
  const dirty = baseline !== null && currentSnapshot !== baseline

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
    const draftTopics = course.topics.map((topic) => ({
      key: `db-${topic.id}`,
      id: topic.id,
      title: topic.title,
      slug: topic.slug,
      excerpt: topic.excerpt ?? '',
      content: topic.content_md,
      sections: topic.sections.map(toDraftSection),
      removedSections: [] as number[],
    }))
    setTitle(course.title)
    setExcerpt(course.excerpt ?? '')
    setLevel(course.level ?? '')
    setDuration(course.duration ?? '')
    setCoverImage(course.cover_image ?? '')
    setVisibility(course.visibility)
    setStatus(course.status)
    setStatusField(course.status)
    setTags(course.tags)
    setGrants(course.grants ?? [])
    setGrantPick('')
    setIntroContent(course.content_md)
    setTopics(draftTopics)
    setRemovedSlugs([])
    // Preserva la pestaña activa si el tema sigue existiendo (re-hidratación
    // tras Guardar); si no, vuelve a la intro.
    setActiveDoc((current) =>
      current === INTRO_KEY || draftTopics.some((topic) => topic.key === current)
        ? current
        : INTRO_KEY,
    )
    setBaseline(
      snapshot({
        title: course.title,
        excerpt: course.excerpt ?? '',
        level: course.level ?? '',
        duration: course.duration ?? '',
        coverImage: course.cover_image ?? '',
        visibility: course.visibility,
        statusField: course.status,
        tags: course.tags,
        grants: course.grants ?? [],
        introContent: course.content_md,
        topics: draftTopics,
        removedSlugs: [],
      }),
    )
  }, [isNew, courseQuery.data, slug])

  // Aviso de cambios sin guardar: cierre de pestaña/recarga (beforeunload)
  // y navegación interna del router (useBlocker). Las salidas intencionales
  // (Guardar, Eliminar, Cancelar confirmado) levantan el bypass.
  const bypassBlockRef = useRef(false)

  useEffect(() => {
    if (!dirty) return
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  useBlocker(() => {
    if (bypassBlockRef.current) return false
    return dirty && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')
  })

  const tagsQuery = useQuery({
    queryKey: ['admin-tags'],
    queryFn: getAdminTags,
  })

  const activeTopic = topics.find((topic) => topic.key === activeDoc) ?? null
  const content = activeTopic ? activeTopic.content : introContent

  // Unión del vocabulario del servidor + los recién escritos (aún no existen
  // en el back hasta Guardar; syncTags los crea entonces).
  const serverTags = tagsQuery.data ?? []
  const extraTags = tags.filter((tag) => !serverTags.includes(tag))
  const allTags = [...serverTags, ...extraTags]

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

  function toggleTag(tag: string) {
    setTags((current) =>
      current.includes(tag)
        ? current.filter((item) => item !== tag)
        : [...current, tag],
    )
  }

  function addTag() {
    const name = newTag.trim().replace(/\s+/g, ' ')
    if (!name) return
    if (name.length > 80) {
      setTagError('El tag admite máximo 80 caracteres.')
      return
    }
    if (tags.some((item) => item.toLowerCase() === name.toLowerCase())) {
      setTagError('Ese tag ya está en la lista.')
      return
    }
    setTagError(null)
    setTags((current) => [...current, name])
    setNewTag('')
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
        sections: [],
        removedSections: [],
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

  function patchSection(topicKey: string, sectionKey: string, patch: Partial<DraftSection>) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey ? { ...section, ...patch } : section,
              ),
            }
          : topic,
      ),
    )
  }

  function addSection(topicKey: string, kind: SectionKind) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? { ...topic, sections: [...topic.sections, blankSection(kind)] }
          : topic,
      ),
    )
  }

  function removeSection(topicKey: string, sectionKey: string) {
    setTopics((current) =>
      current.map((topic) => {
        if (topic.key !== topicKey) return topic
        const target = topic.sections.find((section) => section.key === sectionKey)
        return {
          ...topic,
          sections: topic.sections.filter((section) => section.key !== sectionKey),
          removedSections:
            target?.id === undefined
              ? topic.removedSections
              : [...topic.removedSections, target.id],
        }
      }),
    )
  }

  function moveSection(topicKey: string, sectionKey: string, direction: -1 | 1) {
    setTopics((current) =>
      current.map((topic) => {
        if (topic.key !== topicKey) return topic
        const position = topic.sections.findIndex((section) => section.key === sectionKey)
        const target = position + direction
        if (position < 0 || target < 0 || target >= topic.sections.length) return topic
        const next = [...topic.sections]
        const [moved] = next.splice(position, 1)
        next.splice(target, 0, moved)
        return { ...topic, sections: next }
      }),
    )
  }

  function patchQuestion(
    topicKey: string,
    sectionKey: string,
    questionKey: string,
    patch: Partial<DraftQuestion>,
  ) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey
                  ? {
                      ...section,
                      questions: section.questions.map((question) =>
                        question.key === questionKey ? { ...question, ...patch } : question,
                      ),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function addQuestion(topicKey: string, sectionKey: string, max: number) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey && section.questions.length < max
                  ? {
                      ...section,
                      questions: [
                        ...section.questions,
                        { key: nextSectionKey(), q: '', options: ['', ''], answer: 0, explanation: '' },
                      ],
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function removeQuestion(topicKey: string, sectionKey: string, questionKey: string) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey && section.questions.length > 1
                  ? {
                      ...section,
                      questions: section.questions
                        .filter((question) => question.key !== questionKey)
                        .map((question, index) => ({
                          ...question,
                          answer: Math.min(question.answer, Math.max(0, index)),
                        })),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function patchOption(
    topicKey: string,
    sectionKey: string,
    questionKey: string,
    index: number,
    value: string,
  ) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey
                  ? {
                      ...section,
                      questions: section.questions.map((question) =>
                        question.key === questionKey
                          ? {
                              ...question,
                              options: question.options.map((option, i) =>
                                i === index ? value : option,
                              ),
                            }
                          : question,
                      ),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function addOption(topicKey: string, sectionKey: string, questionKey: string) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey
                  ? {
                      ...section,
                      questions: section.questions.map((question) =>
                        question.key === questionKey && question.options.length < 5
                          ? { ...question, options: [...question.options, ''] }
                          : question,
                      ),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function removeOption(topicKey: string, sectionKey: string, questionKey: string, index: number) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey
                  ? {
                      ...section,
                      questions: section.questions.map((question) =>
                        question.key === questionKey && question.options.length > 2
                          ? {
                              ...question,
                              options: question.options.filter((_, i) => i !== index),
                              answer: Math.min(
                                question.answer,
                                question.options.length - 2,
                              ),
                            }
                          : question,
                      ),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function patchCard(
    topicKey: string,
    sectionKey: string,
    cardKey: string,
    patch: Partial<DraftCard>,
  ) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey
                  ? {
                      ...section,
                      cards: section.cards.map((card) =>
                        card.key === cardKey ? { ...card, ...patch } : card,
                      ),
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function addCard(topicKey: string, sectionKey: string) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey && section.cards.length < 50
                  ? {
                      ...section,
                      cards: [...section.cards, { key: nextSectionKey(), front: '', back: '' }],
                    }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  function removeCard(topicKey: string, sectionKey: string, cardKey: string) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              sections: topic.sections.map((section) =>
                section.key === sectionKey && section.cards.length > 1
                  ? { ...section, cards: section.cards.filter((card) => card.key !== cardKey) }
                  : section,
              ),
            }
          : topic,
      ),
    )
  }

  // Contenido legacy (anterior a secciones): texto con algo más que el
  // placeholder. Si el tema ya tiene secciones, el legacy queda inerte.
  function hasLegacyContent(topic: DraftTopic): boolean {
    const text = topic.content.trim()
    return text !== '' && text !== '#'
  }

  // Valida todas las secciones ANTES de cualquier request: si algo falta,
  // se aborta sin escribir nada (adiós guardados parciales) y el mensaje
  // nombra número de sección, tipo y campo.
  function validateSections(current: DraftTopic[]): string | null {
    for (const topic of current) {
      for (const [index, section] of topic.sections.entries()) {
        const label = `Sección ${index + 1} (${SECTION_LABELS[section.kind]}) del tema "${topic.title || topic.slug}"`
        switch (section.kind) {
          case 'TEXT':
            if (!section.markdown.trim()) return `${label}: escribe algo o quítala.`
            break
          case 'IMAGE':
            if (!section.url.trim()) return `${label}: sube una imagen o quítala.`
            break
          case 'VIDEO':
            if (!section.url.trim()) return `${label}: pega la URL o quítala.`
            if (!toYouTubeEmbed(section.url)) return `${label}: solo URLs de YouTube.`
            break
          case 'PDF':
            if (!section.url.trim()) return `${label}: sube un PDF o quítala.`
            break
          case 'QUIZ': {
            if (section.questions.length === 0) return `${label}: agrega al menos una pregunta.`
            for (const [qIndex, question] of section.questions.entries()) {
              if (!question.q.trim()) {
                return `${label}, pregunta ${qIndex + 1}: escribe el enunciado.`
              }
              if (question.options.some((option) => !option.trim())) {
                return `${label}, pregunta ${qIndex + 1}: completa todas las opciones.`
              }
              if (question.answer < 0 || question.answer >= question.options.length) {
                return `${label}, pregunta ${qIndex + 1}: marca la opción correcta.`
              }
            }
            break
          }
          case 'CAROUSEL': {
            if (section.slides.length === 0) {
              return `${label}: agrega al menos una imagen o quítala.`
            }
            for (const [sIndex, slide] of section.slides.entries()) {
              if (!slide.url.trim()) {
                return `${label}, imagen ${sIndex + 1}: sube la imagen o quítala.`
              }
            }
            break
          }
          case 'FLASHCARD': {
            if (section.cards.length === 0) {
              return `${label}: agrega al menos una tarjeta o quítala.`
            }
            for (const [cIndex, card] of section.cards.entries()) {
              if (!card.front.trim()) {
                return `${label}, tarjeta ${cIndex + 1}: escribe el frente.`
              }
              if (!card.back.trim()) {
                return `${label}, tarjeta ${cIndex + 1}: escribe el reverso.`
              }
            }
            break
          }
          case 'EXAM': {
            if (section.questions.length === 0) return `${label}: agrega al menos una pregunta.`
            for (const [qIndex, question] of section.questions.entries()) {
              if (!question.q.trim()) {
                return `${label}, pregunta ${qIndex + 1}: escribe el enunciado.`
              }
              if (question.options.some((option) => !option.trim())) {
                return `${label}, pregunta ${qIndex + 1}: completa todas las opciones.`
              }
              if (question.answer < 0 || question.answer >= question.options.length) {
                return `${label}, pregunta ${qIndex + 1}: marca la opción correcta.`
              }
            }
            if (!Number.isInteger(section.examPass) || section.examPass < 0 || section.examPass > 100) {
              return `${label}: el umbral de aprobado debe estar entre 0 y 100.`
            }
            break
          }
        }
      }
    }
    return null
  }

  function convertToSections(topicKey: string) {
    setTopics((current) =>
      current.map((topic) =>
        topic.key === topicKey
          ? {
              ...topic,
              content: '# ',
              sections: [
                ...topic.sections,
                { ...blankSection('TEXT'), markdown: topic.content },
              ],
            }
          : topic,
      ),
    )
  }

  async function uploadSectionImage(topicKey: string, sectionKey: string, file: File) {
    const uploadKey = `${topicKey}:${sectionKey}`
    setUploadingKey(uploadKey)
    try {
      const uploaded = await uploadImageFile(file)
      patchSection(topicKey, sectionKey, { url: uploaded.url })
    } finally {
      setUploadingKey((current) => (current === uploadKey ? null : current))
    }
  }

  async function uploadCarouselSlide(
    topicKey: string,
    sectionKey: string,
    slideKey: string,
    file: File,
  ) {
    const uploadKey = `${topicKey}:${sectionKey}:${slideKey}`
    setUploadingKey(uploadKey)
    try {
      const uploaded = await uploadImageFile(file)
      setTopics((current) =>
        current.map((topic) =>
          topic.key === topicKey
            ? {
                ...topic,
                sections: topic.sections.map((section) =>
                  section.key === sectionKey
                    ? {
                        ...section,
                        slides: section.slides.map((slide) =>
                          slide.key === slideKey ? { ...slide, url: uploaded.url } : slide,
                        ),
                      }
                    : section,
                ),
              }
            : topic,
        ),
      )
    } catch {
      setFormError('No se pudo subir la imagen.')
    } finally {
      setUploadingKey((current) => (current === uploadKey ? null : current))
    }
  }

  async function uploadSectionPdf(topicKey: string, sectionKey: string, file: File | undefined) {
    if (!file) return
    const uploadKey = `${topicKey}:${sectionKey}`
    setUploadingKey(uploadKey)
    setFormError(null)
    try {
      const uploaded = await uploadPdfFile(file)
      patchSection(topicKey, sectionKey, { url: uploaded.url })
    } catch {
      setFormError('No se pudo subir el PDF.')
    } finally {
      setUploadingKey((current) => (current === uploadKey ? null : current))
    }
  }

  function fail(error: unknown) {
    setFormError(
      error instanceof ApiError ? error.message : 'No se pudo guardar. Inténtalo de nuevo.',
    )
  }

  // Contexto de entidad para errores del back: el mensaje 409 del curso y el
  // de un tema son idénticos en forma, así se sabe quién falló sin adivinar.
  function annotate(error: unknown, context: string): unknown {
    if (error instanceof ApiError) {
      return new ApiError(error.status, error.code, `${context}: ${error.message}`)
    }
    return error
  }

  async function persistGrants(courseSlug: string, baseline: AdminGrant[]) {
    const baselineIds = new Set(baseline.map((grant) => grant.user_id))
    const currentIds = new Set(grants.map((grant) => grant.user_id))
    for (const grant of grants) {
      if (!baselineIds.has(grant.user_id)) {
        await addGrant(courseSlug, grant.user_id)
      }
    }
    for (const userId of baselineIds) {
      if (!currentIds.has(userId)) {
        await removeGrant(courseSlug, userId).catch(() => undefined)
      }
    }
  }

  function courseInput() {
    return {
      title: title.trim(),
      excerpt: excerpt.trim() || undefined,
      level: level || undefined,
      duration: duration.trim() || undefined,
      cover_image: coverImage.trim() || undefined,
      visibility,
      content_md: introContent.trim() === '' ? '# ' : introContent,
      tags,
    }
  }

  async function persistSections(
    courseSlug: string,
    topicSlug: string,
    topic: DraftTopic,
  ): Promise<{ sectionKey: string; id: number }[]> {
    const assigned: { sectionKey: string; id: number }[] = []
    const order: number[] = []
    for (const [index, section] of topic.sections.entries()) {
      const context = `Sección ${index + 1} (${SECTION_LABELS[section.kind]})`
      try {
        if (section.id === undefined) {
          const created = await createSection(courseSlug, topicSlug, sectionPayload(section))
          assigned.push({ sectionKey: section.key, id: created.section.id })
          order.push(created.section.id)
        } else {
          const { kind: _kind, ...patch } = sectionPayload(section)
          void _kind
          await updateSectionApi(courseSlug, topicSlug, section.id, {
            ...patch,
            title: section.title.trim() || null,
          })
          order.push(section.id)
        }
      } catch (error) {
        throw annotate(error, context)
      }
    }
    for (const removedId of topic.removedSections) {
      await deleteSection(courseSlug, topicSlug, removedId).catch(() => undefined)
    }
    if (order.length > 0) {
      await reorderSections(courseSlug, topicSlug, order)
    }
    return assigned
  }

  async function persistTopics(courseSlug: string, current: DraftTopic[]) {
    const idBySlug = new Map<string, number>()
    const assignedTopics: { topicKey: string; id: number }[] = []
    for (const topic of current) {
      const context = `Tema "${topic.title || topic.slug}"`
      const fields = {
        title: topic.title || '(sin título)',
        excerpt: topic.excerpt || undefined,
        content_md: topic.content.trim() === '' ? '# ' : topic.content,
      }
      try {
        if (topic.id === undefined) {
          try {
            const created = await createTopic(courseSlug, {
              ...fields,
              slug: topic.slug,
            })
            idBySlug.set(topic.slug, created.topic.id)
            assignedTopics.push({ topicKey: topic.key, id: created.topic.id })
          } catch (error) {
            if (!(error instanceof ApiError && error.status === 409)) throw error
            // Auto-reparación: el tema ya existe en el servidor (guardado
            // parcial anterior sin id local). Se adopta su id y se actualiza.
            const fresh = await getAdminCourse(courseSlug)
            const match = fresh.course.topics.find((row) => row.slug === topic.slug)
            if (!match) throw error
            idBySlug.set(topic.slug, match.id)
            assignedTopics.push({ topicKey: topic.key, id: match.id })
            await updateTopicApi(courseSlug, topic.slug, fields)
          }
        } else {
          await updateTopicApi(courseSlug, topic.slug, fields)
          idBySlug.set(topic.slug, topic.id)
        }
      } catch (error) {
        throw annotate(error, context)
      }
    }
    const assigned: { topicKey: string; sectionKey: string; id: number }[] = []
    for (const topic of current) {
      if (idBySlug.get(topic.slug) === undefined) continue
      const result = await persistSections(courseSlug, topic.slug, topic)
      for (const item of result) {
        assigned.push({ topicKey: topic.key, ...item })
      }
    }
    if (
      assigned.length > 0 ||
      assignedTopics.length > 0 ||
      current.some((topic) => topic.removedSections.length > 0)
    ) {
      const byTopic = new Map<string, Map<string, number>>()
      for (const item of assigned) {
        if (!byTopic.has(item.topicKey)) byTopic.set(item.topicKey, new Map())
        byTopic.get(item.topicKey)?.set(item.sectionKey, item.id)
      }
      const topicIds = new Map(assignedTopics.map((item) => [item.topicKey, item.id]))
      setTopics((prev) =>
        prev.map((topic) => {
          const ids = byTopic.get(topic.key)
          const topicId = topicIds.get(topic.key)
          if (!ids && topicId === undefined && topic.removedSections.length === 0) return topic
          const sections = topic.sections.map((section) => {
            if (!ids) return section
            const id = ids.get(section.key)
            return id === undefined ? section : { ...section, id }
          })
          return {
            ...topic,
            ...(topicId === undefined ? {} : { id: topicId }),
            sections,
            removedSections: [],
          }
        }),
      )
    }
    const fresh = await getAdminCourse(courseSlug)
    const freshBySlug = new Map(fresh.course.topics.map((row) => [row.slug, row.id]))
    // El orden que manda es el de la UI (array local), no el de la DB.
    const orderedIds = current
      .map((topic) => freshBySlug.get(topic.slug))
      .filter((id): id is number => typeof id === 'number')
    if (orderedIds.length > 0 && orderedIds.length === fresh.course.topics.length) {
      const { reorderTopics } = await import('@/lib/adminApi')
      await reorderTopics(courseSlug, orderedIds)
    }
  }

  // Guardar unificado: persiste todos los campos y después aplica el estado
  // del picklist con una sola transición directa (2.13: publicar, inactivar,
  // despublicar o restaurar). El slug lo genera el back y es inmutable.
  async function handleSave() {
    const input = courseInput()
    if (!input.title) {
      setFormError('El curso necesita título.')
      return
    }
    const sectionsError = validateSections(topics)
    if (sectionsError) {
      setFormError(sectionsError)
      setFormOk(null)
      return
    }
    if (uploadingKey !== null) {
      setFormError('Espera a que termine la subida del archivo…')
      setFormOk(null)
      return
    }
    setFormError(null)
    setFormOk(null)
    setPending(true)
    try {
      if (isNew) {
        const created = await createCourse(input)
        const createdSlug = created.course.slug
        await persistTopics(createdSlug, topics)
        await persistGrants(createdSlug, [])
        let createdMsg = 'Curso creado como borrador.'
        if (statusField === 'PUBLISHED') {
          const result = await publishCourse(createdSlug)
          setStatus('PUBLISHED')
          createdMsg =
            result.pdfRegenerated > 0
              ? `Curso creado y activado. PDFs regenerados: ${result.pdfRegenerated}.`
              : 'Curso creado y activado.'
        }
        setFormOk(createdMsg)
        await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
        bypassBlockRef.current = true
        navigate(`/admin/cursos/${createdSlug}`, { replace: true })
        return
      }
      const targetSlug = slug as string
      for (const removed of removedSlugs) {
        await deleteTopic(targetSlug, removed).catch(() => undefined)
      }
      await updateCourse(targetSlug, { ...input, cover_image: coverImage.trim() || null })
      await persistTopics(targetSlug, topics)
      await persistGrants(targetSlug, courseQuery.data?.course.grants ?? [])
      let transitionMsg = ''
      if (statusField !== status) {
        if (statusField === 'PUBLISHED') {
          const result = await publishCourse(targetSlug)
          transitionMsg =
            result.pdfRegenerated > 0
              ? ` Estado: Activo. PDFs regenerados: ${result.pdfRegenerated}.`
              : ' Estado: Activo.'
        } else if (statusField === 'ARCHIVED') {
          await archiveCourse(targetSlug)
          transitionMsg = ' Estado: Inactivo.'
        } else if (status === 'PUBLISHED') {
          await unpublishCourse(targetSlug)
          transitionMsg = ' Estado: Borrador.'
        } else {
          await restoreCourse(targetSlug)
          transitionMsg = ' Estado: Borrador.'
        }
        setStatus(statusField)
      }
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
      // Re-hidrata desde el servidor para que el baseline del dirty tracking
      // refleje lo recién guardado (y el botón Guardar se deshabilite).
      // hydratedSlug se limpia ANTES del invalidate: el refetch llega con
      // datos frescos y el efecto de hidratación vuelve a correr.
      hydratedSlug.current = null
      await queryClient.invalidateQueries({ queryKey: ['admin-course', targetSlug] })
      setRemovedSlugs([])
      setFormOk(`Guardado.${transitionMsg}`)
    } catch (error) {
      fail(error)
    } finally {
      setPending(false)
    }
  }

  async function handleDelete() {
    if (isNew || !slug) return
    if (!window.confirm(`¿Eliminar "${title || slug}"? Dejará de aparecer en el admin.`)) return
    setFormError(null)
    setPending(true)
    try {
      await deleteCourse(slug)
      await queryClient.invalidateQueries({ queryKey: ['admin-courses'] })
      bypassBlockRef.current = true
      navigate('/admin/cursos', { replace: true })
    } catch (error) {
      fail(error)
      setPending(false)
    }
  }

  function handleCancel() {
    if (dirty && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return
    bypassBlockRef.current = true
    navigate('/admin/cursos')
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
      <p className={styles.status} role="status">
        Estado actual:{' '}
        <StatusBadge tone={STATUS_TONES[isNew ? 'DRAFT' : status]}>
          {isNew ? 'Borrador' : STATUS_LABELS[status]}
        </StatusBadge>
      </p>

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
            Slug (automático, no editable)
          </label>
          <input
            id="editor-slug"
            className={styles.input}
            value={isNew ? slugify(title) || '…' : (slug ?? '')}
            readOnly
            aria-readonly="true"
            placeholder="Se genera al guardar desde el título"
            title={
              isNew
                ? 'Vista previa: el sufijo único se añade al guardar'
                : 'Identifica la URL para siempre'
            }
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
      </div>

      <div className={styles.field}>
        <span className={styles.label}>Portada</span>
        {coverImage ? (
          <p className={styles.status}>
            <img
              className={`${styles.sectionImage} ${styles.coverImage}`}
              src={coverImage}
              alt="Portada del curso"
            />
          </p>
        ) : null}
        <div className={styles.uploadRow}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => pickImage({ kind: 'cover' })}
          >
            {coverImage ? 'Cambiar portada' : 'Subir portada'}
          </Button>
          {coverImage ? (
            <Button variant="secondary" size="sm" onClick={() => setCoverImage('')}>
              Quitar portada
            </Button>
          ) : null}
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
            onChange={(event) => setVisibility(event.target.value as CourseVisibility)}
          >
            {VISIBILITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div className={styles.field}>
          <label className={styles.label} htmlFor="editor-status">
            Estado
          </label>
          <select
            id="editor-status"
            className={styles.input}
            value={statusField}
            onChange={(event) =>
              setStatusField(event.target.value as AdminCourseStatus)
            }
          >
            {allowedStatuses().map((value) => (
              <option key={value} value={value}>
                {STATUS_LABELS[value]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className={styles.status} role="status">
        {effectiveResult(statusField, visibility)}
      </p>

      {visibility === 'CUSTOM' ? (
        <GrantsField
          grants={grants}
          pick={grantPick}
          onPick={setGrantPick}
          onAdd={(grant) => {
            setGrants((current) =>
              current.some((item) => item.user_id === grant.user_id) ? current : [...current, grant],
            )
            setGrantPick('')
          }}
          onRemove={(userId) =>
            setGrants((current) => current.filter((item) => item.user_id !== userId))
          }
        />
      ) : null}

      <fieldset className={styles.fieldset}>
        <legend className={styles.label}>Tags</legend>
        {tagsQuery.isPending ? (
          <p className={styles.status}>Cargando tags…</p>
        ) : (
          <div className={styles.tags}>
            {allTags.map((tag) => (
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
        <div className={styles.topicAdd}>
          <input
            className={styles.input}
            value={newTag}
            onChange={(event) => setNewTag(event.target.value)}
            placeholder="Crear tag…"
            aria-label="Crear tag nuevo"
            maxLength={80}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addTag()
              }
            }}
          />
          <Button variant="secondary" size="sm" onClick={addTag}>
            Agregar tag
          </Button>
        </div>
        {tagError ? (
          <p className={styles.formError} role="alert">
            {tagError}
          </p>
        ) : null}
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
          <div className={styles.field}>
            <label className={styles.label} htmlFor="editor-topic-excerpt">
              Extracto del tema · {activeTopic.title || '(sin título)'}
            </label>
            <textarea
              id="editor-topic-excerpt"
              className={styles.excerpt}
              value={activeTopic.excerpt}
              onChange={(event) => updateTopic(activeTopic.key, { excerpt: event.target.value })}
              rows={2}
              placeholder="Resumen corto del tema (sale en el temario)"
            />
          </div>

          <h2 className={styles.zoneTitle}>Secciones del tema</h2>
          <div className={styles.sectionAddRow}>
            <CardMenu
              label="Agregar sección"
              triggerLabel="+ Agregar sección"
              triggerDisabled={pending}
              items={[
                { id: 'TEXT', label: 'Texto' },
                { id: 'IMAGE', label: 'Imagen' },
                { id: 'VIDEO', label: 'Video' },
                { id: 'PDF', label: 'PDF' },
                { id: 'QUIZ', label: 'Quiz' },
                { id: 'CAROUSEL', label: 'Carrusel de imágenes' },
                { id: 'FLASHCARD', label: 'Flashcards' },
                { id: 'EXAM', label: 'Examen' },
              ]}
              onSelect={(id) => addSection(activeTopic.key, id as SectionKind)}
            />
            {activeTopic.sections.length === 0 && hasLegacyContent(activeTopic) ? (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => convertToSections(activeTopic.key)}
              >
                Convertir contenido a secciones
              </Button>
            ) : null}
          </div>
          {activeTopic.sections.length === 0 ? (
            <p className={styles.status}>
              Aún no hay secciones. Agrega la primera con «+ Agregar sección»: texto, imagen,
              video, PDF, quiz, carrusel, flashcards o examen.
            </p>
          ) : null}
          {activeTopic.sections.length > 0 ? (
            <ul className={styles.topicList}>
              {activeTopic.sections.map((section, sectionIndex) => (
                <li key={section.key} className={styles.sectionCard}>
                  <div className={styles.sectionHead}>
                    <span className={styles.topicNumber}>
                      {String(sectionIndex + 1).padStart(2, '0')}
                    </span>
                    <span className={styles.sectionTitle}>
                      {section.title.trim()
                        ? `${section.title.trim()} · ${SECTION_LABELS[section.kind]}`
                        : SECTION_LABELS[section.kind]}
                    </span>
                    <div className={styles.topicActions}>
                      <button
                        type="button"
                        className={styles.mini}
                        onClick={() => moveSection(activeTopic.key, section.key, -1)}
                        disabled={sectionIndex === 0}
                        title="Subir"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        className={styles.mini}
                        onClick={() => moveSection(activeTopic.key, section.key, 1)}
                        disabled={sectionIndex === activeTopic.sections.length - 1}
                        title="Bajar"
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        className={styles.miniDanger}
                        onClick={() => removeSection(activeTopic.key, section.key)}
                        title="Quitar sección"
                      >
                        ✕
                      </button>
                    </div>
                  </div>

                  <div className={styles.field}>
                    <label className={styles.label} htmlFor={`sec-title-${section.key}`}>
                      Título de la sección (opcional)
                    </label>
                    <input
                      id={`sec-title-${section.key}`}
                      className={styles.input}
                      value={section.title}
                      onChange={(event) =>
                        patchSection(activeTopic.key, section.key, {
                          title: event.target.value,
                        })
                      }
                      placeholder="Se verá en el índice del tema"
                    />
                  </div>

                  {section.kind === 'TEXT' ? (
                    <div className={styles.field}>
                      <MarkdownEditor
                        id={`sec-md-${section.key}`}
                        label="Texto en Markdown"
                        value={section.markdown}
                        onChange={(value) =>
                          patchSection(activeTopic.key, section.key, {
                            markdown: value,
                          })
                        }
                        variant="split"
                        rows={8}
                      />
                    </div>
                  ) : null}

                  {section.kind === 'IMAGE' ? (
                    <>
                      <div className={styles.field}>
                        <span className={styles.label}>Imagen</span>
                        <div className={styles.uploadRow}>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={uploadingKey === `${activeTopic.key}:${section.key}`}
                            onClick={() =>
                              pickImage({
                                kind: 'section',
                                topicKey: activeTopic.key,
                                sectionKey: section.key,
                              })
                            }
                          >
                            {uploadingKey === `${activeTopic.key}:${section.key}`
                              ? 'Subiendo…'
                              : section.url
                                ? 'Cambiar imagen'
                                : 'Subir imagen'}
                          </Button>
                        </div>
                      </div>
                      {section.url ? (
                        <img
                          className={styles.sectionImage}
                          src={section.url}
                          alt={section.caption || 'Imagen de la sección'}
                        />
                      ) : null}
                      <div className={styles.field}>
                        <label className={styles.label} htmlFor={`sec-cap-${section.key}`}>
                          Descripción (opcional)
                        </label>
                        <input
                          id={`sec-cap-${section.key}`}
                          className={styles.input}
                          value={section.caption}
                          onChange={(event) =>
                            patchSection(activeTopic.key, section.key, {
                              caption: event.target.value,
                            })
                          }
                          placeholder="Pie de imagen"
                        />
                      </div>
                    </>
                  ) : null}

                  {section.kind === 'CAROUSEL' ? (
                    <div className={styles.field}>
                      <span className={styles.label}>
                        Imágenes ({section.slides.length}/{CAROUSEL_MAX_SLIDES})
                      </span>
                      {section.slides.length > 0 ? (
                        <ul className={styles.carouselList}>
                          {section.slides.map((slide, slideIndex) => (
                            <li key={slide.key} className={styles.carouselRow}>
                              {slide.url ? (
                                <img
                                  className={styles.carouselThumb}
                                  src={slide.url}
                                  alt={slide.caption || `Imagen ${slideIndex + 1}`}
                                />
                              ) : (
                                <span
                                  className={`${styles.carouselThumb} ${styles.carouselThumbEmpty}`}
                                  aria-hidden="true"
                                />
                              )}
                              <input
                                className={styles.input}
                                value={slide.caption}
                                onChange={(event) =>
                                  patchSection(activeTopic.key, section.key, {
                                    slides: section.slides.map((item) =>
                                      item.key === slide.key
                                        ? { ...item, caption: event.target.value }
                                        : item,
                                    ),
                                  })
                                }
                                placeholder="Descripción (opcional)"
                                aria-label={`Descripción de la imagen ${slideIndex + 1}`}
                              />
                              <div className={styles.topicActions}>
                                <button
                                  type="button"
                                  className={styles.mini}
                                  disabled={slideIndex === 0}
                                  onClick={() =>
                                    patchSection(activeTopic.key, section.key, {
                                      slides: section.slides.map((item, index) => {
                                        if (index === slideIndex) {
                                          return section.slides[slideIndex - 1]
                                        }
                                        if (index === slideIndex - 1) {
                                          return section.slides[slideIndex]
                                        }
                                        return item
                                      }),
                                    })
                                  }
                                  title="Subir"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  className={styles.mini}
                                  disabled={slideIndex === section.slides.length - 1}
                                  onClick={() =>
                                    patchSection(activeTopic.key, section.key, {
                                      slides: section.slides.map((item, index) => {
                                        if (index === slideIndex) {
                                          return section.slides[slideIndex + 1]
                                        }
                                        if (index === slideIndex + 1) {
                                          return section.slides[slideIndex]
                                        }
                                        return item
                                      }),
                                    })
                                  }
                                  title="Bajar"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  className={styles.miniDanger}
                                  onClick={() =>
                                    patchSection(activeTopic.key, section.key, {
                                      slides: section.slides.filter(
                                        (item) => item.key !== slide.key,
                                      ),
                                    })
                                  }
                                  title="Quitar imagen"
                                >
                                  ✕
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className={styles.status}>Aún no hay imágenes en el carrusel.</p>
                      )}
                      <div className={styles.uploadRow}>
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={
                            section.slides.length >= CAROUSEL_MAX_SLIDES ||
                            (uploadingKey?.startsWith(`${activeTopic.key}:${section.key}:`) ??
                              false)
                          }
                          onClick={() => {
                            const slide: DraftSlide = {
                              key: nextSectionKey(),
                              url: '',
                              caption: '',
                            }
                            patchSection(activeTopic.key, section.key, {
                              slides: [...section.slides, slide],
                            })
                            pickImage({
                              kind: 'carousel-slide',
                              topicKey: activeTopic.key,
                              sectionKey: section.key,
                              slideKey: slide.key,
                            })
                          }}
                        >
                          {uploadingKey?.startsWith(`${activeTopic.key}:${section.key}:`)
                            ? 'Subiendo…'
                            : '+ Agregar imagen'}
                        </Button>
                        {section.slides.length >= CAROUSEL_MAX_SLIDES ? (
                          <p className={styles.status}>Máximo {CAROUSEL_MAX_SLIDES} imágenes.</p>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {section.kind === 'VIDEO' ? (
                    <div className={styles.field}>
                      <label className={styles.label} htmlFor={`sec-video-${section.key}`}>
                        URL del video
                      </label>
                      <input
                        id={`sec-video-${section.key}`}
                        className={styles.input}
                        value={section.url}
                        onChange={(event) =>
                          patchSection(activeTopic.key, section.key, {
                            url: event.target.value,
                          })
                        }
                        placeholder="https://www.youtube.com/watch?v=…"
                      />
                      <p className={styles.status}>Solo YouTube por ahora.</p>
                    </div>
                  ) : null}

                  {section.kind === 'PDF' ? (
                    <>
                      <div className={styles.field}>
                        <span className={styles.label}>Archivo PDF</span>
                        {section.url ? (
                          <p className={styles.status}>
                            <a href={section.url} target="_blank" rel="noreferrer">
                              Ver PDF actual
                            </a>
                          </p>
                        ) : null}
                        <label className={styles.uploadButton}>
                          {section.url ? 'Reemplazar PDF' : 'Subir PDF'}
                          <input
                            type="file"
                            accept="application/pdf"
                            className={styles.hiddenInput}
                            disabled={uploadingKey === `${activeTopic.key}:${section.key}`}
                            onChange={(event) => {
                              const file = event.target.files?.[0]
                              event.target.value = ''
                              void uploadSectionPdf(activeTopic.key, section.key, file)
                            }}
                          />
                        </label>
                      </div>
                    </>
                  ) : null}

                  {section.kind === 'QUIZ' ? (
                    <div className={styles.field}>
                      <span className={styles.label}>Preguntas</span>
                      <QuestionsField
                        questions={section.questions}
                        max={10}
                        onPatchQuestion={(questionKey, patch) =>
                          patchQuestion(activeTopic.key, section.key, questionKey, patch)
                        }
                        onPatchOption={(questionKey, optionIndex, value) =>
                          patchOption(
                            activeTopic.key,
                            section.key,
                            questionKey,
                            optionIndex,
                            value,
                          )
                        }
                        onAddOption={(questionKey) =>
                          addOption(activeTopic.key, section.key, questionKey)
                        }
                        onRemoveOption={(questionKey, optionIndex) =>
                          removeOption(
                            activeTopic.key,
                            section.key,
                            questionKey,
                            optionIndex,
                          )
                        }
                        onAddQuestion={() => addQuestion(activeTopic.key, section.key, 10)}
                        onRemoveQuestion={(questionKey) =>
                          removeQuestion(activeTopic.key, section.key, questionKey)
                        }
                      />
                    </div>
                  ) : null}

                  {section.kind === 'EXAM' ? (
                    <>
                      <div className={styles.field}>
                        <span className={styles.label}>Preguntas</span>
                        <QuestionsField
                          questions={section.questions}
                          max={30}
                          onPatchQuestion={(questionKey, patch) =>
                            patchQuestion(activeTopic.key, section.key, questionKey, patch)
                          }
                          onPatchOption={(questionKey, optionIndex, value) =>
                            patchOption(
                              activeTopic.key,
                              section.key,
                              questionKey,
                              optionIndex,
                              value,
                            )
                          }
                          onAddOption={(questionKey) =>
                            addOption(activeTopic.key, section.key, questionKey)
                          }
                          onRemoveOption={(questionKey, optionIndex) =>
                            removeOption(
                              activeTopic.key,
                              section.key,
                              questionKey,
                              optionIndex,
                            )
                          }
                          onAddQuestion={() => addQuestion(activeTopic.key, section.key, 30)}
                          onRemoveQuestion={(questionKey) =>
                            removeQuestion(activeTopic.key, section.key, questionKey)
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <span className={styles.label}>Configuración del examen</span>
                        <div className={styles.configRow}>
                          <label className={styles.inlineLabel}>
                            Umbral de aprobado
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={section.examPass}
                              onChange={(event) => {
                                const next = Number(event.target.value)
                                patchSection(activeTopic.key, section.key, {
                                  examPass: Number.isFinite(next)
                                    ? Math.max(0, Math.min(100, Math.round(next)))
                                    : 0,
                                })
                              }}
                            />
                            %
                          </label>
                          <label className={styles.inlineLabel}>
                            <input
                              type="checkbox"
                              checked={section.examShuffle}
                              onChange={(event) =>
                                patchSection(activeTopic.key, section.key, {
                                  examShuffle: event.target.checked,
                                })
                              }
                            />
                            Mezclar preguntas
                          </label>
                        </div>
                      </div>
                    </>
                  ) : null}

                  {section.kind === 'FLASHCARD' ? (
                    <div className={styles.field}>
                      <span className={styles.label}>Tarjetas</span>
                      {section.cards.map((card, cardIndex) => (
                        <div key={card.key} className={styles.quizItem}>
                          <MarkdownEditor
                            id={`sec-card-f-${card.key}`}
                            label={`Frente ${cardIndex + 1}`}
                            value={card.front}
                            onChange={(value) =>
                              patchCard(activeTopic.key, section.key, card.key, {
                                front: value,
                              })
                            }
                            placeholder="Concepto, pregunta o término"
                            variant="compact"
                            rows={2}
                            action={
                              section.cards.length > 1 ? (
                                <button
                                  type="button"
                                  className={styles.miniDanger}
                                  onClick={() =>
                                    removeCard(activeTopic.key, section.key, card.key)
                                  }
                                >
                                  Quitar
                                </button>
                              ) : null
                            }
                          />
                          <MarkdownEditor
                            id={`sec-card-b-${card.key}`}
                            label={`Reverso ${cardIndex + 1}`}
                            value={card.back}
                            onChange={(value) =>
                              patchCard(activeTopic.key, section.key, card.key, {
                                back: value,
                              })
                            }
                            placeholder="Definición, respuesta o nota"
                            variant="compact"
                            rows={2}
                            showCount={false}
                          />
                        </div>
                      ))}
                      {section.cards.length < 50 ? (
                        <div className={styles.topicActions}>
                          <button
                            type="button"
                            className={styles.mini}
                            onClick={() => addCard(activeTopic.key, section.key)}
                          >
                            + Tarjeta
                          </button>
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          {activeTopic.sections.length === 0 && hasLegacyContent(activeTopic) ? (
            <>
              <h2 className={styles.zoneTitle}>Contenido anterior</h2>
              <div className={styles.field}>
                <MarkdownEditor
                  id="editor-content"
                  label={`Markdown · ${activeTopic.title || '(sin título)'}`}
                  value={content}
                  onChange={setContent}
                  variant="split"
                />
              </div>
            </>
          ) : null}
        </>
      ) : null}

      {!activeTopic ? (
        <div className={styles.field}>
          <MarkdownEditor
            id="editor-content"
            label="Markdown · Intro del curso"
            value={content}
            onChange={setContent}
            variant="split"
          />
        </div>
      ) : null}

      <div className={styles.actions}>
        <Button variant="primary" onClick={handleSave} disabled={pending || !dirty}>
          {pending ? 'Guardando…' : 'Guardar'}
        </Button>
        <Button variant="secondary" onClick={handleCancel} disabled={pending}>
          Cancelar
        </Button>
        {!isNew && (
          <Button variant="secondary" onClick={handleDelete} disabled={pending}>
            Eliminar curso
          </Button>
        )}
      </div>

      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/svg+xml"
        className={styles.hiddenInput}
        onChange={handleImageFileChange}
      />

      <PhotoEditorDialog
        open={imagePick !== null}
        previewUrl={imagePick?.previewUrl ?? null}
        mimeType={imagePick?.file.type ?? null}
        onClose={closeImagePick}
        onCropped={handleImageCropped}
        aspect={16 / 9}
        outputWidth={1280}
        title={imagePick?.target.kind === 'cover' ? 'Editar portada' : 'Editar imagen'}
        saveLabel={imagePick?.target.kind === 'cover' ? 'Guardar portada' : 'Guardar imagen'}
        fileBaseName={imagePick?.target.kind === 'cover' ? 'portada' : 'imagen'}
      />

      <div className={styles.noticeStack}>
        {formError ? (
          <div className={`${styles.notice} ${styles.noticeError}`} role="alert">
            <span>{formError}</span>
            <button
              type="button"
              className={styles.noticeClose}
              aria-label="Cerrar aviso"
              onClick={() => setFormError(null)}
            >
              ×
            </button>
          </div>
        ) : null}
        {formOk ? (
          <div className={`${styles.notice} ${styles.noticeOk}`} role="status">
            <span>{formOk}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
