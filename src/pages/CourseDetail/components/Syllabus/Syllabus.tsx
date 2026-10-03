import Section from '@/components/Section/Section'
import type { CourseTopic } from '@/content/courses'
import styles from './Syllabus.module.css'

interface SyllabusProps {
  topics: CourseTopic[]
}

export default function Syllabus({ topics }: SyllabusProps) {
  return (
    <Section eyebrow="Temario" title={`Contenido del curso · ${topics.length} temas`}>
      <ol className={styles.list}>
        {topics.map((topic, position) => (
          <li key={topic.slug} className={styles.item}>
            <span className={styles.number}>
              {String(position + 1).padStart(2, '0')}
            </span>
            <span className={styles.topic}>{topic.title}</span>
          </li>
        ))}
      </ol>
    </Section>
  )
}