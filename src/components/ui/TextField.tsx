import { forwardRef, useId, useState, type InputHTMLAttributes } from 'react'

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  icon?: string
  passwordToggle?: boolean
}

const TextField = forwardRef<HTMLInputElement, TextFieldProps>(function TextField(
  {
    label,
    error,
    hint,
    icon,
    passwordToggle = false,
    id,
    type = 'text',
    className = '',
    ...props
  },
  ref,
) {
  const generatedId = useId()
  const inputId = id || `nt-field-${generatedId}`
  const errorId = `${inputId}-error`
  const hintId = `${inputId}-hint`
  const [visible, setVisible] = useState(false)

  const inputType = passwordToggle ? (visible ? 'text' : 'password') : type
  const describedBy = error ? errorId : hint ? hintId : undefined

  return (
    <div className={`nt-field ${className}`}>
      <label className="nt-label" htmlFor={inputId}>
        {label}
      </label>

      <div className="nt-input-wrap">
        {icon ? <i className={`bi ${icon} nt-input-icon`} aria-hidden="true" /> : null}

        <input
          ref={ref}
          id={inputId}
          type={inputType}
          className={[
            'nt-input',
            icon ? 'nt-input--with-icon' : '',
            passwordToggle ? 'nt-input--with-action' : '',
            error ? 'nt-input--error' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...props}
        />

        {passwordToggle ? (
          <button
            type="button"
            className="nt-input-action"
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? 'Sembunyikan password' : 'Tampilkan password'}
            aria-pressed={visible}
          >
            <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'}`} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {error ? (
        <span className="nt-field-error" id={errorId}>
          <i className="bi bi-exclamation-circle" aria-hidden="true" />
          {error}
        </span>
      ) : hint ? (
        <span className="nt-field-hint" id={hintId}>
          {hint}
        </span>
      ) : null}
    </div>
  )
})

export default TextField
