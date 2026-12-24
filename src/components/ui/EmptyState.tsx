import type { ReactNode } from 'react'

type EmptyTone = 'indigo' | 'violet' | 'sky' | 'amber' | 'emerald'

interface EmptyStateProps {
  icon: string
  title: string
  description?: string
  tone?: EmptyTone
  action?: ReactNode
}

export default function EmptyState({
  icon,
  title,
  description,
  tone = 'indigo',
  action,
}: EmptyStateProps) {
  return (
    <div className="nt-empty">
      <span className={`nt-empty__orb nt-empty__orb--${tone}`}>
        <i className={`bi ${icon}`} aria-hidden="true" />
      </span>
      <p className="nt-empty__title">{title}</p>
      {description ? <p className="nt-empty__text">{description}</p> : null}
      {action}
    </div>
  )
}
