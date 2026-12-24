import type { Task } from '../../types/task'
import type { TaskStatus } from '../../constants/status'
import { getTaskStatusLabel } from '../../constants/status'
import TaskCheckbox from './TaskCheckbox'
import TaskMenu from './TaskMenu'
import { formatDueDate, formatShortDate, isOverdue } from '../../utils/date'

interface TaskRowProps {
  task: Task
  pending: boolean
  onOpen: (task: Task) => void
  onToggle: (task: Task) => void
  onEdit: (task: Task) => void
  onStatusChange: (task: Task, status: TaskStatus) => void
  onArchive: (task: Task) => void
  onDelete: (task: Task) => void
}

export default function TaskRow({
  task,
  pending,
  onOpen,
  onToggle,
  onEdit,
  onStatusChange,
  onArchive,
  onDelete,
}: TaskRowProps) {
  const isDone = task.status === 'done'
  const overdue = !isDone && isOverdue(task.due_date)
  const dueLabel = isDone
    ? `Diselesaikan ${formatShortDate(task.updated_at)}`
    : task.due_date
      ? formatDueDate(task.due_date)
      : 'Tanpa tenggat'
  const statusLabel = getTaskStatusLabel(task.status)

  return (
    <article className={`nt-task-row${isDone ? ' is-done' : ''}`}>
      <TaskCheckbox task={task} disabled={pending} onToggle={onToggle} />

      <button
        type="button"
        className="nt-task-row__open"
        onClick={() => onOpen(task)}
      >
        <span className="nt-sr-only">Buka detail tugas: </span>
        <span className="nt-task-row__title">{task.title}</span>
        <span className="nt-task-row__meta">
          {task.target ? (
            <span className="nt-task-chip">
              <i className="bi bi-bullseye" aria-hidden="true" />
              <span>{task.target.title}</span>
            </span>
          ) : null}
          <span className={`nt-task-due${overdue ? ' is-overdue' : ''}`}>
            <i
              className={`bi ${
                isDone ? 'bi-calendar-check' : overdue ? 'bi-exclamation-circle' : 'bi-calendar3'
              }`}
              aria-hidden="true"
            />
            {dueLabel}
          </span>
          <span className="nt-task-status nt-task-row__status-inline">
            <span
              className={`nt-task-status__dot nt-task-status__dot--${task.status}`}
              aria-hidden="true"
            />
            {statusLabel}
          </span>
        </span>
      </button>

      <span className="nt-task-status nt-task-row__status">
        <span
          className={`nt-task-status__dot nt-task-status__dot--${task.status}`}
          aria-hidden="true"
        />
        {statusLabel}
      </span>

      <TaskMenu
        task={task}
        onOpenDetail={onOpen}
        onEdit={onEdit}
        onStatusChange={onStatusChange}
        onArchive={onArchive}
        onDelete={onDelete}
      />
    </article>
  )
}
