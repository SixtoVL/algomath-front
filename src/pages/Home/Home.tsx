import { courses } from '@/content/courses'
import { site } from '@/content/site'
import CourseCards from './components/CourseCards/CourseCards'
import Intro from './components/Intro/Intro'
import styles from './Home.module.css'

export default function Home() {
  return (
    <div className={styles.page}>
      <Intro site={site} />

      <div className={styles.sections}>
        <CourseCards courses={courses} />
      </div>
    </div>
  )
}