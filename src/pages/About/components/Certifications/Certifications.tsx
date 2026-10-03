import Section from '@/components/Section/Section'
import type { Education as EducationInfo } from '@/content/portfolio'
import styles from './Certifications.module.css'

interface CertificationsProps {
  education: EducationInfo
  certifications: string[]
}

export default function Certifications({
  education,
  certifications,
}: CertificationsProps) {
  return (
    <Section
      id="formacion"
      eyebrow="Formación"
      title="Educación y certificaciones"
    >
      <div className={styles.degree}>
        <h3 className={styles.degreeTitle}>{education.degree}</h3>
        <p className={styles.institution}>{education.institution}</p>
      </div>

      <ul className={styles.list}>
        {certifications.map((certification) => (
          <li key={certification} className={styles.item}>
            {certification}
          </li>
        ))}
      </ul>
    </Section>
  )
}