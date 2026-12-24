interface SkeletonProps {
  className?: string
  width?: string
  height?: string
  radius?: string
}

export default function Skeleton({ className = '', width, height = '14px', radius }: SkeletonProps) {
  return (
    <span
      className={`nt-skeleton ${className}`.trim()}
      style={{ width, height, borderRadius: radius }}
      aria-hidden="true"
    />
  )
}
