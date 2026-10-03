import Section from '@/components/Section/Section'
import type { Contact as ContactInfo } from '@/content/portfolio'
import styles from './Contact.module.css'

interface ContactProps {
  contact: ContactInfo
}

export default function Contact({ contact }: ContactProps) {
  return (
    <Section id="contacto" eyebrow="Contacto" title="Hablemos">
      <ul className={styles.list}>
        <li className={styles.item}>
          <span className={styles.label}>Email</span>
          <a className={styles.value} href={`mailto:${contact.email}`}>
            {contact.email}
          </a>
        </li>
        <li className={styles.item}>
          <span className={styles.label}>Teléfono</span>
          <a
            className={styles.value}
            href={`tel:${contact.phone.replace(/\s/g, '')}`}
          >
            {contact.phone}
          </a>
        </li>
        <li className={styles.item}>
          <span className={styles.label}>Ubicación</span>
          <span className={styles.value}>{contact.location}</span>
        </li>
      </ul>
    </Section>
  )
}