import { useEffect, useRef } from 'react'
import DOMPurify from 'dompurify'
import styles from './CourseBody.module.css'

interface CourseBodyProps {
  html: string
}

export default function CourseBody({ html }: CourseBodyProps) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = ref.current
    if (!root) return
    root.querySelectorAll('table').forEach((table) => {
      if (table.parentElement?.hasAttribute('data-table-wrap')) return
      const wrap = document.createElement('div')
      wrap.setAttribute('data-table-wrap', '')
      table.replaceWith(wrap)
      wrap.appendChild(table)
    })
  }, [html])

  return (
    <div
      ref={ref}
      className={styles.body}
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
    />
  )
}
