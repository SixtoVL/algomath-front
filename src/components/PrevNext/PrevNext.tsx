import { Link } from "react-router";
import styles from "./PrevNext.module.css";

export interface NeighborLink {
  slug: string;
  title: string;
}

interface PrevNextProps {
  prev?: NeighborLink | null;
  next?: NeighborLink | null;
  basePath?: string;
  compact?: boolean;
}

export default function PrevNext({
  prev,
  next,
  basePath = "/cursos",
  compact = false,
}: PrevNextProps) {
  if (!prev && !next) {
    return null;
  }

  return (
    <nav
      aria-label="Anterior y siguiente"
      className={compact ? `${styles.nav} ${styles.navCompact}` : styles.nav}
    >
      {prev ? (
        <Link to={`${basePath}/${prev.slug}`} className={styles.link}>
          <span className={styles.direction}>← Anterior</span>
          {/*<span className={styles.title}>{prev.title}</span>*/}
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          to={`${basePath}/${next.slug}`}
          className={`${styles.link} ${styles.next}`}
        >
          <span className={styles.direction}>Siguiente →</span>
          {/*<span className={styles.title}>{next.title}</span>*/}
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
