import { cn } from '@/lib/utils'

export function Arrow3D({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 76 52"
      className={cn('h-10 w-14', className)}
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 24h40V13l30 17-30 17v-11H2z" fill="var(--brand-strong)" />
      <path d="M2 19h40V8l30 17-30 17V31H2z" fill="var(--brand)" />
      <path
        d="M8 22.5h27"
        stroke="var(--brand-foreground)"
        strokeOpacity="0.45"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  )
}
