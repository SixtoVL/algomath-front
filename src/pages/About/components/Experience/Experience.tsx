import Section from '@/components/Section/Section'
import type { Experience as ExperienceInfo } from '@/content/portfolio'
import styles from './Experience.module.css'

interface ExperienceProps {
  experience: ExperienceInfo[]
}

export default function Experience({ experience }: ExperienceProps) {
  return (
    <Section id="experiencia" eyebrow="Experiencia" title="Dónde he trabajado">
      <div className={styles.jobs}>
        {experience.map((job) => (
          <article key={job.company} className={styles.job}>
            <header className={styles.jobHeader}>
              <div>
                <h3 className={styles.company}>{job.company}</h3>
                <p className={styles.position}>{job.position}</p>
              </div>
              <p className={styles.period}>{job.period}</p>
            </header>
            <ul className={styles.achievements}>
              {job.achievements.map((achievement) => (
                <li key={achievement} className={styles.achievement}>
                  {achievement}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </Section>
  )
}