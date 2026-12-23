import { Sparkles } from 'lucide-react'

const ITEMS = [
  'Sem empresa',
  'Sem burocracia',
  'Em 2 minutos',
  'Multicaixa Express',
  'Referência bancária',
  'Dinheiro direto na conta',
  'Sem mensalidade',
  'Só 2% por venda',
]

export function MarqueeBand() {
  const loop = [...ITEMS, ...ITEMS]
  return (
    <div className="relative overflow-hidden border-y border-ink bg-ink py-3.5 text-paper">
      <p className="sr-only">{ITEMS.join(' · ')}</p>
      <div aria-hidden="true" className="animate-marquee flex w-max items-center gap-8 pr-8">
        {loop.map((item, index) => (
          <span key={`${item}-${index}`} className="flex items-center gap-8">
            <span className="font-display text-lg font-bold tracking-[-0.02em] whitespace-nowrap sm:text-xl">
              {item}
            </span>
            <Sparkles className="size-4 shrink-0 text-sun" />
          </span>
        ))}
      </div>
    </div>
  )
}
