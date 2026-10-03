import { site } from '@/content/site'
import Intro from './components/Intro/Intro'
import styles from './Home.module.css'

export default function Home() {
  return (
    <div className={styles.page}>
      <Intro site={site} />
    </div>
  )
}