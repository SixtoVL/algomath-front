import { portfolio } from '@/content/portfolio'
import { useSession } from '@/lib/auth'
import NotFound from '@/pages/NotFound/NotFound'
import Bio from './components/Bio/Bio'
import Certifications from './components/Certifications/Certifications'
import Contact from './components/Contact/Contact'
import Experience from './components/Experience/Experience'
import Hero from './components/Hero/Hero'
import Projects from './components/Projects/Projects'
import TechStack from './components/TechStack/TechStack'
import styles from './About.module.css'

export default function About() {
  const session = useSession()
  const {
    profile,
    technologies,
    experience,
    education,
    certifications,
    projects,
    contact,
  } = portfolio

  if (session.isSuccess) {
    return <NotFound />
  }

  return (
    <div className={styles.page}>
      <Hero profile={profile} />

      <div className={styles.sections}>
        <Bio eyebrow="Sobre mí" title="Quién soy" text={profile.summary} />
        <Experience experience={experience} />
        <Projects projects={projects} />
        <TechStack technologies={technologies} />
        <Certifications education={education} certifications={certifications} />
        <Contact contact={contact} />
      </div>
    </div>
  )
}