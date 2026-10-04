export interface Plan {
  name: string
  price: string
  period: string
  features: string[]
  highlighted: boolean
  whatsapp: string
}

const WHATSAPP_NUMBER = '525524029287'

function whatsappLink(message: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`
}

export const plans: Plan[] = [
  {
    name: 'Mensual',
    price: '$150 MXN',
    period: 'cada mes',
    features: [
      'Todos los cursos actuales',
      'Temas nuevos publicados en el mes',
      'Soporte por WhatsApp',
    ],
    highlighted: false,
    whatsapp: whatsappLink('Hola, me interesa el plan Mensual ($150 MXN)'),
  },
  {
    name: 'Semestral',
    price: '$750 MXN',
    period: 'cada 6 meses',
    features: [
      'Todo lo del plan mensual, 6 meses',
      'Soporte prioritario por WhatsApp',
      'Ahorras ~$150 frente al mensual',
    ],
    highlighted: true,
    whatsapp: whatsappLink('Hola, me interesa el plan Semestral ($750 MXN)'),
  },
  {
    name: 'Anual',
    price: '$1,250 MXN',
    period: 'cada 12 meses',
    features: [
      'Todo lo del plan semestral, 12 meses',
      'Acceso anticipado a cursos nuevos',
      'Ahorras ~$550 frente al mensual',
    ],
    highlighted: false,
    whatsapp: whatsappLink('Hola, me interesa el plan Anual ($1,250 MXN)'),
  },
]
