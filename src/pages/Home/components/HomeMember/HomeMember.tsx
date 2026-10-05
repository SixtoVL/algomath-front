import { Link } from 'react-router'
import styles from './HomeMember.module.css'

interface HomeMemberProps {
  name: string
  role: string
}

export default function HomeMember({ name, role }: HomeMemberProps) {
  return (
    <div className={styles.member}>
      <p className={styles.eyebrow}>De vuelta por aquí</p>
      <h1 className={styles.title}>Hola, {name}</h1>
      <p className={styles.lead}>¿Seguimos donde lo dejaste?</p>

      <ul className={styles.grid}>
        <li>
          <Link to="/cursos" className={styles.card}>
            <p className={styles.cardTitle}>Mis cursos</p>
            <p className={styles.cardText}>Ver el catálogo completo</p>
          </Link>
        </li>
        <li>
          <Link to="/perfil" className={styles.card}>
            <p className={styles.cardTitle}>Mi perfil</p>
            <p className={styles.cardText}>Ver y editar tus datos</p>
          </Link>
        </li>
        {role === 'ADMIN' ? (
          <li>
            <Link to="/admin" className={styles.card}>
              <p className={styles.cardTitle}>Administración</p>
              <p className={styles.cardText}>Gestionar el sitio</p>
            </Link>
          </li>
        ) : null}
      </ul>
    </div>
  )
}