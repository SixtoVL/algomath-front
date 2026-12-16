import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Button from '@/components/Button/Button'
import { useLogout, useSession } from '@/lib/auth'
import styles from './UserMenu.module.css'

export default function UserMenu() {
  const session = useSession()
  const logout = useLogout()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) {
      return
    }
    function handlePointerDown(event: PointerEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open ])

  async function handleLogout() {
    setOpen(false)
    await logout()
    navigate('/', { replace: true })
  }

  if (session.isPending) {
    return <span className={styles.placeholder} aria-hidden="true" />
  }

  if (session.isError || !session.data) {
    return (
      <Button to="/login" variant="primary" size="sm">
        Iniciar sesión
      </Button>
    )
  }

  const { user } = session.data
  const initial = user.name.trim().charAt(0).toUpperCase() || '?'
  const isAdmin = user.role === 'ADMIN'

  return (
    <div className={styles.menu} ref={menuRef}>
      <button
        type="button"
        className={styles.toggle}
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((value) => !value)}
      >
        <span className={styles.avatar} aria-hidden="true">
          {user.avatar ? (
            <img
              className={styles.avatarImg}
              src={user.avatar}
              alt=""
              draggable={false}
              onError={(event) => {
                if (event.currentTarget.src !== `${window.location.origin}/avatar.svg`) {
                  event.currentTarget.src = '/avatar.svg'
                }
              }}
            />
          ) : (
            initial
          )}
        </span>
        <span className={styles.name}>{user.name}</span>
        <span className={styles.chevron} aria-hidden="true">
          ▾
        </span>
      </button>

      {open ? (
        <ul className={styles.dropdown} role="menu">
          <li role="none">
            <Link
              to="/perfil"
              role="menuitem"
              className={styles.item}
              onClick={() => setOpen(false)}
            >
              Mi perfil
            </Link>
          </li>
          {isAdmin ? (
            <li role="none">
              <Link
                to="/admin"
                role="menuitem"
                className={styles.item}
                onClick={() => setOpen(false)}
              >
                Administración
              </Link>
            </li>
          ) : null}
          <li role="none">
            <button
              type="button"
              role="menuitem"
              className={styles.item}
              onClick={handleLogout}
            >
              Cerrar sesión
            </button>
          </li>
        </ul>
      ) : null}
    </div>
  )
}
