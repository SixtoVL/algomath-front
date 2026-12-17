import { Suspense, lazy, useState } from 'react'
import Button from '@/components/Button/Button'
import styles from './QuizPlayer.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

export interface QuizPlayerQuestion {
  q: string
  options: string[]
  answer: number
  explanation?: string
}

const OPTION_LETTERS = ['A', 'B', 'C', 'D', 'E']

export default function QuizPlayer({ questions }: { questions: QuizPlayerQuestion[] }) {
  const [selected, setSelected] = useState<(number | null)[]>(
    questions.map(() => null),
  )
  const [checked, setChecked] = useState<boolean[]>(questions.map(() => false))
  const [current, setCurrent] = useState(0)
  const [finished, setFinished] = useState(false)

  function choose(index: number, option: number) {
    if (checked[index]) return
    setSelected((values) => values.map((value, i) => (i === index ? option : value)))
  }

  function check(index: number) {
    if (selected[index] === null || checked[index]) return
    setChecked((values) => values.map((value, i) => (i === index ? true : value)))
  }

  function reset() {
    setSelected(questions.map(() => null))
    setChecked(questions.map(() => false))
    setCurrent(0)
    setFinished(false)
  }

  const correct = questions.filter(
    (question, index) => checked[index] && selected[index] === question.answer,
  ).length
  const done = checked.every(Boolean)
  const answered = checked.filter(Boolean).length
  const question = questions[current]
  const isChecked = checked[current]
  const isCorrect = isChecked && selected[current] === question.answer
  const isLast = current === questions.length - 1

  return (
    <div className={styles.quiz}>
      <div className={styles.progressRow}>
        <div className={styles.progressTrack} aria-hidden="true">
          <div
            className={styles.progressFill}
            style={{ width: `${(answered / questions.length) * 100}%` }}
          />
        </div>
        <span className={styles.progressLabel}>
          {answered} de {questions.length}
        </span>
      </div>

      {finished ? (
        <div className={styles.resultScreen} role="status">
          <span className={styles.scoreBadge}>
            {correct} / {questions.length}
          </span>
          <span className={styles.scoreText}>
            {correct === questions.length
              ? '¡Perfecto!'
              : `${correct} de ${questions.length} correctas`}
          </span>
          <div className={styles.resultActions}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setFinished(false)
                setCurrent(0)
              }}
            >
              Repasar preguntas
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
                const picked = selected[current] === optionIndex
                const revealed = isChecked && optionIndex === question.answer
                const missed = isChecked && picked && !isCorrect
                return (
                  <button
                    key={optionIndex}
                    type="button"
                    role="radio"
                    aria-checked={picked}
                    disabled={isChecked}
                    className={`${styles.option} ${picked ? styles.picked : ''} ${
                      revealed ? styles.correct : ''
                    } ${missed ? styles.wrong : ''}`}
                    onClick={() => choose(current, optionIndex)}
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
            {!isChecked ? (
              <Button
                variant="primary"
                size="sm"
                disabled={selected[current] === null}
                onClick={() => check(current)}
              >
                Comprobar
              </Button>
            ) : (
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
            )}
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
              {questions.map((_, index) => (
                <button
                  key={index}
                  type="button"
                  className={`${styles.dot} ${checked[index] ? styles.dotDone : ''} ${
                    index === current ? styles.dotOn : ''
                  }`}
                  aria-label={`Ir a la pregunta ${index + 1}`}
                  aria-current={index === current ? 'true' : undefined}
                  onClick={() => setCurrent(index)}
                />
              ))}
            </div>
            {isLast ? (
              <Button
                variant="primary"
                size="sm"
                disabled={!done}
                title={
                  done ? undefined : 'Comprueba todas las preguntas para ver el resultado'
                }
                onClick={() => setFinished(true)}
              >
                Ver resultado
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
    </div>
  )
}
