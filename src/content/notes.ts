export interface NoteCard {
  slug: string
  title: string
  excerpt: string
  subject: string
  topic: string
  updatedAt: string
}

export const notes: NoteCard[] = [
  {
    slug: 'limites-laterales',
    title: 'Límites laterales',
    excerpt:
      'Cuándo un límite existe: los laterales coinciden. Ejemplos con funciones a trozos y asíntotas.',
    subject: 'Cálculo',
    topic: 'Límites',
    updatedAt: '2026-09-28',
  },
  {
    slug: 'derivada-definicion',
    title: 'La derivada como límite',
    excerpt:
      'Del cociente incremental a la definición formal. Interpretación geométrica y primeros cálculos.',
    subject: 'Cálculo',
    topic: 'Derivadas',
    updatedAt: '2026-09-21',
  },
  {
    slug: 'regla-cadena',
    title: 'Regla de la cadena',
    excerpt:
      'Derivar funciones compuestas sin perderse: orden, sustitución y los errores más comunes.',
    subject: 'Cálculo',
    topic: 'Derivadas',
    updatedAt: '2026-09-14',
  },
  {
    slug: 'integral-definida',
    title: 'Integral definida y áreas',
    excerpt:
      'Sumas de Riemann, teorema fundamental del cálculo y cálculo de áreas entre curvas.',
    subject: 'Cálculo',
    topic: 'Integrales',
    updatedAt: '2026-09-07',
  },
  {
    slug: 'vectores-operaciones',
    title: 'Operaciones con vectores',
    excerpt:
      'Suma, producto escalar y producto cruz con interpretación geométrica y ejemplos en R³.',
    subject: 'Álgebra lineal',
    topic: 'Vectores',
    updatedAt: '2026-08-30',
  },
  {
    slug: 'matrices-inversas',
    title: 'Matrices inversas',
    excerpt:
      'Cuándo existe la inversa, cálculo por Gauss-Jordan y su uso en sistemas de ecuaciones.',
    subject: 'Álgebra lineal',
    topic: 'Matrices',
    updatedAt: '2026-08-23',
  },
  {
    slug: 'espacios-vectoriales',
    title: 'Espacios vectoriales',
    excerpt:
      'Axiomas, subespacios, base y dimensión, con ejemplos que sí aparecen en exámenes.',
    subject: 'Álgebra lineal',
    topic: 'Espacios vectoriales',
    updatedAt: '2026-08-16',
  },
  {
    slug: 'estadistica-descriptiva',
    title: 'Estadística descriptiva',
    excerpt:
      'Media, mediana, moda, varianza y desviación: qué mide cada una y cuándo usarla.',
    subject: 'Estadística',
    topic: 'Descriptiva',
    updatedAt: '2026-08-09',
  },
  {
    slug: 'probabilidad-condicional',
    title: 'Probabilidad condicional',
    excerpt:
      'Teorema de Bayes paso a paso, con tablas de contingencia y problemas típicos.',
    subject: 'Estadística',
    topic: 'Probabilidad',
    updatedAt: '2026-08-02',
  },
]
