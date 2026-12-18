import 'katex/dist/katex.min.css'
import rehypeShikiFromHighlighter from '@shikijs/rehype/core'
import type { Schema } from 'hast-util-sanitize'
import ReactMarkdown from 'react-markdown'
import rehypeKatex from 'rehype-katex'
import rehypeSanitize, { defaultSchema } from 'rehype-sanitize'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import { createHighlighterCore } from 'shiki/core'
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript'
import langBash from 'shiki/langs/bash.mjs'
import langJavascript from 'shiki/langs/javascript.mjs'
import langJsx from 'shiki/langs/jsx.mjs'
import langJson from 'shiki/langs/json.mjs'
import langPython from 'shiki/langs/python.mjs'
import langSql from 'shiki/langs/sql.mjs'
import langTs from 'shiki/langs/ts.mjs'
import langTsx from 'shiki/langs/tsx.mjs'
import themeDark from 'shiki/themes/github-dark.mjs'
import themeLight from 'shiki/themes/github-light.mjs'
import styles from './MarkdownPreview.module.css'

const highlighter = await createHighlighterCore({
  themes: [themeLight, themeDark],
  langs: [
    langTs,
    langTsx,
    langJavascript,
    langJsx,
    langJson,
    langPython,
    langSql,
    langBash,
  ],
  engine: createJavaScriptRegexEngine(),
})

const sanitizeSchema: Schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames ?? []),
    'math',
    'semantics',
    'mrow',
    'annotation',
    'annotation-xml',
  ],
  attributes: {
    ...defaultSchema.attributes,
    '*': [...(defaultSchema.attributes?.['*'] ?? []), 'className', 'style'],
    span: [...(defaultSchema.attributes?.span ?? []), 'className', 'style'],
    div: [...(defaultSchema.attributes?.div ?? []), 'className'],
    code: [...(defaultSchema.attributes?.code ?? []), 'className', 'style'],
    pre: [...(defaultSchema.attributes?.pre ?? []), 'className', 'style'],
  },
}

interface MarkdownPreviewProps {
  content: string
}

function normalizeMath(content: string): string {
  let inFence = false
  return content
    .split('\n')
    .map((line) => {
      if (/^\s*```/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      return line
        .replace(/\\\[/g, '$$')
        .replace(/\\\]/g, '$$')
        .replace(/\\\(/g, '$')
        .replace(/\\\)/g, '$')
    })
    .join('\n')
}

export default function MarkdownPreview({ content }: MarkdownPreviewProps) {
  return (
    <div className={styles.preview}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          rehypeKatex,
          [
            rehypeShikiFromHighlighter,
            highlighter,
            { themes: { light: 'github-light', dark: 'github-dark' } },
          ],
          [rehypeSanitize, sanitizeSchema],
        ]}
        components={{
          table: (props) => (
            <div className={styles.tableWrap}>
              <table {...props} />
            </div>
          ),
        }}
      >
        {normalizeMath(content)}
      </ReactMarkdown>
    </div>
  )
}