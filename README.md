# AlgomathNotebook — Frontend

Aplicación cliente de AlgomathNotebook, construida con **React 19** y **Vite 8**
sobre TypeScript.

Este repositorio contiene únicamente el frontend. El backend vive en un
repositorio aparte (`algomath-back`) y los dos se comunican solo por API HTTP.
Aquí no hay base de datos, ni servidor, ni reglas de negocio: de eso se ocupa
el otro repositorio. El diseño global del proyecto está en `PROJECT.md`, en el
directorio padre.

---

## Requisitos

```text
Node.js 22 o superior
npm 10 o superior
```

## Puesta en marcha

```bash
npm install
npm run dev
```

Abre http://localhost:5173.

El frontend se levanta por su cuenta. El backend es un proceso independiente
en otro repositorio: mientras no esté corriendo, las pantallas que necesiten
datos de la API no cargarán, pero el resto de la aplicación funciona igual.

## Scripts

```bash
npm run dev         servidor de desarrollo con HMR
npm run build       typecheck + build de producción en dist/
npm run preview     sirve dist/ para comprobar el build
npm run lint        eslint
npm run typecheck   tsc -b
```

## Estructura de carpetas

```text
src/
├── main.tsx              punto de entrada; monta React en #root
├── App.tsx               QueryClientProvider + RouterProvider
├── index.css             reset + design tokens (único CSS global)
│
├── app/                  infraestructura, no componentes
│   ├── router.tsx        todas las rutas declaradas aquí
│   └── guards.tsx        RequireAuth / RequireAdmin
│
├── layouts/              layouts reutilizables entre páginas
│   └── RootLayout/       envuelve a las páginas (header, footer, Outlet)
│   └── AdminLayout/      AdminTopbar + sidebar del admin (solo /admin)
│
├── components/           componentes reutilizables por varias páginas
│   ├── Button/             variantes primary/secondary, tamaños md/sm
│   │                     to (router), href (anchor), external, onClick o disabled
│   ├── AdminPageHeader/  título + acciones (todo el admin)
│   ├── AdminRow/         fila-tarjeta con título, meta y acción (listas admin)
│   ├── AdminTopbar/      marca + ThemeToggle + UserMenu (solo /admin)
│   ├── AdminSkeleton/    filas y tarjetas fantasma (estados de carga admin)
│   ├── StatusBadge/      badge por tono: neutral/success/warning/danger/info
│   ├── UserMenu/         sesión en navbar: login o nombre + menú
│   ├── CourseCard/         tarjeta de curso (Home + Courses + Related)
│   ├── CourseBody/         HTML sanitizado con estilos prose (detalle curso/tema)
│   ├── PrevNext/           anterior/siguiente (detalle curso y tema)
│   ├── PdfViewer/          visor PDF propio en canvas (sin toolbar nativa,
│   │                     sin descarga; paginación + zoom)
│   ├── MarkdownPreview/   pipeline Markdown+LaTeX+código (lazy; editor y
│   │                     quiz del alumno; normaliza \[ \] y \( \))
│   ├── MarkdownEditor/    textarea md+LaTeX con toolbar agrupada (md | latex),
│   │                     contador de palabras y preview (split o toggle
│   │                     Escribir/Vista previa en modo compacto)
│   ├── ThemeToggle/        sol/luna con persistencia
│   └── Section/            sección con eyebrow + título
│
├── pages/                una carpeta por página
│   ├── Home/             Intro, CourseCards, Plans y HomeMember privados
│   │                     (HomeMember se muestra con sesión, sin navegar)
│   ├── About/            Hero, Bio, Experience, Projects,
│   │                     TechStack, Certifications y Contact privados
│   │                     (con sesión muestra NotFound: no existe para miembros)
│   ├── Courses/          listado /cursos desde la API (reutiliza CourseCard)
│   ├── CourseDetail/     detalle /cursos/:slug con temario enlazable
  │   ├── TopicDetail/      detalle /cursos/:slug/:topicSlug con vecinos
  │   │                     y secciones en orden (texto, imagen, video,
  │   │                     PDF inline, quiz) o legacy (visor / artículo)
│   ├── Login/            login real contra /api/auth/login
│   ├── ChangePassword/   /cambiar-password (cambio forzado en 1er login)
│   ├── Profile/          /perfil bajo RequireAuth (nombre + avatar URL,
│   │                     cambio voluntario de contraseña)
│   ├── Admin/            /admin bajo RequireAdmin (conectado al back:
  │   │                     crear/editar/publicar/archivar, temas, archivos,
  │   │                     usuarios con alta y reset de clave, planes)
  │   │                     Dashboard, CourseList, CourseEditor (secciones
  │   │                     por tema, visibilidad + pases, Guardar unificado),
  │   │                     Files (gestor /admin/archivos: listado y borrado
  │   │                     de huérfanos) y Users
│   └── NotFound/         página 404, sin componentes privados
│
├── lib/                  cliente API y lógica compartida
│   ├── api.ts            fetch tipado con cookies, ApiError y refresh
│   │                     automático en 401 (single-flight)
│   ├── auth.ts           login/sesión/logout + useSession + changePassword
│   ├── coursesApi.ts     tipos y fetchers de cursos, temas y vecinos
│   └── adminApi.ts       fetchers admin (cursos, temas, archivos,
│                         usuarios, planes, ingresos) + subida de PDF/imagen
│
└── content/              datos estáticos en código (portfolio, sitio, planes)
    ├── portfolio.ts      perfil, stack, experiencia, proyectos, contacto
    ├── site.ts           nombre, tagline e intro del sitio
    └── plans.ts          planes con CTA a WhatsApp (sin pasarela)
```

Tres niveles, con una regla clara entre ellos:

```text
components/     reutilizable por cualquier página
layouts/        estructura que envuelve páginas
pages/X/components/   privado de la página X
```

Las carpetas `components/`, `content/` y `pages/<Página>/components/` se crean
con un `.gitkeep` para que Git las versione aunque estén vacías. Ese archivo
se borra en cuanto la carpeta recibe su primer componente de verdad.

---

# Convenciones

## Componentes y aislamiento

Un componente por archivo, y el archivo se llama como el componente. Cada
componente vive en su propia carpeta junto a su `.module.css`.

Las páginas son **carpetas cerradas**. Todo lo que una página usa y nadie más
necesita, vive dentro de `pages/<Página>/components/`:

```text
src/pages/About/
├── About.tsx
├── About.module.css
└── components/        <- privados de About
    ├── Hero/
    ├── Bio/
    └── TechStack/
```

## Datos: API primero, contenido estático después

Las páginas de cursos (`Courses`, `CourseDetail`, `CourseCards` en Home)
leen de la API con React Query (`src/lib/coursesApi.ts`):

```text
useQuery → api.get('/api/courses…') → MySQL (vía proxy /api en desarrollo)
```

Cada vista de datos pinta sus tres estados: carga (`role="status"`),
error (mensaje + botón Reintentar) y vacío. El portfolio (`About`) y el
marketing (`Intro`, `Plans`) siguen en `content/` local: no necesitan backend.

## Rutas protegidas

`src/app/guards.tsx` expone `RequireAuth` (redirige a `/login` si
`GET /api/auth/me` da 401) y `RequireAdmin` (además exige rol ADMIN).
La sesión vive en cookies httpOnly: el front nunca toca tokens.

> Nota: existió un tercer guard, `RequireAnon`, que redirigía a `/cursos`
> cuando había sesión (ocultaba `/` y `/about` a logueados). Se revertió
> porque su presencia coincidió con un loop de refetches de sesión sin
> mecanismo identificado en el código. No reintroducirlo sin una prueba de
> regresión (una pestaña fresca no debe pasar de un puñado de requests a
> `/api/auth/me`).

**Regla dura:** un componente dentro de `pages/<Página>/components/` no se
importa desde ninguna otra página. Si otra página lo necesita, se mueve a
`src/components/`. Cualquier import que atraviese esa frontera desde fuera de
su página es un error de arquitectura, no una excepción.

Los componentes reutilizables viven en `src/components/`, y los layouts en
`src/layouts/`. Un layout es un componente reutilizable más: también lleva su
carpeta y su `.module.css`.

## Estilos: solo CSS Modules

```text
src/index.css           ÚNICO archivo de estilos globales.
                        Contiene solo reset y design tokens.
                        Nunca crece con reglas de componentes.
```

Todo lo demás va en un módulo. Nada de estilos globales repartidos, nada de
frameworks de estilos.

Cada componente y cada página tiene su `<Nombre>.module.css` en su propia
carpeta, junto al `.tsx`:

```tsx
import styles from './Hero.module.css'

export default function Hero() {
  return (
    <section className={styles.hero}>
      <h1 className={styles.title}>Hola</h1>
    </section>
  )
}
```

```css
/* Hero.module.css */
.hero {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.title {
  font-size: var(--font-size-2xl);
}
```

Prohibido:

```text
style={{ ... }} en línea       salvo valores que se calculan en tiempo de ejecución
CSS global nuevo               cualquier archivo .css que no sea *.module.css
Selector global en un módulo   un módulo solo aplica a su propio componente
Framework de estilos           no hay Tailwind, styled-components ni emotion,
                               y no se añaden
Botones propios en admin       el admin usa Button, AdminPageHeader y AdminRow;
                               nada de .primary/.plain locales
```

Todo valor de color, espaciado, radio o tipografía sale de un token `--*` de
`src/index.css`. Nunca un valor suelto:

```css
/* bien */    gap: var(--space-4);      color: var(--color-text-muted);
/* mal */    gap: 16px;                color: #65656f;
```

Las clases se nombran en camelCase y describen el elemento o el bloque, sin
prefijos ni métodos de framework:

```text
styles.headerInner      sí
styles.algomath-header  no
styles.button-primary   no
```

## Reutilización

```text
No se copia código.              Si dos páginas necesitan lo mismo, se extrae.
Un solo consumidor, no se extrae.  Se queda dentro de la página.
La señal es el segundo consumidor, no la sensación de que "podría" servir.
```

La señal práctica para extraer un componente son dos: un segundo import desde
otra página, o un `.module.css` casi idéntico repetido en varios sitios.

Cuando se extrae, se mueve a `src/components/` con su carpeta y su módulo, y
queda disponible para todas las páginas. **No** se deja en un sitio y se
importa de allí: eso rompe el aislamiento.

Los componentes reciben datos por props y no llaman a la API por su cuenta.
El acceso a datos vive en la capa de la página, no dentro de un componente
reutilizable.

## Rutas

Todas las rutas se declaran en `src/app/router.tsx`. Las páginas no registran
rutas ni importan el router.

Rutas ya definidas:

```text
/        Home
/about   About (Sobre mí)
/cursos  Courses (listado de cursos)
/cursos/:slug CourseDetail (temario enlazable + relacionados)
/cursos/:slug/:topicSlug TopicDetail (documento del tema + vecinos)
/login   Login (real, contra /api/auth/login)
/perfil  Profile (requiere sesión; nombre + avatar URL temporal)
/*       NotFound (404)
```

Cualquier ruta no declarada cae en `NotFound`. Para añadir una página: se crea
su carpeta en `pages/`, se declara su ruta en `router.tsx` y se añade el enlace
de navegación en el layout.

## Imports y tipos

```text
Sin barrels             sin index.ts que reexporte. Nada de import { Hero } de '...'.
Alias @/                @/ apunta a src/. Para cruzar carpetas, alias;
                        dentro de la misma carpeta, ruta relativa.
                        import Section from '@/components/Section/Section'
import type             los tipos siempre con import type, porque
                        verbatimModuleSyntax está activo
strict: true            activo en tsconfig.app.json. Sin any implícito.
```

El alias se configura en dos sitios: `tsconfig.app.json`
(`paths: { "@/*": ["./src/*"] }`, sin `baseUrl`, deprecado en TS6) y
`vite.config.ts` (`resolve.alias` con `fileURLToPath(new URL('./src', import.meta.url))`).

`vite.config.ts` también excluye `shiki` y `@shikijs/rehype` de
`optimizeDeps`: sus cientos de módulos atascan al pre-empaquetador en dev
y provocaban un ciclo de recargas que inundaba `/api/auth/me` hasta agotar
el rate limit. Se cargan como ESM nativo sin optimizar.

Los tipos de las respuestas de la API se declaran en el frontend, siguiendo el
contrato. No se importa código ni tipos del backend: la separación entre
repositorios es total.

## React Compiler

El compilador de React está activo en `vite.config.ts` mediante el plugin de
Babel. Los componentes no deben declarar su estado "para que se memorice": el
compilador ya lo hace. Como referencia, `npm run build` es más lento con esto
activo.

## ESLint

`eslint.config.js` usa la configuración recommended de JavaScript,
TypeScript, React Hooks y React Refresh. Los plugins de reglas con
conocimiento de tipos (`recommendedTypeChecked`) no están activos: no hacen
falta mientras el build ya ejecuta `tsc -b` antes de empaquetar.