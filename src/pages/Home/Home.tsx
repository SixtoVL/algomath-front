import { plans } from '@/content/plans'
import { site } from '@/content/site'
import { useSession } from '@/lib/auth'
import CourseCards from './components/CourseCards/CourseCards'
import HomeMember from './components/HomeMember/HomeMember'
import Intro from './components/Intro/Intro'
import Plans from './components/Plans/Plans'
import styles from './Home.module.css'

export default function Home() {
  const session = useSession()

  if (session.isSuccess) {
    const { user } = session.data
    return (
      <div className={styles.page}>
        <HomeMember name={user.name} role={user.role} />
      </div>
    )
  }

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