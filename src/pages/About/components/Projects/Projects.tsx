import Section from '@/components/Section/Section'
import type { Project } from '@/content/portfolio'
import styles from './Projects.module.css'

interface ProjectsProps {
  projects: Project[]
}

export default function Projects({ projects }: ProjectsProps) {
  return (
    <Section id="proyectos" eyebrow="Proyectos" title="Lo que construyo">
      <ul className={styles.grid}>
        {projects.map((project) => (
          <li key={project.name} className={styles.card}>
            <h3 className={styles.name}>{project.name}</h3>
            <p className={styles.description}>{project.description}</p>
            <ul className={styles.stack}>
              {project.technologies.map((technology) => (
                <li key={technology} className={styles.tech}>
                  {technology}
                </li>
              ))}
            </ul>
            {project.repo || project.demo ? (
              <p className={styles.links}>
                {project.repo ? (
                  <a
                    className={styles.link}
                    href={project.repo}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Repositorio →
                  </a>
                ) : null}
                {project.demo ? (
                  <a
                    className={styles.link}
                    href={project.demo}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Demo →
                  </a>
                ) : null}
              </p>
            ) : null}
          </li>
        ))}
      </ul>
    </Section>
  )
}