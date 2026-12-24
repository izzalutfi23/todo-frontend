interface AvatarProps {
  src?: string | null
  name?: string | null
  size?: 'sm' | 'md' | 'lg' | 'xl'
  className?: string
}

function initials(name?: string | null) {
  if (!name) return 'NT'
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

export default function Avatar({ src, name, size = 'md', className = '' }: AvatarProps) {
  const classes = `nt-avatar nt-avatar--${size} ${className}`.trim()

  if (src) {
    return <img src={src} alt={name || 'Foto profil'} className={classes} loading="lazy" />
  }

  return (
    <span className={`${classes} nt-avatar-fallback`} aria-hidden="true">
      {initials(name)}
    </span>
  )
}
