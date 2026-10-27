import SceneThumb from '@/components/SceneThumb/SceneThumb'
import type { NotebookPage } from '@/lib/notebooks'
import styles from './PageStrip.module.css'

interface PageStripProps {
  pages: NotebookPage[]
  activeIndex: number
  onSelect: (index: number) => void
}

export default function PageStrip({ pages, activeIndex, onSelect }: PageStripProps) {
  return (
    <div className={styles.strip} role="listbox" aria-label="Páginas del cuaderno">
      {pages.map((page, index) => (
        <button
          key={page.id}
          type="button"
          role="option"
          aria-selected={index === activeIndex}
          className={`${styles.thumb} ${index === activeIndex ? styles.thumbOn : ''}`}
          onClick={() => onSelect(index)}
        >
          <span className={styles.thumbNum}>{index + 1}</span>
          <span className={styles.thumbPaper}>
            <SceneThumb
              elements={page.elements}
              files={page.files}
              label={`Miniatura página ${index + 1}`}
            />
          </span>
          {page.topicTitle ? <span className={styles.thumbMeta}>{page.topicTitle}</span> : null}
        </button>
      ))}
    </div>
  )
}
