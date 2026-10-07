import InkCanvas from '@/components/InkCanvas/InkCanvas'
import type { StudioTool } from '@/lib/inkTools'
import type { NotebookPage } from '@/lib/notebooks'
import styles from './NotebookSheet.module.css'

interface NotebookSheetProps {
  page: NotebookPage
  tool: StudioTool
  color: string
  size: number
  onChange: (patch: Partial<Pick<NotebookPage, 'markdown' | 'strokes' | 'texts'>>) => void
}

export default function NotebookSheet({ page, tool, color, size, onChange }: NotebookSheetProps) {
  return (
    <div className={styles.sheet}>
      {page.topicTitle ? <p className={styles.meta}>Tema: {page.topicTitle}</p> : null}
      <InkCanvas
        key={page.id}
        strokes={page.strokes}
        texts={page.texts}
        tool={tool}
        color={color}
        size={size}
        onStrokesChange={(strokes) => onChange({ strokes })}
        onTextsChange={(texts) => onChange({ texts })}
      />
    </div>
  )
}
