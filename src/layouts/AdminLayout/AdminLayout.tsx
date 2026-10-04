import { NavLink, Outlet } from 'react-router'
import AdminTopbar from '@/components/AdminTopbar/AdminTopbar'
import styles from './AdminLayout.module.css'

const adminNav = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/cursos', label: 'Cursos', end: false },
  { to: '/admin/materias', label: 'Materias', end: false },
  { to: '/admin/imagenes', label: 'Imágenes', end: false },
  { to: '/admin/usuarios', label: 'Usuarios', end: false },
]

export default function AdminLayout() {
  return (
    <div className={styles.page}>
      <AdminTopbar />
      <div className={styles.shell}>
        <aside className={styles.sidebar}>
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
    </div>
  )
}