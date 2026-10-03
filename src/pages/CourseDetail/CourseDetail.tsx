import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import Button from '@/components/Button/Button'
import MarkdownRenderer from '@/components/MarkdownRenderer/MarkdownRenderer'
import Section from '@/components/Section/Section'
import { courses } from '@/content/courses'
import NotFound from '@/pages/NotFound/NotFound'
import CourseAside from './components/CourseAside/CourseAside'
import PrevNext from './components/PrevNext/PrevNext'
import Syllabus from './components/Syllabus/Syllabus'
import styles from './CourseDetail.module.css'

export default function CourseDetail() {
  const { slug } = useParams()
  const index = courses.findIndex((course) => course.slug === slug)
  const course = index >= 0 ? courses[index] : undefined

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [slug])

  if (!course) {
    return <NotFound />
  }

  const prev = index > 0 ? courses[index - 1] : undefined
  const next = index < courses.length - 1 ? courses[index + 1] : undefined

  return (
    <div className={styles.page}>
      <nav aria-label="Breadcrumb" className={styles.breadcrumb}>
        <Link to="/" className={styles.crumbLink}>
          Inicio
        </Link>
        <span aria-hidden="true" className={styles.crumbSeparator}>
          /
        </span>
        <Link to="/cursos" className={styles.crumbLink}>
          Cursos
        </Link>
        <span aria-hidden="true" className={styles.crumbSeparator}>
          /
        </span>
        <span aria-current="page" className={styles.crumbCurrent}>
          {course.title}
        </span>
      </nav>

      <div className={styles.layout}>
        <div className={styles.main}>
          <header className={styles.header}>
            <p className={styles.badges}>
              <span className={styles.badge}>{course.level}</span>
              <span className={styles.badgeMuted}>
                {course.topics.length} temas
              </span>
            </p>
            <h1 className={styles.title}>{course.title}</h1>
            <p className={styles.lead}>{course.excerpt}</p>
            <div className={styles.actions}>
              <Button href="#contenido" variant="primary">
                Leer curso
              </Button>
            </div>
          </header>

          <Section eyebrow="Objetivos" title="Lo que aprenderás">
            <ul className={styles.objectives}>
              {course.objectives.map((objective) => (
                <li key={objective} className={styles.objective}>
                  {objective}
                </li>
              ))}
            </ul>
          </Section>

          <Syllabus topics={course.topics} />

          <section
            id="contenido"
            aria-label="Contenido del curso"
            className={styles.content}
          >
            <MarkdownRenderer content={course.content} />
          </section>

          <PrevNext prev={prev} next={next} />
        </div>

        <CourseAside course={course} />
      </div>
    </div>
  )
}