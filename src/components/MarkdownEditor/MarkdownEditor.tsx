import { lazy, Suspense, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import styles from './MarkdownEditor.module.css'

const MarkdownPreview = lazy(
  () => import('@/components/MarkdownPreview/MarkdownPreview'),
)

interface MarkdownEditorProps {
  id?: string
  label: string
  value: string
  onChange: (next: string) => void
  placeholder?: string
  rows?: number
  variant: 'split' | 'compact'
  showCount?: boolean
  action?: ReactNode
}

interface Snippet {
  title: string
  text: string
  before: string
  after?: string
}

const MD_TOOLS: Snippet[] = [
  { title: 'Negrita', text: 'B', before: '**', after: '**' },
  { title: 'Itálica', text: 'I', before: '*', after: '*' },
  { title: 'Enlace', text: 'Link', before: '[', after: '](https://)' },
  { title: 'Código en línea', text: '</>', before: '`', after: '`' },
  {
    title: 'Bloque de código',
    text: '{ }',
    before: '\n```ts\n',
    after: '\n```\n',
  },
]

const LATEX_TOOLS: Snippet[] = [
  { title: 'Fórmula en línea', text: '$…$', before: '$', after: '$' },
  {
    title: 'Fórmula en bloque',
    text: '$$…$$',
    before: '\n$$\n',
    after: '\n$$\n',
  },
  {
    title: 'Bloque de LaTeX',
    text: '\\[ \\]',
    before: '\n\\[\n',
    after: '\n\\]\n',
  },
]

export default function MarkdownEditor({
  id,
  label,
  value,
  onChange,
  placeholder,
  rows,
  variant,
  showCount = true,
  action,
}: MarkdownEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const [showPreview, setShowPreview] = useState(false)
  const wordCount = value.trim().split(/\s+/).filter(Boolean).length

  function insertSnippet(before: string, after = '') {
    const textarea = textareaRef.current
    if (!textarea) {
      onChange(value + before + after)
      return
    }
    const { selectionStart, selectionEnd, value: current } = textarea
    const selected = current.slice(selectionStart, selectionEnd)
    const next =
      current.slice(0, selectionStart) + before + selected + after + current.slice(selectionEnd)
    onChange(next)
    requestAnimationFrame(() => {
      textarea.focus()
      const cursor = selectionStart + before.length + selected.length + after.length
      textarea.setSelectionRange(cursor, cursor)
    })
  }

  function renderTools(snippets: Snippet[], groupLabel: string) {
    return (
      <div className={styles.group} role="group" aria-label={groupLabel}>
        {snippets.map((snippet) => (
          <button
            key={snippet.title}
            type="button"
            className={styles.tool}
            title={snippet.title}
            onClick={() => insertSnippet(snippet.before, snippet.after ?? '')}
          >
            {snippet.text}
          </button>
        ))}
      </div>
    )
  }

  const toolbar = (
    <div className={styles.toolbar} role="toolbar" aria-label="Insertar Markdown o LaTeX">
      {renderTools(MD_TOOLS, 'Markdown')}
      <span className={styles.divider} aria-hidden="true" />
      {renderTools(LATEX_TOOLS, 'LaTeX')}
    </div>
  )

  const textarea = (
    <textarea
      id={fieldId}
      ref={textareaRef}
      className={`${styles.textarea} ${variant === 'compact' ? styles.textareaCompact : ''}`}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      rows={rows}
      spellCheck={false}
    />
  )

  const preview = (
    <div
      className={`${styles.previewBox} ${variant === 'compact' ? styles.previewBoxCompact : ''}`}
    >
      <Suspense fallback={<p className={styles.status}>Cargando vista previa…</p>}>
        <MarkdownPreview content={value} />
      </Suspense>
    </div>
  )

  const head = (
    <div className={styles.head}>
      <label className={styles.label} htmlFor={fieldId}>
        {label}
      </label>
      <div className={styles.headMeta}>
        {showCount ? (
          <span className={styles.count}>{wordCount} palabras</span>
        ) : null}
        {variant === 'compact' ? (
          <button
            type="button"
            className={styles.toggle}
            aria-pressed={showPreview}
            onClick={() => setShowPreview((current) => !current)}
          >
            {showPreview ? 'Escribir' : 'Vista previa'}
          </button>
        ) : null}
        {action}
      </div>
    </div>
  )

  if (variant === 'split') {
    return (
      <div className={styles.root}>
        {head}
        {toolbar}
        <div className={styles.split}>
          {textarea}
          <div className={styles.previewCol}>
            <p className={styles.label} aria-hidden="true">
              Vista previa
            </p>
            {preview}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.root}>
      {head}
      <div className={styles.body} hidden={showPreview}>
        {toolbar}
        {textarea}
      </div>
      {showPreview ? preview : null}
    </div>
  )
}
