import { plans } from '@/content/plans'
import { site } from '@/content/site'
import CourseCards from './components/CourseCards/CourseCards'
import Intro from './components/Intro/Intro'
import Plans from './components/Plans/Plans'
import styles from './Home.module.css'

export default function Home() {
  return (
    <div className={styles.page}>
      <Intro site={site} />

      <div className={styles.sections}>
        <CourseCards />
        <Plans plans={plans} />
      </div>
    </div>
  )
}