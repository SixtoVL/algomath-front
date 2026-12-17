import { Suspense, lazy, useState } from 'react'
import Button from '@/components/Button/Button'
import styles from './FlashcardPlayer.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

export interface FlashcardCard {
  front: string
  back: string
}

export default function FlashcardPlayer({ cards }: { cards: FlashcardCard[] }) {
  const [queue, setQueue] = useState<number[]>(() => cards.map((_, index) => index))
  const [passTotal, setPassTotal] = useState(cards.length)
  const [flipped, setFlipped] = useState(false)
  const [known, setKnown] = useState(0)
  const [failed, setFailed] = useState(0)
  const [failedNext, setFailedNext] = useState<number[]>([])
  const [finished, setFinished] = useState(false)

  const currentCard = queue.length > 0 ? cards[queue[0]] : null
  const answered = known + failed
  const hasFailed = failedNext.length > 0

  function answer(ok: boolean) {
    if (!currentCard) return
    const index = queue[0]
    if (ok) {
      setKnown((value) => value + 1)
    } else {
      setFailed((value) => value + 1)
      setFailedNext((list) => [...list, index])
    }
    setFlipped(false)
    setQueue((remaining) => remaining.slice(1))
    if (queue.length === 1) setFinished(true)
  }

  function reviewFailed() {
    setQueue(failedNext)
    setPassTotal(failedNext.length)
    setFailedNext([])
    setFailed(0)
    setKnown(0)
    setFlipped(false)
    setFinished(false)
  }

  function restart() {
    setQueue(cards.map((_, index) => index))
    setPassTotal(cards.length)
    setFailedNext([])
    setFailed(0)
    setKnown(0)
    setFlipped(false)
    setFinished(false)
  }

  return (
    <div className={styles.player}>
      <div className={styles.progressRow}>
        <div className={styles.progressTrack} aria-hidden="true">
          <div
            className={styles.progressFill}
            style={{ width: `${passTotal > 0 ? (answered / passTotal) * 100 : 0}%` }}
          />
        </div>
        <span className={styles.progressLabel}>
          {answered} de {passTotal}
        </span>
      </div>

      {finished ? (
        <div className={styles.resultScreen} role="status">
          <span className={styles.scoreBadge}>
            {known} / {passTotal}
          </span>
          <span className={styles.scoreText}>
            {hasFailed
              ? `${failedNext.length} tarjeta${failedNext.length === 1 ? '' : 's'} para repasar`
              : '¡Repaso completo!'}
          </span>
          <div className={styles.resultActions}>
            {hasFailed ? (
              <Button variant="primary" size="sm" onClick={reviewFailed}>
                Repasar falladas ({failedNext.length})
              </Button>
            ) : null}
            <Button variant={hasFailed ? 'secondary' : 'primary'} size="sm" onClick={restart}>
              Reiniciar
            </Button>
          </div>
        </div>
      ) : currentCard ? (
        <>
          <button
            type="button"
            className={`${styles.card} ${flipped ? styles.cardFlipped : ''}`}
            onClick={() => setFlipped((value) => !value)}
            aria-label={flipped ? 'Ver frente de la tarjeta' : 'Ver reverso de la tarjeta'}
          >
            <span className={styles.cardSide}>{flipped ? 'Reverso' : 'Frente'}</span>
            <span className={styles.cardText}>
              <Suspense fallback={<span>{flipped ? currentCard.back : currentCard.front}</span>}>
                <MarkdownPreview content={flipped ? currentCard.back : currentCard.front} />
              </Suspense>
            </span>
            <span className={styles.cardHint}>{flipped ? 'Toca para volver' : 'Toca para voltear'}</span>
          </button>

          {flipped ? (
            <div className={styles.cardActions}>
              <Button variant="secondary" size="sm" onClick={() => answer(false)}>
                No lo sé
              </Button>
              <Button variant="primary" size="sm" onClick={() => answer(true)}>
                Sé la respuesta
              </Button>
            </div>
          ) : (
            <div className={styles.cardActions}>
              <Button variant="primary" size="sm" onClick={() => setFlipped(true)}>
                Voltear
              </Button>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}
