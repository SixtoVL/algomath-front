import Section from '@/components/Section/Section'
import type { Technology, TechnologyCategory } from '@/content/portfolio'
import { technologyCategoryLabels } from '@/content/portfolio'
import styles from './TechStack.module.css'

interface TechStackProps {
  technologies: Technology[]
}

const categoryOrder: TechnologyCategory[] = [
  'lenguajes',
  'backend',
  'datos',
  'cloud',
  'herramientas',
]

function groupByCategory(technologies: Technology[]) {
  return categoryOrder.flatMap((category) => {
    const items = technologies.filter((tech) => tech.category === category)
    return items.length > 0 ? [{ category, items }] : []
  })
}

export default function TechStack({ technologies }: TechStackProps) {
  const groups = groupByCategory(technologies)

  return (
    <Section id="tecnologias" eyebrow="Stack" title="Tecnologías">
      <div className={styles.groups}>
        {groups.map(({ category, items }) => (
          <div key={category} className={styles.group}>
            <h3 className={styles.groupTitle}>
              {technologyCategoryLabels[category]}
            </h3>
            <ul className={styles.list}>
              {items.map((tech) => (
                <li key={tech.name} className={styles.item}>
                  {tech.name}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  )
}