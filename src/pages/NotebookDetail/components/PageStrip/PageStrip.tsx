import { useEffect, useRef } from 'react'
import { drawThumbnail } from '@/lib/inkRender'
import type { NotebookPage } from '@/lib/notebooks'
import styles from './PageStrip.module.css'

interface PageStripProps {
  pages: NotebookPage[]
  activeIndex: number
  onSelect: (index: number) => void
}

function Thumb({ page, index, active, onSelect }: { page: NotebookPage; index: number; active: boolean; onSelect: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = 160
    canvas.height = 110
    drawThumbnail(canvas, page.strokes)
  }, [page.strokes])

  const hasInk = page.strokes.length > 0 || page.texts.length > 0
  return (
    <button
      type="button"
      role="option"
      aria-selected={active}
      className={`${styles.thumb} ${active ? styles.thumbOn : ''}`}
      onClick={onSelect}
    >
      <span className={styles.thumbPaper}>
        {hasInk ? <canvas ref={canvasRef} className={styles.thumbCanvas} /> : <span className={styles.thumbBlank}>Hoja en blanco</span>}
      </span>
      <span className={styles.thumbNum}>{index + 1}</span>
      {page.topicTitle ? <span className={styles.thumbMeta}>{page.topicTitle}</span> : null}
    </button>
  )
}

export default function PageStrip({ pages, activeIndex, onSelect }: PageStripProps) {
  return (
    <div className={styles.strip} role="listbox" aria-label="Páginas del cuaderno">
      {pages.map((page, index) => (
        <Thumb key={page.id} page={page} index={index} active={index === activeIndex} onSelect={() => onSelect(index)} />
      ))}
    </div>
  )
}
