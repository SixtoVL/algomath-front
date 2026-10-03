import { Link } from 'react-router'
import styles from './NotFound.module.css'

export default function NotFound() {
  return (
    <section className={styles.wrapper}>
      <p className={styles.code}>404</p>
      <h1 className={styles.title}>Página no encontrada</h1>
      <p className={styles.text}>
        La dirección que buscas no existe o fue movida.
      </p>
      <Link to="/" className={styles.link}>
        Volver al inicio
      </Link>
    </section>
  )
}