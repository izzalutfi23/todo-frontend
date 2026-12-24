import type { ReactNode } from 'react'

type StatTone = 'indigo' | 'emerald' | 'rose'

interface StatCardProps {
  label: string
  value: ReactNode
  suffix?: string
  insight: ReactNode
  tone?: StatTone
  danger?: boolean
}

export default function StatCard({
  label,
  value,
  suffix,
  insight,
  tone = 'indigo',
  danger = false,
}: StatCardProps) {
  return (
    <article className={`nt-stat-card nt-stat-card--${tone}`}>
      <p className="nt-stat-card__label">{label}</p>

      <p className="nt-stat-card__value nt-tabular">
        <span className={danger ? 'nt-stat-card__value--danger' : undefined}>{value}</span>
        {suffix ? <span className="nt-stat-card__suffix">{suffix}</span> : null}
      </p>

      <p className={`nt-stat-card__insight${danger ? ' nt-stat-card__insight--danger' : ''}`}>
        {insight}
      </p>
    </article>
  )
}
