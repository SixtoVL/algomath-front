export type TechnologyCategory =
  | 'lenguajes'
  | 'backend'
  | 'datos'
  | 'cloud'
  | 'herramientas'

export interface Profile {
  name: string
  role: string
  photo: string
  tagline: string
  summary: string
}

export interface Technology {
  name: string
  category: TechnologyCategory
}

export interface Experience {
  company: string
  period: string
  position: string
  achievements: string[]
}

export interface Education {
  institution: string
  degree: string
}

export interface Contact {
  email: string
  phone: string
  location: string
}

export interface Project {
  name: string
  description: string
  technologies: string[]
  repo?: string
  demo?: string
}

export interface Portfolio {
  profile: Profile
  technologies: Technology[]
  experience: Experience[]
  education: Education
  certifications: string[]
  projects: Project[]
  contact: Contact
}

export const technologyCategoryLabels: Record<TechnologyCategory, string> = {
  lenguajes: 'Lenguajes',
  backend: 'Backend',
  datos: 'Datos',
  cloud: 'Cloud',
  herramientas: 'Herramientas',
}

export const portfolio: Portfolio = {
  profile: {
    name: 'Angel Sixto',
    role: 'Desarrollador Full Stack',
    photo: '/avatar.svg',
    tagline: 'Backend, datos y automatización — con base matemática.',
    summary:
      'Estudiante de Matemáticas Aplicadas y Computación (UNAM) con experiencia en desarrollo backend: APIs REST, automatización de procesos e integración de sistemas. Me interesan el análisis cuantitativo y las soluciones tecnológicas bien construidas.',
  },
  technologies: [
    { name: 'Java', category: 'lenguajes' },
    { name: 'JavaScript', category: 'lenguajes' },
    { name: 'TypeScript', category: 'lenguajes' },
    { name: 'Apex', category: 'lenguajes' },
    { name: 'C/C++', category: 'lenguajes' },
    { name: 'SQL', category: 'lenguajes' },
    { name: 'Node.js', category: 'backend' },
    { name: 'Express', category: 'backend' },
    { name: 'APIs REST', category: 'backend' },
    { name: 'Salesforce', category: 'backend' },
    { name: 'Lightning Web Components', category: 'backend' },
    { name: 'MySQL', category: 'datos' },
    { name: 'SOQL', category: 'datos' },
    { name: 'Amazon EC2', category: 'cloud' },
    { name: 'Amazon S3', category: 'cloud' },
    { name: 'Git', category: 'herramientas' },
    { name: 'GitHub', category: 'herramientas' },
    { name: 'Postman', category: 'herramientas' },
    { name: 'VS Code', category: 'herramientas' },
  ],
  experience: [
    {
      company: 'Ahorra Seguros',
      period: 'Noviembre 2025 – Julio 2026',
      position: 'Desarrollador Backend y Salesforce',
      achievements: [
        'Desarrollo de aplicaciones para automatizar procesos empresariales.',
        'Diseño e implementación de APIs REST para integración entre sistemas.',
        'Soluciones Salesforce con Apex, Lightning Web Components, SOQL y Flows.',
        'Consultas y administración de información en bases de datos relacionales.',
        'Integración y procesamiento de información de diferentes sistemas.',
        'Nuevas funcionalidades, mantenimiento correctivo y despliegues con Amazon EC2 y S3.',
      ],
    },
  ],
  education: {
    institution: 'Universidad Nacional Autónoma de México (UNAM)',
    degree: 'Licenciatura en Matemáticas Aplicadas y Computación',
  },
  certifications: [
    'Curador de Datos',
    'Fundamentos de Cómputo en la Nube',
    'Iniciación al Desarrollo con Inteligencia Artificial',
    'Desarrollo Frontend',
  ],
  contact: {
    email: 'angel.sixtovl@gmail.com',
    phone: '+52 55 2402 9287',
    location: 'Ciudad de México',
  },
  projects: [
    {
      name: 'API de integración empresarial',
      description:
        'API REST para integrar sistemas internos: automatización de procesos, consultas a bases relacionales y despliegues en EC2.',
      technologies: ['Node.js', 'Express', 'MySQL', 'AWS'],
    },
    {
      name: 'Automatización en Salesforce',
      description:
        'Soluciones con Apex, Lightning Web Components y Flows para procesamiento de información y mantenimiento correctivo.',
      technologies: ['Apex', 'LWC', 'SOQL', 'Flows'],
    },
    {
      name: 'AlgomathNotebook',
      description:
        'Este sitio: portfolio y base de cursos con modo oscuro, renderizado de LaTeX y resaltado de código.',
      technologies: ['React', 'TypeScript', 'Vite', 'CSS Modules'],
    },
  ],
}