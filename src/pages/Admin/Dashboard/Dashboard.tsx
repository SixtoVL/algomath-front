import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import AdminPageHeader from '@/components/AdminPageHeader/AdminPageHeader'
import AdminSkeleton from '@/components/AdminSkeleton/AdminSkeleton'
import Button from '@/components/Button/Button'
import { getAdminCounts, PLAN_LABELS } from '@/lib/adminApi'
import styles from './Dashboard.module.css'

function formatMoney(n: number): string {
  return `$${n.toLocaleString('es-MX')} MXN`
}

function BarChart({
  data,
}: {
  data: { month: string; revenue: number }[]
}) {
  const max = Math.max(...data.map((d) => d.revenue), 1)
  return (
    <div className={styles.chart} role="img" aria-label="Ingresos por mes">
      {data.map((d) => (
        <div key={d.month} className={styles.chartCol}>
          <div
            className={styles.chartBar}
            style={{ height: `${(d.revenue / max) * 100}%` }}
            title={`${d.month}: ${formatMoney(d.revenue)}`}
          />
          <span className={styles.chartLabel}>{d.month.slice(5)}</span>
        </div>
      ))}
    </div>
  )
}

export default function Dashboard() {
  const [revenueMode, setRevenueMode] = useState<'total' | 'monthly'>('total')
  const [chartRange, setChartRange] = useState<6 | 12>(6)

  const countsQuery = useQuery({
    queryKey: ['admin-counts'],
    queryFn: getAdminCounts,
    staleTime: 60_000,
  })

  if (countsQuery.isPending) {
    return (
      <div>
        <AdminPageHeader title="Dashboard" />
        <AdminSkeleton variant="cards" count={4} />
      </div>
    )
  }

  if (countsQuery.isError || !countsQuery.data) {
    return (
      <div>
        <AdminPageHeader title="Dashboard" />
        <p className={styles.status} role="alert">
          No se pudo cargar el panel.
        </p>
      </div>
    )
  }

  const data = countsQuery.data
  const revenue = data.revenue
  const planUsers =
    revenue.byPlan.monthly.count +
    revenue.byPlan.semestral.count +
    revenue.byPlan.annual.count
  const currentMonth = revenue.monthlySeries[revenue.monthlySeries.length - 1]
  const chartData = revenue.monthlySeries.slice(-chartRange)

  const cards = [
    { label: 'Borradores', value: data.draft, to: '/admin/cursos?status=DRAFT', accent: 'warning' },
    { label: 'Activos', value: data.published, to: '/admin/cursos?status=PUBLISHED', accent: 'success' },
    { label: 'Inactivos', value: data.archived, to: '/admin/cursos?status=ARCHIVED', accent: 'danger' },
    { label: 'Usuarios', value: data.users, to: '/admin/usuarios', accent: 'accent' },
  ]

  return (
    <div>
      <AdminPageHeader
        title="Dashboard"
        actions={
          <>
            <Button to="/admin/cursos/nuevo" variant="secondary" size="sm">
              Nuevo curso
            </Button>
            <Button to="/admin/usuarios" variant="secondary" size="sm">
              Nuevo usuario
            </Button>
          </>
        }
      />

      <ul className={styles.grid}>
        {cards.map((card) => (
          <li key={card.label} className={`${styles.card} ${styles[`card_${card.accent}`] ?? ''}`}>
            <Link to={card.to} className={styles.cardLink}>
              <p className={styles.value}>{card.value}</p>
              <p className={styles.label}>{card.label} →</p>
            </Link>
          </li>
        ))}
      </ul>

      <section className={styles.revenueSection}>
        <div className={styles.revenueHeader}>
          <h2 className={styles.revenueTitle}>💰 Ingresos estimados</h2>
          <div className={styles.toggles}>
            <div className={styles.toggleGroup}>
              <button
                className={`${styles.toggleBtn} ${revenueMode === 'total' ? styles.toggleActive : ''}`}
                onClick={() => setRevenueMode('total')}
              >
                Total
              </button>
              <button
                className={`${styles.toggleBtn} ${revenueMode === 'monthly' ? styles.toggleActive : ''}`}
                onClick={() => setRevenueMode('monthly')}
              >
                Este mes
              </button>
            </div>
            <div className={styles.toggleGroup}>
              <button
                className={`${styles.toggleBtn} ${chartRange === 6 ? styles.toggleActive : ''}`}
                onClick={() => setChartRange(6)}
              >
                6M
              </button>
              <button
                className={`${styles.toggleBtn} ${chartRange === 12 ? styles.toggleActive : ''}`}
                onClick={() => setChartRange(12)}
              >
                12M
              </button>
            </div>
          </div>
        </div>

        <div className={styles.revenueBody}>
          <div className={styles.revenueTotal}>
            <p className={styles.revenueAmount}>
              {formatMoney(revenueMode === 'total' ? revenue.total : currentMonth.revenue)}
            </p>
            <p className={styles.revenueSub}>
              {revenueMode === 'total'
                ? `${planUsers} usuario${planUsers === 1 ? '' : 's'} con plan`
                : `${currentMonth.month} · ${planUsers} usuarios con plan`}
            </p>
          </div>

          <BarChart data={chartData} />
        </div>

        <ul className={styles.planBreakdown}>
          {(['monthly', 'semestral', 'annual'] as const).map((key) => (
            <li key={key} className={styles.planItem}>
              <span className={styles.planName}>{PLAN_LABELS[key.toUpperCase()]}</span>
              <span className={styles.planCount}>{revenue.byPlan[key].count} usuarios</span>
              <span className={styles.planAmount}>{formatMoney(revenue.byPlan[key].amount)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
