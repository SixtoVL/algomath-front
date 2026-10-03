import styles from './Login.module.css'

export default function Login() {
  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <p className={styles.eyebrow}>Acceso</p>
        <h1 className={styles.title}>Iniciar sesión</h1>
        <p className={styles.lead}>
          El acceso se habilita cuando el backend esté en línea. Por ahora el
          formulario es solo visual.
        </p>

        <form
          className={styles.form}
          aria-disabled="true"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-email">
              Email
            </label>
            <input
              id="login-email"
              className={styles.input}
              type="email"
              name="email"
              autoComplete="email"
              placeholder="tu@email.com"
              disabled
            />
          </div>

          <div className={styles.field}>
            <label className={styles.label} htmlFor="login-password">
              Contraseña
            </label>
            <input
              id="login-password"
              className={styles.input}
              type="password"
              name="password"
              autoComplete="current-password"
              placeholder="••••••••"
              disabled
            />
          </div>

          <button className={styles.submit} type="submit" disabled>
            Entrar
          </button>
        </form>
      </div>
    </div>
  )
}