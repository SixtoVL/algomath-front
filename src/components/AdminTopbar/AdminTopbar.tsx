import { Link } from 'react-router'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import UserMenu from '@/components/UserMenu/UserMenu'
import styles from './AdminTopbar.module.css'

interface AdminTopbarProps {
  menuOpen: boolean
  onToggleMenu: () => void
}

export default function AdminTopbar({ menuOpen, onToggleMenu }: AdminTopbarProps) {
  return (
    <div className={styles.topbar}>
      <div className={styles.brand}>
        <button
          type="button"
          className={styles.hamburger}
          data-admin-menu-toggle=""
          aria-expanded={menuOpen}
          aria-controls="admin-nav"
          aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
          onClick={onToggleMenu}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>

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
