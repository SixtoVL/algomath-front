import Button from '@/components/Button/Button'
import Section from '@/components/Section/Section'
import type { NoteCard } from '@/content/notes'
import styles from './NoteCards.module.css'

interface NoteCardsProps {
  notes: NoteCard[]
}

export default function NoteCards({ notes }: NoteCardsProps) {
  return (
    <Section id="apuntes" eyebrow="Apuntes" title="Últimos apuntes">
      <ul className={styles.grid}>
        {notes.slice(0, 9).map((note) => (
          <li key={note.slug} className={styles.card}>
            <p className={styles.subject}>{note.subject}</p>
            <h3 className={styles.title}>{note.title}</h3>
            <p className={styles.excerpt}>{note.excerpt}</p>
            <p className={styles.meta}>
              {note.subject} · {note.topic}
            </p>
          </li>
        ))}
      </ul>

      <div className={styles.more}>
        <Button variant="secondary" disabled>
          Ver más
        </Button>
      </div>
    </Section>
  )
}