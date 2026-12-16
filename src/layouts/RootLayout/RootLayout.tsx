import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'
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
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [currentPath, setCurrentPath] = useState(location.pathname)
  const headerRef = useRef<HTMLElement>(null)

  if (currentPath !== location.pathname) {
    setCurrentPath(location.pathname)
    setMenuOpen(false)
  }

  useEffect(() => {
    if (!menuOpen) {
      return
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
      }
    }
    function handlePointerDown(event: PointerEvent) {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('pointerdown', handlePointerDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('pointerdown', handlePointerDown)
    }
  }, [menuOpen])

  const notebooksOn = session.data?.user.notebooks_enabled !== false
  const baseNavItems = session.isSuccess ? memberNavItems : publicNavItems
  const navItems = notebooksOn
    ? baseNavItems
    : baseNavItems.filter((item) => item.to !== '/cuadernos')

  return (
    <div className={styles.shell}>
      <header className={styles.header} ref={headerRef}>
        <div className={`${styles.container} ${styles.headerInner}`}>
          <Link to="/" className={styles.brand}>
            AlgomathNotebook
          </Link>

          <div className={styles.headerActions}>
            <nav
              id="site-nav"
              aria-label="Navegación principal"
              className={`${styles.nav} ${menuOpen ? styles.navOpen : ''}`}
            >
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
                      onClick={() => setMenuOpen(false)}
                    >
                      {item.label}
                    </NavLink>
                  </li>
                ))}
              </ul>

              <ThemeToggle />
            </nav>

            <div className={styles.userSlot}>
              <UserMenu />
            </div>

            <button
              type="button"
              className={styles.hamburger}
              aria-expanded={menuOpen}
              aria-controls="site-nav"
              aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
              onClick={() => setMenuOpen((value) => !value)}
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
                  <Link
                    to={item.to}
                    className={styles.footerLink}
                    onClick={() => setMenuOpen(false)}
                  >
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
