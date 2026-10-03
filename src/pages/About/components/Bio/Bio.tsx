import Section from '@/components/Section/Section'
import styles from './Bio.module.css'

interface BioProps {
  eyebrow: string
  title: string
  text: string
}

export default function Bio({ eyebrow, title, text }: BioProps) {
  return (
    <Section id="sobre-mi" eyebrow={eyebrow} title={title}>
      <p className={styles.text}>{text}</p>
    </Section>
  )
}