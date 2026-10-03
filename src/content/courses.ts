export type CourseLevel = 'Principiante' | 'Intermedio' | 'Avanzado'

export interface CourseTopic {
  title: string
  slug: string
}

export interface Course {
  slug: string
  title: string
  excerpt: string
  level: CourseLevel
  topics: CourseTopic[]
  objectives: string[]
  content: string
  updatedAt: string
}

export const courses: Course[] = [
  {
    slug: 'calculo-diferencial-integral',
    title: 'Cálculo diferencial e integral',
    excerpt:
      'Límites, derivadas e integrales: del concepto formal a su uso en problemas reales.',
    level: 'Intermedio',
    topics: [
      { title: 'Límites laterales', slug: 'limites-laterales' },
      { title: 'La derivada como límite', slug: 'derivada-definicion' },
      { title: 'Regla de la cadena', slug: 'regla-cadena' },
      { title: 'Integral definida y áreas', slug: 'integral-definida' },
    ],
    objectives: [
      'Decidir si un límite existe comparando los límites laterales.',
      'Derivar funciones compuestas con la regla de la cadena sin perderse.',
      'Plantear y resolver integrales definidas como áreas entre curvas.',
    ],
    content: `## Presentación

El cálculo estudia el cambio y la acumulación. Este curso recorre sus tres pilares —límites, derivadas e integrales— con el rigor justo para usarlos con confianza.

## Un ejemplo que lo resume todo

La integral de $x^2$ en el intervalo $[0,1]$:

$$\\int_0^1 x^2 \\, dx = \\frac{1}{3}$$

Ese resultado condensa la idea central: partir en pedazos infinitesimales y sumar.

## Cómo trabajar cada tema

| Tema | Idea clave | Herramienta |
|---|---|---|
| Límites | Existencia por laterales | $\\lim_{x \\to a^-} f(x) = \\lim_{x \\to a^+} f(x)$ |
| Derivadas | Razón de cambio instantánea | $f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}$ |
| Integrales | Acumulación y áreas | $\\int_a^b f(x) \\, dx$ |

## Comprobación numérica

\`\`\`ts
function riemann(f: (x: number) => number, a: number, b: number, n: number) {
  const dx = (b - a) / n
  let total = 0
  for (let i = 0; i < n; i++) {
    total += f(a + i * dx) * dx
  }
  return total
}

riemann((x) => x * x, 0, 1, 10000) // ≈ 0.3333
\`\`\`
`,
    updatedAt: '2026-09-28',
  },
  {
    slug: 'algebra-lineal',
    title: 'Álgebra lineal',
    excerpt:
      'Vectores, matrices y espacios vectoriales: el lenguaje de los datos y los gráficos.',
    level: 'Intermedio',
    topics: [
      { title: 'Operaciones con vectores', slug: 'vectores-operaciones' },
      { title: 'Matrices inversas', slug: 'matrices-inversas' },
      { title: 'Espacios vectoriales', slug: 'espacios-vectoriales' },
    ],
    objectives: [
      'Operar con vectores en $\\mathbb{R}^3$ con criterio geométrico.',
      'Decidir si una matriz es invertible y calcularla por Gauss-Jordan.',
      'Reconocer bases y dimensiones en espacios vectoriales.',
    ],
    content: `## Presentación

El álgebra lineal es el lenguaje con el que se escriben los gráficos por computadora, el machine learning y buena parte de la física. Este curso va de lo concreto (vectores y matrices) a lo abstracto (espacios vectoriales).

## El producto escalar

Dados $\\mathbf{u}, \\mathbf{v} \\in \\mathbb{R}^n$:

$$\\mathbf{u} \\cdot \\mathbf{v} = \\sum_{i=1}^{n} u_i v_i = \\|\\mathbf{u}\\| \\|\\mathbf{v}\\| \\cos\\theta$$

Si el producto es cero, los vectores son ortogonales: esa sola idea sostiene medio procesamiento de señales.

## Sistemas y matrices

Un sistema lineal $A\\mathbf{x} = \\mathbf{b}$ tiene solución única si $A$ es invertible:

$$\\mathbf{x} = A^{-1}\\mathbf{b}$$

| Concepto | Condición |
|---|---|
| Inversa existe | $\\det(A) \\neq 0$ |
| Sistema compatible determinado | Rango completo |
| Base de $\\mathbb{R}^n$ | $n$ vectores linealmente independientes |

## Comprobación numérica

\`\`\`ts
type Matrix2x2 = [[number, number], [number, number]]

function determinant([[a, b], [c, d]]: Matrix2x2): number {
  return a * d - b * c
}

determinant([[1, 2], [3, 4]]) // -2 → invertible
\`\`\`
`,
    updatedAt: '2026-08-30',
  },
  {
    slug: 'estadistica',
    title: 'Estadística',
    excerpt:
      'De describir datos a cuantificar la incertidumbre: descriptiva y probabilidad.',
    level: 'Principiante',
    topics: [
      { title: 'Estadística descriptiva', slug: 'estadistica-descriptiva' },
      { title: 'Probabilidad condicional', slug: 'probabilidad-condicional' },
    ],
    objectives: [
      'Resumir un conjunto de datos con medidas de tendencia y dispersión.',
      'Aplicar el teorema de Bayes a problemas de probabilidad condicional.',
    ],
    content: `## Presentación

La estadística responde dos preguntas: ¿qué dicen los datos? y ¿cuánta confianza merecen? Este curso cubre la primera con descriptiva y abre la segunda con probabilidad.

## Medidas básicas

Para una muestra $x_1, \\dots, x_n$:

$$\\bar{x} = \\frac{1}{n}\\sum_{i=1}^{n} x_i \\qquad s^2 = \\frac{1}{n-1}\\sum_{i=1}^{n}(x_i - \\bar{x})^2$$

| Medida | Qué responde |
|---|---|
| Media y mediana | ¿Dónde está el centro? |
| Varianza y desviación | ¿Cuánto se dispersan? |
| Moda | ¿Qué valor se repite? |

## Bayes en una línea

$$P(A \\mid B) = \\frac{P(B \\mid A)\\,P(A)}{P(B)}$$

## Comprobación numérica

\`\`\`ts
function mean(values: number[]): number {
  return values.reduce((acc, v) => acc + v, 0) / values.length
}

function variance(values: number[]): number {
  const m = mean(values)
  return values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1)
}

variance([2, 4, 4, 4, 5, 5, 7, 9]) // 4
\`\`\`
`,
    updatedAt: '2026-08-09',
  },
]
