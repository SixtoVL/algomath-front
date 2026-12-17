import { Suspense, lazy, useState } from 'react'
import Button from '@/components/Button/Button'
import ConfirmDialog from '@/components/ConfirmDialog/ConfirmDialog'
import type { ExamAttempt } from '@/lib/progressApi'
import styles from './ExamPlayer.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

export interface ExamQuestion {
  q: string
  options: string[]
  answer: number
  explanation?: string
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E']

function buildOrder(count: number, shuffle: boolean): number[] {
  const order = Array.from({ length: count }, (_, index) => index)
  if (!shuffle) return order
  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1))
    const value = order[index]
    order[index] = order[swap]
    order[swap] = value
  }
  return order
}

function restoreAttempt(
  attempt: ExamAttempt | null | undefined,
  questions: ExamQuestion[],
): { answers: (number | null)[]; order: number[] } | null {
  if (!attempt || !Array.isArray(attempt.answers)) return null
  if (questions.length === 0 || attempt.answers.length !== questions.length) return null
  let order: number[]
  if (Array.isArray(attempt.order)) {
    if (attempt.order.length !== questions.length) return null
    if (new Set(attempt.order).size !== questions.length) return null
    if (!attempt.order.every((value) => Number.isInteger(value) && value < questions.length)) {
      return null
    }
    order = [...attempt.order]
  } else {
    order = questions.map((_, index) => index)
  }
  const answers: (number | null)[] = []
  for (const [index, value] of attempt.answers.entries()) {
    if (value === null) {
      answers.push(null)
      continue
    }
    if (!Number.isInteger(value) || value < 0 || value >= questions[index].options.length) {
      return null
    }
    answers.push(value)
  }
  return { answers, order }
}

export default function ExamPlayer({
  questions,
  passScore,
  shuffle,
  savedAttempt,
  onSave,
}: {
  questions: ExamQuestion[]
  passScore: number
  shuffle: boolean
  savedAttempt?: ExamAttempt | null
  onSave?: (answers: (number | null)[], order: number[]) => void
}) {
  const restored = restoreAttempt(savedAttempt, questions)
  const [order, setOrder] = useState<number[]>(
    () => restored?.order ?? buildOrder(questions.length, shuffle),
  )
  const [answers, setAnswers] = useState<(number | null)[]>(
    () => restored?.answers ?? questions.map(() => null),
  )
  const [marked, setMarked] = useState<boolean[]>(() => questions.map(() => false))
  const [current, setCurrent] = useState(0)
  const [phase, setPhase] = useState<'exam' | 'result' | 'review'>(
    restored ? 'result' : 'exam',
  )
  const [confirmOpen, setConfirmOpen] = useState(false)

  const originalIndex = order[current]
  const question = questions[originalIndex]
  const reviewing = phase === 'review'
  const isLast = current === order.length - 1
  const answeredCount = answers.filter((value) => value !== null).length
  const markedCount = marked.filter(Boolean).length
  const correct = questions.reduce(
    (total, item, index) => total + (answers[index] === item.answer ? 1 : 0),
    0,
  )
  const percent = questions.length > 0 ? Math.round((correct / questions.length) * 100) : 0
  const approved = percent >= passScore
  const pending = questions.length - answeredCount
  const picked = answers[originalIndex]
  const isCorrect = picked === question.answer

  function choose(optionIndex: number) {
    if (reviewing) return
    setAnswers((values) =>
      values.map((value, index) => (index === originalIndex ? optionIndex : value)),
    )
  }

  function toggleMark() {
    if (reviewing) return
    setMarked((values) =>
      values.map((value, index) => (index === originalIndex ? !value : value)),
    )
  }

  function submit() {
    setConfirmOpen(false)
    setCurrent(0)
    setPhase('result')
    onSave?.(answers, order)
  }

  function startReview(index: number) {
    setCurrent(index)
    setPhase('review')
  }

  function reset() {
    setOrder(buildOrder(questions.length, shuffle))
    setAnswers(questions.map(() => null))
    setMarked(questions.map(() => false))
    setCurrent(0)
    setPhase('exam')
  }

  return (
    <div className={styles.exam}>
      <div className={styles.progressRow}>
        <div className={styles.progressTrack} aria-hidden="true">
          <div
            className={styles.progressFill}
            style={{
              width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%`,
            }}
          />
        </div>
        <span className={styles.progressLabel}>
          {answeredCount} de {questions.length}
          {markedCount > 0 ? ` · ${markedCount} marcada${markedCount === 1 ? '' : 's'}` : ''}
        </span>
      </div>

      {phase === 'result' ? (
        <div className={styles.resultScreen} role="status">
          <span className={approved ? styles.badgeOk : styles.badgeBad}>
            {approved ? 'Aprobado' : 'Reprobado'}
          </span>
          <span className={styles.scoreText}>
            {correct} de {questions.length} correctas · {percent}%
          </span>
          <span className={styles.passText}>Umbral de aprobado: {passScore}%</span>
          <div className={styles.breakdown} aria-label="Desglose de respuestas">
            {order.map((index, position) => (
              <button
                key={index}
                type="button"
                className={
                  answers[index] === questions[index].answer
                    ? styles.markRight
                    : styles.markWrong
                }
                onClick={() => startReview(position)}
                aria-label={`Pregunta ${position + 1}: ${
                  answers[index] === questions[index].answer ? 'correcta' : 'incorrecta'
                }. Repasar`}
              >
                {answers[index] === questions[index].answer ? '✓' : '✕'}
              </button>
            ))}
          </div>
          <div className={styles.resultActions}>
            <Button variant="secondary" size="sm" onClick={() => startReview(0)}>
              Repasar respuestas
            </Button>
            <Button variant="primary" size="sm" onClick={reset}>
              Reintentar
            </Button>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.item}>
            <div className={styles.question}>
              <span className={styles.questionNumber}>{current + 1}.</span>
              <div className={styles.questionBody}>
                <Suspense fallback={<span>{question.q}</span>}>
                  <MarkdownPreview content={question.q} />
                </Suspense>
              </div>
            </div>
            <div className={styles.options} role="radiogroup" aria-label={question.q}>
              {question.options.map((option, optionIndex) => {
                const chosen = picked === optionIndex
                const revealed = reviewing && optionIndex === question.answer
                const missed = reviewing && chosen && !isCorrect
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    role="radio"
                    aria-checked={chosen}
                    disabled={reviewing}
                    className={`${styles.option} ${chosen && !reviewing ? styles.picked : ''} ${
                      revealed ? styles.correct : ''
                    } ${missed ? styles.wrong : ''}`}
                    onClick={() => choose(optionIndex)}
                  >
                    <span className={styles.optionLetter}>
                      {OPTION_LETTERS[optionIndex]}
                    </span>
                    <div className={styles.optionText}>
                      <Suspense fallback={<span>{option}</span>}>
                        <MarkdownPreview content={option} />
                      </Suspense>
                    </div>
                    {revealed ? (
                      <span className={styles.optionMark} aria-hidden="true">
                        ✓
                      </span>
                    ) : null}
                    {missed ? (
                      <span className={styles.optionMark} aria-hidden="true">
                        ✕
                      </span>
                    ) : null}
                  </button>
                )
              })}
            </div>
            {!reviewing ? (
              <div className={styles.markRow}>
                <button
                  type="button"
                  className={`${styles.markBtn} ${marked[originalIndex] ? styles.markBtnOn : ''}`}
                  onClick={toggleMark}
                >
                  {marked[originalIndex] ? '✓ Marcada para revisar' : 'Marcar para revisar'}
                </button>
              </div>
            ) : null}
            {reviewing ? (
              <div
                className={`${styles.result} ${isCorrect ? styles.good : styles.bad}`}
                role="status"
              >
                <p className={styles.resultTitle}>
                  {isCorrect ? '¡Correcto!' : 'Incorrecto.'}
                </p>
                {question.explanation ? (
                  <div className={styles.explanation}>
                    <Suspense fallback={<span>{question.explanation}</span>}>
                      <MarkdownPreview content={question.explanation} />
                    </Suspense>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className={styles.carouselNav}>
            <Button
              variant="secondary"
              size="sm"
              disabled={current === 0}
              onClick={() => setCurrent((index) => index - 1)}
            >
              ‹ Anterior
            </Button>
            <div className={styles.dots}>
              {order.map((index, position) => (
                <button
                  key={index}
                  type="button"
                  className={`${styles.dot} ${answers[index] !== null ? styles.dotDone : ''} ${
                    marked[index] ? styles.dotMark : ''
                  } ${position === current ? styles.dotOn : ''}`}
                  aria-label={`Ir a la pregunta ${position + 1}`}
                  aria-current={position === current ? 'true' : undefined}
                  onClick={() => setCurrent(position)}
                />
              ))}
            </div>
            {reviewing ? (
              isLast ? (
                <Button variant="primary" size="sm" onClick={() => setPhase('result')}>
                  Volver al resultado
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrent((index) => index + 1)}
                >
                  Siguiente ›
                </Button>
              )
            ) : isLast ? (
              <Button variant="primary" size="sm" onClick={() => setConfirmOpen(true)}>
                Enviar examen
              </Button>
            ) : (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setCurrent((index) => index + 1)}
              >
                Siguiente ›
              </Button>
            )}
          </div>
        </>
      )}

      <ConfirmDialog
        open={confirmOpen}
        title="Enviar examen"
        message={
          pending > 0
            ? `Tienes ${pending} pregunta${pending === 1 ? '' : 's'} sin responder. ¿Enviar el examen de todas formas?`
            : '¿Enviar el examen? No podrás cambiar tus respuestas.'
        }
        confirmLabel="Enviar"
        onConfirm={submit}
        onClose={() => setConfirmOpen(false)}
      />
    </div>
  )
}
