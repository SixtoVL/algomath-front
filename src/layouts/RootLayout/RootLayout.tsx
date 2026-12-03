import { Link, NavLink, Outlet } from 'react-router'
import ThemeToggle from '@/components/ThemeToggle/ThemeToggle'
import UserMenu from '@/components/UserMenu/UserMenu'
import { site } from '@/content/site'
import { useSession } from '@/lib/auth'
import { useNotebookSync } from '@/lib/notebooks/useNotebookSync'
import styles from './RootLayout.module.css'

const publicNavItems = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/about', label: 'Sobre mí', end: false },
  { to: '/cursos', label: 'Cursos', end: false },
]

const memberNavItems = [
  { to: '/', label: 'Inicio', end: true },
  { to: '/cursos', label: 'Cursos', end: false },
  { to: '/cuadernos', label: 'Cuadernos', end: false },
]

export default function RootLayout() {
  const session = useSession()
  useNotebookSync()
  const notebooksOn = session.data?.user.notebooks_enabled !== false
  const baseNavItems = session.isSuccess ? memberNavItems : publicNavItems
  const navItems = notebooksOn
    ? baseNavItems
    : baseNavItems.filter((item) => item.to !== '/cuadernos')
  return (
    <div className={styles.shell}>
      <header className={styles.header}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link to="/" className={styles.brand}>
            AlgomathNotebook
          </Link>

          <div className={styles.headerActions}>
            <nav aria-label="Navegación principal">
              <ul className={styles.navList}>
                {navItems.map((item) => (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      end={item.end}
                      className={({ isActive }) =>
                        isActive
                          ? `${styles.navLink} ${styles.navLinkActive}`
                          : styles.navLink
                      }
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>

            <UserMenu />
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.container}>
          <Outlet />
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.container} ${styles.footerGrid}`}>
          <div className={styles.footerBrand}>
            <p className={styles.footerName}>{site.name}</p>
            <p className={styles.footerText}>{site.tagline}</p>
          </div>

          <nav aria-label="Navegación secundaria">
            <ul className={styles.footerNav}>
              {navItems.map((item) => (
                <li key={item.to}>
                  <Link to={item.to} className={styles.footerLink}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className={styles.container}>
          <p className={styles.footerLegal}>
            © {new Date().getFullYear()} {site.name}
          </p>
        </div>
      </footer>
    </div>
  )
}