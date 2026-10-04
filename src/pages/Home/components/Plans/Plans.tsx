import Button from '@/components/Button/Button'
import Section from '@/components/Section/Section'
import type { Plan } from '@/content/plans'
import styles from './Plans.module.css'

interface PlansProps {
  plans: Plan[]
}

export default function Plans({ plans }: PlansProps) {
  return (
    <Section id="planes" eyebrow="Planes" title="Elige cómo entrar">
      <ul className={styles.grid}>
        {plans.map((plan) => (
          <li
            key={plan.name}
            className={`${styles.card} ${plan.highlighted ? styles.featured : ''}`}
          >
            {plan.highlighted ? (
              <p className={styles.badge}>Recomendado</p>
            ) : null}
            <h3 className={styles.name}>{plan.name}</h3>
            <p className={styles.price}>{plan.price}</p>
            <p className={styles.period}>{plan.period}</p>
            <ul className={styles.features}>
              {plan.features.map((feature) => (
                <li key={feature} className={styles.feature}>
                  {feature}
                </li>
              ))}
            </ul>
            <div className={styles.actions}>
              <Button
                href={plan.whatsapp}
                external
                variant={plan.highlighted ? 'primary' : 'secondary'}
              >
                Lo quiero
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        Pago por transferencia tras contactar por WhatsApp. Sin cargos
        automáticos: te doy de alta personalmente.
      </p>
    </Section>
  )
}