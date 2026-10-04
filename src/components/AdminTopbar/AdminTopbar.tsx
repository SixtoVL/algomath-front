import { Link } from 'react-router'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import UserMenu from '@/components/UserMenu/UserMenu'
import styles from './AdminTopbar.module.css'

export default function AdminTopbar() {
  return (
    <div className={styles.topbar}>
      <div className={styles.brand}>
        <Link to="/" className={styles.home}>
          AlgomathNotebook
        </Link>
        <span aria-hidden="true" className={styles.separator}>
          /
        </span>
        <span className={styles.section}>Admin</span>
      </div>

      <div className={styles.actions}>
        <UserMenu />
        <ThemeToggle />
      </div>
    </div>
  )
}