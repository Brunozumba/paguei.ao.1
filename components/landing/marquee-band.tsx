const phrases = [
  'Recebes direto no teu IBAN',
  'Links de pagamento',
  'Extrato em tempo real',
  'Multicaixa Express e referências',
  'Feito para Angola',
]

function MarqueeRow() {
  return (
    <div className="flex shrink-0 items-center gap-6 pr-6">
      {phrases.map((phrase) => (
        <span key={phrase} className="flex items-center gap-6">
          <span className="font-display text-sm font-extrabold tracking-[0.16em] text-surface uppercase sm:text-base">
            {phrase}
          </span>
          <span aria-hidden="true" className="size-2 rotate-45 bg-gold" />
        </span>
      ))}
    </div>
  )
}

export function MarqueeBand() {
  return (
    <div
      aria-hidden="true"
      className="overflow-hidden border-y border-ink bg-ink py-4 select-none"
    >
      <div className="animate-marquee flex w-max">
        <MarqueeRow />
        <MarqueeRow />
      </div>
    </div>
  )
}
