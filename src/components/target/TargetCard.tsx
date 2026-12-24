import type { Target } from '../../types/target'
import { getTargetStatusLabel } from '../../constants/status'
import { formatDueDate, formatRelativeTime, isOverdue } from '../../utils/date'

interface TargetCardProps {
  target: Target
  onOpen: (target: Target) => void
}

export default function TargetCard({ target, onOpen }: TargetCardProps) {
  const overdue = target.status !== 'completed' && isOverdue(target.deadline)
  const updated = formatRelativeTime(target.updated_at)
  const updatedLabel =
    updated === 'Baru saja'
      ? 'Baru saja diperbarui'
      : `Diperbarui ${updated.charAt(0).toLowerCase()}${updated.slice(1)}`

  return (
    <button
      type="button"
      className="nt-target-card"
      onClick={() => onOpen(target)}
    >
      <span className="nt-sr-only">Buka detail target: </span>
      <span className="nt-target-card__top">
        <span className="nt-target-status">
          <span
            className={`nt-target-status__dot nt-target-status__dot--${target.status}`}
            aria-hidden="true"
          />
          {getTargetStatusLabel(target.status)}
        </span>
        <i className="bi bi-chevron-right nt-target-card__chevron" aria-hidden="true" />
      </span>

      <span className="nt-target-card__title">{target.title}</span>
      <span className="nt-target-card__desc">
        {target.description || 'Tanpa deskripsi.'}
      </span>

      <span className="nt-target-card__footer">
        <span className={`nt-target-card__date${overdue ? ' is-overdue' : ''}`}>
          <i className="bi bi-calendar-event" aria-hidden="true" />
          {target.deadline ? formatDueDate(target.deadline) : 'Tanpa tenggat'}
        </span>
        <span className="nt-target-card__updated">{updatedLabel}</span>
      </span>
    </button>
  )
}
