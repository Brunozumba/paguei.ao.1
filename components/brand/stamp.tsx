import { cn } from '@/lib/utils'

export function CircularStamp({
  idSuffix = 'main',
  className,
  spin = true,
  center = 'Kz',
}: {
  idSuffix?: string
  className?: string
  spin?: boolean
  center?: string
}) {
  const pathId = `paguei-stamp-path-${idSuffix}`

  return (
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={cn(
        'drop-shadow-[0_6px_14px_rgba(17,22,27,0.18)]',
        spin && 'motion-safe:animate-[spin_26s_linear_infinite]',
        className,
      )}
    >
      <circle cx="60" cy="60" r="58" fill="var(--gold)" />
      <circle
        cx="60"
        cy="60"
        r="49"
        fill="none"
        stroke="var(--ink)"
        strokeOpacity="0.28"
        strokeWidth="0.8"
      />
      <defs>
        <path
          id={pathId}
          d="M60,60 m-41,0 a41,41 0 1,1 82,0 a41,41 0 1,1 -82,0"
        />
      </defs>
      <text
        fill="var(--ink)"
        fontFamily="var(--font-display), sans-serif"
        fontSize="9.6"
        fontWeight="800"
        letterSpacing="1.8"
      >
        <textPath href={`#${pathId}`} startOffset="0" textLength="255" lengthAdjust="spacing">
          FEITO PARA ANGOLA · PAGUEI · PAGO FEITO ·
        </textPath>
      </text>
      <text
        x="60"
        y="67"
        textAnchor="middle"
        fill="var(--ink)"
        fontFamily="var(--font-display), sans-serif"
        fontSize="25"
        fontWeight="800"
        letterSpacing="-1"
      >
        {center}
      </text>
    </svg>
  )
}
