import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import AdminTopbar from '@/components/AdminTopbar/AdminTopbar'
import styles from './AdminLayout.module.css'

const adminNav = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/cursos', label: 'Cursos', end: false },
  { to: '/admin/archivos', label: 'Archivos', end: false },
  { to: '/admin/usuarios', label: 'Usuarios', end: false },
]

export default function AdminLayout() {
  const location = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [currentPath, setCurrentPath] = useState(location.pathname)
  const sidebarRef = useRef<HTMLElement>(null)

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
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('[data-admin-menu-toggle]')
      ) {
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

  return (
    <div className={styles.page}>
      <AdminTopbar
        menuOpen={menuOpen}
        onToggleMenu={() => setMenuOpen((value) => !value)}
      />
      <div className={styles.shell}>
        <aside
          id="admin-nav"
          ref={sidebarRef}
          className={`${styles.sidebar} ${menuOpen ? styles.sidebarOpen : ''}`}
        >
          <p className={styles.title}>Administración</p>
          <nav aria-label="Navegación de administración">
            <ul className={styles.navList}>
              {adminNav.map((item) => (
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
          </nav>
        </aside>

        <div className={styles.main}>
          <Outlet />
        </div>
      </div>
      {menuOpen ? (
        <div
          className={styles.backdrop}
          onClick={() => setMenuOpen(false)}
          aria-hidden="true"
        />
      ) : null}
    </div>
  )
}
