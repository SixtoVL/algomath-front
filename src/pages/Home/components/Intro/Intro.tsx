import Button from '@/components/Button/Button'
import type { Site } from '@/content/site'
import styles from './Intro.module.css'

interface IntroProps {
  site: Site
}

export default function Intro({ site }: IntroProps) {
  return (
    <section className={styles.intro}>
      <h1 className={styles.title}>{site.name}</h1>
      <p className={styles.tagline}>{site.tagline}</p>
      <p className={styles.lead}>{site.intro}</p>

      <div className={styles.actions}>
        <Button to="/about" variant="primary">
          Conóceme
        </Button>
        <Button href="/about#tecnologias" variant="secondary">
          Ver tecnologías
        </Button>
      </div>
    </section>
  )
}