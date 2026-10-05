import DOMPurify from 'dompurify'
import styles from './CourseBody.module.css'

interface CourseBodyProps {
  html: string
}

export default function CourseBody({ html }: CourseBodyProps) {
  return (
    <div
      className={styles.body}
      dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }}
    />
  )
}