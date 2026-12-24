import type { Task } from '../../types/task'

interface TaskCheckboxProps {
  task: Task
  disabled?: boolean
  className?: string
  onToggle: (task: Task) => void
}

export default function TaskCheckbox({
  task,
  disabled = false,
  className = '',
  onToggle,
}: TaskCheckboxProps) {
  const done = task.status === 'done'

  return (
    <button
      type="button"
      className={`nt-task-check${done ? ' is-done' : ''}${className ? ` ${className}` : ''}`}
      aria-label={done ? `Tandai ${task.title} belum selesai` : `Tandai ${task.title} selesai`}
      aria-pressed={done}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation()
        onToggle(task)
      }}
    >
      <i className="bi bi-check-lg" aria-hidden="true" />
    </button>
  )
}
