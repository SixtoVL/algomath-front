import { notes } from '@/content/notes'
import { site } from '@/content/site'
import Intro from './components/Intro/Intro'
import NoteCards from './components/NoteCards/NoteCards'
import styles from './Home.module.css'

export default function Home() {
  return (
    <div className={styles.page}>
      <Intro site={site} />

      <div className={styles.sections}>
        <NoteCards notes={notes} />
      </div>
    </div>
  )
}