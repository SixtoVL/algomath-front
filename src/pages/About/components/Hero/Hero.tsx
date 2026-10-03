import Button from '@/components/Button/Button'
import type { Profile } from '@/content/portfolio'
import styles from './Hero.module.css'

interface HeroProps {
  profile: Profile
}

export default function Hero({ profile }: HeroProps) {
  return (
    <section className={styles.hero}>
      <div className={styles.content}>
        <p className={styles.role}>{profile.role}</p>
        <h1 className={styles.name}>{profile.name}</h1>
        <p className={styles.tagline}>{profile.tagline}</p>

        <div className={styles.actions}>
          <Button href="#tecnologias" variant="secondary">
            Ver tecnologías
          </Button>
        </div>
      </div>

      <div className={styles.figure}>
        <img
          className={styles.photo}
          src={profile.photo}
          alt={`Fotografía de ${profile.name}`}
          width={320}
          height={320}
        />
      </div>
    </section>
  )
}