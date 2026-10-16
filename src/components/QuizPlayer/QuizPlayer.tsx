import { useState } from 'react'
import styles from './QuizPlayer.module.css'

export interface QuizPlayerQuestion {
  q: string
  options: string[]
  answer: number
  explanation?: string
}

export default function QuizPlayer({ questions }: { questions: QuizPlayerQuestion[] }) {
  const [selected, setSelected] = useState<(number | null)[]>(
    questions.map(() => null),
  )
  const [checked, setChecked] = useState<boolean[]>(questions.map(() => false))

  function choose(index: number, option: number) {
    if (checked[index]) return
    setSelected((current) => current.map((value, i) => (i === index ? option : value)))
  }

  function check(index: number) {
    if (selected[index] === null || checked[index]) return
    setChecked((current) => current.map((value, i) => (i === index ? true : value)))
  }

  function reset() {
    setSelected(questions.map(() => null))
    setChecked(questions.map(() => false))
  }

  const correct = questions.filter(
    (question, index) => checked[index] && selected[index] === question.answer,
  ).length
  const done = checked.every(Boolean)

  return (
    <div className={styles.quiz}>
      <ol className={styles.list}>
        {questions.map((question, index) => {
          const isChecked = checked[index]
          const isCorrect = isChecked && selected[index] === question.answer
          return (
            <li key={index} className={styles.item}>
              <p className={styles.question}>{question.q}</p>
              <div className={styles.options} role="radiogroup" aria-label={question.q}>
                {question.options.map((option, optionIndex) => {
                  const picked = selected[index] === optionIndex
                  const revealed = isChecked && optionIndex === question.answer
                  return (
                    <button
                      key={optionIndex}
                      type="button"
                      role="radio"
                      aria-checked={picked}
                      disabled={isChecked}
                      className={`${styles.option} ${picked ? styles.picked : ''} ${
                        revealed ? styles.correct : ''
                      } ${isChecked && picked && !isCorrect ? styles.wrong : ''}`}
                      onClick={() => choose(index, optionIndex)}
                    >
                      {option}
                    </button>
                  )
                })}
              </div>
              {!isChecked ? (
                <button
                  type="button"
                  className={styles.check}
                  disabled={selected[index] === null}
                  onClick={() => check(index)}
                >
                  Comprobar
                </button>
              ) : (
                <p
                  className={`${styles.result} ${isCorrect ? styles.good : styles.bad}`}
                  role="status"
                >
                  {isCorrect ? '¡Correcto!' : 'Incorrecto.'}
                  {question.explanation ? ` ${question.explanation}` : null}
                </p>
              )}
            </li>
          )
        })}
      </ol>
      {done ? (
        <p className={styles.score} role="status">
          {correct} de {questions.length} correctas.{' '}
          <button type="button" className={styles.retry} onClick={reset}>
            Reintentar
          </button>
        </p>
      ) : null}
    </div>
  )
}
