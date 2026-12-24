import type { ButtonHTMLAttributes, ReactNode } from 'react'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'soft' | 'danger' | 'google'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  loading?: boolean
  loadingText?: string
  icon?: string
  children?: ReactNode
}

export default function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  loadingText,
  icon,
  children,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  const classes = [
    'nt-btn',
    `nt-btn--${variant}`,
    size !== 'md' ? `nt-btn--${size}` : '',
    fullWidth ? 'nt-btn--full' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button className={classes} disabled={disabled || loading} {...props}>
      {loading ? (
        <>
          <span className="nt-btn__spinner" aria-hidden="true" />
          <span>{loadingText || children || 'Memuat…'}</span>
        </>
      ) : (
        <>
          {icon ? <i className={`bi ${icon}`} aria-hidden="true" /> : null}
          {children}
        </>
      )}
    </button>
  )
}
