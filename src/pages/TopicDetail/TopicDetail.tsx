import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import CourseBody from '@/components/CourseBody/CourseBody'
import ExamPlayer from '@/components/ExamPlayer/ExamPlayer'
import type { ExamQuestion } from '@/components/ExamPlayer/ExamPlayer'
import FlashcardPlayer from '@/components/FlashcardPlayer/FlashcardPlayer'
import type { FlashcardCard } from '@/components/FlashcardPlayer/FlashcardPlayer'
import PdfViewer from '@/components/PdfViewer/PdfViewer'
import PrevNext from '@/components/PrevNext/PrevNext'
import QuizPlayer from '@/components/QuizPlayer/QuizPlayer'
import type { QuizPlayerQuestion } from '@/components/QuizPlayer/QuizPlayer'
import { ApiError } from '@/lib/api'
import { useSession } from '@/lib/auth'
import { getTopic } from '@/lib/coursesApi'
import type { ApiTopicSection } from '@/lib/coursesApi'
import {
  getCourseProgress,
  getSectionAnswers,
  saveSectionAnswers,
  setSectionCompleted,
  setTopicCompleted,
} from '@/lib/progressApi'
import type { ApiCourseProgress, ApiTopicProgress } from '@/lib/progressApi'
import { stripDuplicateHeading } from '@/lib/stripDuplicateHeading'
import { toYouTubeEmbed } from '@/lib/video'
import NotFound from '@/pages/NotFound/NotFound'
import styles from './TopicDetail.module.css'

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

const KIND_LABELS: Record<ApiTopicSection['kind'], string> = {
  TEXT: 'Texto',
  IMAGE: 'Imagen',
  VIDEO: 'Video',
  PDF: 'PDF',
  QUIZ: 'Quiz',
  CAROUSEL: 'Carrusel',
  FLASHCARD: 'Flashcards',
  EXAM: 'Examen',
}

interface CarouselSlideView {
  url: string
  caption: string
}

function ImageCarousel({ slides }: { slides: CarouselSlideView[] }) {
  const [current, setCurrent] = useState(0)
  const trackRef = useRef<HTMLDivElement>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  function handleScroll() {
    const track = trackRef.current
    if (!track || track.children.length === 0) return
    const center = track.scrollLeft + track.clientWidth / 2
    let best = 0
    let bestDistance = Number.POSITIVE_INFINITY
    for (let index = 0; index < track.children.length; index += 1) {
      const child = track.children[index] as HTMLElement
      const childCenter = child.offsetLeft + child.clientWidth / 2
      const distance = Math.abs(childCenter - center)
      if (distance < bestDistance) {
        bestDistance = distance
        best = index
      }
    }
    setCurrent(best)
  }

  function goTo(index: number) {
    const clamped = Math.max(0, Math.min(index, slides.length - 1))
    setCurrent(clamped)
    const track = trackRef.current
    const child = track?.children[clamped] as HTMLElement | undefined
    if (track && child) {
      track.scrollTo({
        left: child.offsetLeft - (track.clientWidth - child.clientWidth) / 2,
        behavior: 'smooth',
      })
    }
  }

  const caption = (slides[current]?.caption ?? '').trim()

  return (
    <figure className={styles.figure}>
      <div className={styles.carousel}>
        {slides.length > 1 ? (
          <button
            type="button"
            className={`${styles.carouselArrow} ${styles.carouselArrowPrev}`}
            onClick={() => goTo(current - 1)}
            disabled={current === 0}
            aria-label="Imagen anterior"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : null}
        <div ref={trackRef} className={styles.carouselTrack} onScroll={handleScroll}>
          {slides.map((slide, index) => (
            <div key={`${slide.url}-${index}`} className={styles.carouselSlide}>
              <img
                className={styles.media}
                src={slide.url}
                alt={slide.caption || `Imagen ${index + 1}`}
              />
            </div>
          ))}
        </div>
        {slides.length > 1 ? (
          <button
            type="button"
            className={`${styles.carouselArrow} ${styles.carouselArrowNext}`}
            onClick={() => goTo(current + 1)}
            disabled={current === slides.length - 1}
            aria-label="Imagen siguiente"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        ) : null}
        <button
          type="button"
          className={styles.carouselZoom}
          onClick={() => dialogRef.current?.showModal()}
          aria-label="Ver imagen en grande"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
      {slides.length > 1 ? (
        <div className={styles.carouselDots}>
          {slides.map((slide, index) => (
            <button
              key={`${slide.url}-dot-${index}`}
              type="button"
              className={index === current ? styles.carouselDotOn : styles.carouselDot}
              onClick={() => goTo(index)}
              aria-label={`Ir a la imagen ${index + 1}`}
              aria-current={index === current}
            />
          ))}
        </div>
      ) : null}
      {caption ? <figcaption className={styles.figcaption}>{caption}</figcaption> : null}
      <dialog
        ref={dialogRef}
        className={styles.lightbox}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            dialogRef.current?.close()
          }
        }}
      >
        <div className={styles.lightboxBody}>
          <img
            className={styles.lightboxImg}
            src={slides[current]?.url ?? ''}
            alt={slides[current]?.caption || 'Imagen ampliada'}
          />
          {caption ? <p className={styles.lightboxCaption}>{caption}</p> : null}
          <div className={styles.lightboxActions}>
            <Button variant="secondary" size="sm" onClick={() => dialogRef.current?.close()}>
              Cerrar
            </Button>
          </div>
        </div>
        {slides.length > 1 ? (
          <>
            <button
              type="button"
              className={`${styles.lightboxArrow} ${styles.lightboxArrowPrev}`}
              onClick={() => goTo(current - 1)}
              disabled={current === 0}
              aria-label="Imagen anterior"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M15 6l-6 6 6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
            <button
              type="button"
              className={`${styles.lightboxArrow} ${styles.lightboxArrowNext}`}
              onClick={() => goTo(current + 1)}
              disabled={current === slides.length - 1}
              aria-label="Imagen siguiente"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M9 6l6 6-6 6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </>
        ) : null}
      </dialog>
    </figure>
  )
}

function isBlankLegacy(contentHtml: string | undefined, hasPdf: boolean): boolean {
  if (hasPdf) return false
  if (!contentHtml) return true
  const text = contentHtml
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .trim()
  return text === ''
}

function recomputeProgress(
  previous: ApiCourseProgress,
  topicSlug: string,
  apply: (topic: ApiTopicProgress) => ApiTopicProgress,
): ApiCourseProgress {
  let totalUnits = 0
  let completedUnits = 0
  const topics = previous.topics.map((entry) => {
    const next = entry.slug === topicSlug ? apply(entry) : entry
    const units = next.totalSections === 0 ? 1 : next.totalSections
    const done =
      next.totalSections === 0
        ? next.completed
          ? 1
          : 0
        : next.completedSectionIds.length
    totalUnits += units
    completedUnits += done
    return {
      ...next,
      completedSections: next.completedSectionIds.length,
      completed:
        next.totalSections === 0
          ? next.completed
          : next.completedSectionIds.length >= next.totalSections,
      percent: Math.round((done / units) * 100),
    }
  })
  return {
    topics,
    totalUnits,
    completedUnits,
    percent: totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0,
  }
}

function TopicSection({
  section,
  annot,
  loggedIn,
}: {
  section: ApiTopicSection
  annot?: { courseSlug: string; topicSlug: string }
  loggedIn?: boolean
}) {
  const payload = section.payload as Record<string, unknown>
  const queryClient = useQueryClient()
  const attemptQuery = useQuery({
    queryKey: ['section-answers', section.id],
    queryFn: () => getSectionAnswers(section.id),
    enabled: section.kind === 'EXAM' && Boolean(loggedIn),
  })
  const saveAnswerMutation = useMutation({
    mutationFn: ({ answers, order }: { answers: (number | null)[]; order: number[] }) =>
      saveSectionAnswers(section.id, answers, order),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['section-answers', section.id] })
    },
  })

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

  if (section.kind === 'CAROUSEL') {
    const raw = Array.isArray(payload.images) ? payload.images : []
    const slides = (raw as { url?: unknown; caption?: unknown }[])
      .map((image) => ({
        url: typeof image.url === 'string' ? image.url.trim() : '',
        caption: typeof image.caption === 'string' ? image.caption.trim() : '',
      }))
      .filter((slide) => slide.url)
    if (slides.length === 0) return null
    return <ImageCarousel key={section.id} slides={slides} />
  }

  if (section.kind === 'VIDEO') {
    const url = asText(payload.url).trim()
    const embed = url ? toYouTubeEmbed(url) : null
    if (!embed) {
      return url ? (
        <p className={styles.videoFallback}>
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
    const title = (section.title ?? '').trim()
    return (
      <div className={styles.pdfWrap}>
        <PdfViewer
          key={url}
          url={url}
          title={title || 'Documento del tema'}
          annot={annot}
          loggedIn={loggedIn}
        />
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

  if (section.kind === 'EXAM') {
    const raw = Array.isArray(payload.questions) ? payload.questions : []
    const questions = (raw as ExamQuestion[]).filter(
      (question) =>
        typeof question?.q === 'string' &&
        Array.isArray(question.options) &&
        question.options.length >= 2 &&
        typeof question.answer === 'number' &&
        question.answer >= 0 &&
        question.answer < question.options.length,
    )
    if (questions.length === 0) return null
    const passScore =
      typeof payload.passScore === 'number' &&
      Number.isInteger(payload.passScore) &&
      payload.passScore >= 0 &&
      payload.passScore <= 100
        ? payload.passScore
        : 60
    const shuffle = payload.shuffle === true
    if (Boolean(loggedIn) && !attemptQuery.isError && attemptQuery.data === undefined) {
      return null
    }
    const savedAttempt = attemptQuery.data?.attempt ?? null
    return (
      <ExamPlayer
        key={section.id}
        questions={questions}
        passScore={passScore}
        shuffle={shuffle}
        savedAttempt={savedAttempt}
        onSave={
          loggedIn
            ? (answers, order) => saveAnswerMutation.mutate({ answers, order })
            : undefined
        }
      />
    )
  }

  if (section.kind === 'FLASHCARD') {
    const raw = Array.isArray(payload.cards) ? payload.cards : []
    const cards = (raw as FlashcardCard[])
      .map((card) => ({
        front: typeof card?.front === 'string' ? card.front.trim() : '',
        back: typeof card?.back === 'string' ? card.back.trim() : '',
      }))
      .filter((card) => card.front !== '' && card.back !== '')
    if (cards.length === 0) return null
    return <FlashcardPlayer key={section.id} cards={cards} />
  }

  return null
}

function TopicSkeleton() {
  return (
    <div className={styles.page}>
      <div className={styles.skeleton} role="status">
        <p className={styles.srOnly}>Cargando tema…</p>
        <div className={`${styles.skel} ${styles.skelCrumb}`} />
        <div className={`${styles.skel} ${styles.skelTitle}`} />
        <div className={`${styles.skel} ${styles.skelLine}`} />
        <div className={`${styles.skel} ${styles.skelLine}`} />
        <div className={`${styles.skel} ${styles.skelBlock}`} />
      </div>
    </div>
  )
}

export default function TopicDetail() {
  const { slug = '', topicSlug = '' } = useParams()
  const queryClient = useQueryClient()
  const session = useSession()
  const loggedIn = Boolean(session.data?.user)
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null)

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug, topicSlug])

  const topicQuery = useQuery({
    queryKey: ['topic', slug, topicSlug],
    queryFn: () => getTopic(slug, topicSlug),
    retry: false,
  })

  const progressQuery = useQuery({
    queryKey: ['course-progress', slug],
    queryFn: () => getCourseProgress(slug),
    enabled: loggedIn && slug !== '',
  })

  const progressKey = ['course-progress', slug]

  const sectionMutation = useMutation({
    mutationFn: ({ sectionId, completed }: { sectionId: number; completed: boolean }) =>
      setSectionCompleted(sectionId, completed),
    onMutate: async ({ sectionId, completed }) => {
      await queryClient.cancelQueries({ queryKey: progressKey })
      const previous = queryClient.getQueryData<ApiCourseProgress>(progressKey)
      if (previous) {
        queryClient.setQueryData<ApiCourseProgress>(
          progressKey,
          recomputeProgress(previous, topicSlug, (topic) => ({
            ...topic,
            completedSectionIds: completed
              ? [...topic.completedSectionIds, sectionId]
              : topic.completedSectionIds.filter((id) => id !== sectionId),
          })),
        )
      }
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<ApiCourseProgress>(progressKey, context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: progressKey })
      void queryClient.invalidateQueries({ queryKey: ['progress-summary'] })
    },
  })

  const topicMutation = useMutation({
    mutationFn: ({ topicId, completed }: { topicId: number; completed: boolean }) =>
      setTopicCompleted(topicId, completed),
    onMutate: async ({ completed }) => {
      await queryClient.cancelQueries({ queryKey: progressKey })
      const previous = queryClient.getQueryData<ApiCourseProgress>(progressKey)
      if (previous) {
        queryClient.setQueryData<ApiCourseProgress>(
          progressKey,
          recomputeProgress(previous, topicSlug, (topic) => ({ ...topic, completed })),
        )
      }
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) {
        queryClient.setQueryData<ApiCourseProgress>(progressKey, context.previous)
      }
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: progressKey })
      void queryClient.invalidateQueries({ queryKey: ['progress-summary'] })
    },
  })

  const topicData = topicQuery.data
  const sections = useMemo(() => topicData?.topic.sections ?? [], [topicData])

  useEffect(() => {
    if (sections.length === 0) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = Number(entry.target.id.replace('section-', ''))
            if (Number.isInteger(id)) setActiveSectionId(id)
          }
        }
      },
      { rootMargin: '-20% 0px -60% 0px', threshold: 0 },
    )
    for (const section of sections) {
      const node = document.getElementById(`section-${section.id}`)
      if (node) observer.observe(node)
    }
    return () => observer.disconnect()
  }, [sections])

  if (topicQuery.isPending) {
    return <TopicSkeleton />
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
          <Button to="/login">Ir a login</Button>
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
        <Button variant="secondary" onClick={() => topicQuery.refetch()}>
          Reintentar
        </Button>
      </div>
    )
  }

  const { course, topic, prev, next } = topicQuery.data
  const hasPdf = Boolean(topic.pdf_url)
  const blank = isBlankLegacy(topic.content_html, hasPdf)
  const topicProgress = progressQuery.data?.topics.find((entry) => entry.slug === topicSlug)
  const completedIds = new Set(topicProgress?.completedSectionIds ?? [])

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
            {loggedIn && topicProgress && sections.length === 0 && !blank ? (
              <label className={styles.topicCheck}>
                <input
                  type="checkbox"
                  checked={topicProgress.completed}
                  onChange={(event) =>
                    topicMutation.mutate({
                      topicId: topicProgress.topicId,
                      completed: event.target.checked,
                    })
                  }
                />
                Marcar tema como completado
              </label>
            ) : null}
          </header>

          {sections.length > 0 ? (
            <div className={styles.sections}>
              {sections.map((section, index) => (
                <article
                  key={section.id}
                  id={`section-${section.id}`}
                  className={styles.sectionCard}
                >
                  <header className={styles.sectionHead}>
                    <span className={styles.sectionNumber}>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    {section.title ? (
                      <span className={styles.sectionTitle}>{section.title}</span>
                    ) : null}
                    <span className={styles.sectionKind}>{KIND_LABELS[section.kind]}</span>
                    {loggedIn && topicProgress ? (
                      <label className={styles.sectionCheck}>
                        <input
                          type="checkbox"
                          checked={completedIds.has(section.id)}
                          onChange={(event) =>
                            sectionMutation.mutate({
                              sectionId: section.id,
                              completed: event.target.checked,
                            })
                          }
                        />
                        Completada
                      </label>
                    ) : null}
                  </header>
                  <div className={styles.sectionBody}>
                    <TopicSection
                      section={section}
                      annot={{ courseSlug: course.slug, topicSlug }}
                      loggedIn={loggedIn}
                    />
                  </div>
                </article>
              ))}
            </div>
          ) : blank ? (
            <div className={styles.empty} role="status">
              <p className={styles.emptyTitle}>Sin contenido</p>
              <p className={styles.emptyText}>No hay contenido en este momento.</p>
            </div>
          ) : hasPdf && topic.pdf_url ? (
            <div className={styles.pdfWrap}>
              <PdfViewer
                key={topic.pdf_url}
                url={topic.pdf_url}
                title={topic.title}
                annot={{ courseSlug: course.slug, topicSlug }}
                loggedIn={loggedIn}
              />
            </div>
          ) : (
            <CourseBody html={stripDuplicateHeading(topic.content_html ?? '', topic.title)} />
          )}
        </div>

        <div className={styles.side}>
          {sections.length > 0 ? (
            <nav className={styles.toc} aria-label="Secciones del tema">
              <p className={styles.tocTitle}>En este tema</p>
              {loggedIn && topicProgress ? (
                <p className={styles.tocCount}>
                  {topicProgress.completedSections} de {topicProgress.totalSections} completadas
                </p>
              ) : null}
              <ul className={styles.tocList}>
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#section-${section.id}`}
                      className={`${styles.tocItem} ${
                        activeSectionId === section.id ? styles.tocItemOn : ''
                      }`}
                    >
                      <span className={styles.tocNumber}>
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <span className={styles.tocLabel}>
                        {section.title || KIND_LABELS[section.kind]}
                      </span>
                      {completedIds.has(section.id) ? (
                        <span className={styles.tocCheck} aria-label="Completada">
                          ✓
                        </span>
                      ) : null}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ) : null}
          <div className={styles.sideNav}>
            <PrevNext
              prev={prev}
              next={next}
              basePath={`/cursos/${course.slug}`}
              compact
            />
          </div>
        </div>
      </div>

      {prev || next ? (
        <div className={styles.mobileNav}>
          <PrevNext
            prev={prev}
            next={next}
            basePath={`/cursos/${course.slug}`}
            compact
          />
        </div>
      ) : null}
    </div>
  )
}
