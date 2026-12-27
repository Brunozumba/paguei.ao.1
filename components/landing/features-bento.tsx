import {
  ArrowDownLeft,
  ArrowUpRight,
  Link2,
  LockKeyhole,
  ReceiptText,
} from 'lucide-react'
import { InitialsAvatar } from '@/components/brand/avatar'

const ledgerRows = [
  {
    icon: ArrowDownLeft,
    tone: 'bg-gold text-gold-foreground',
    title: 'Tasca da Dona Rosa',
    meta: 'Recebido · hoje, 14:32',
    amount: '+ Kz 8.500,00',
  },
  {
    icon: ArrowUpRight,
    tone: 'bg-ink text-surface',
    title: 'Mercado do Kwanza',
    meta: 'Enviado · ontem, 09:10',
    amount: '− Kz 12.000,00',
  },
]

export function FeaturesBento() {
  return (
    <section id="funcionalidades" className="scroll-mt-20 bg-background">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">
              O que muda
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-[3.4rem]">
              Feito para o dinheiro que não para.
            </h2>
          </div>
          <p className="max-w-sm text-base leading-relaxed text-pretty text-muted-foreground lg:pb-1">
            Tudo o que precisas para mover, cobrar e conferir — sem saltar entre
            apps nem decifrar comprovativos.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-6 md:gap-5">
          <article className="relative overflow-hidden rounded-[2rem] bg-ink p-7 text-surface sm:p-9 md:col-span-4">
            <div aria-hidden="true" className="bg-dotgrid-light absolute inset-0 opacity-35" />
            <div className="relative">
              <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
                Receber
              </p>
              <h3 className="mt-4 max-w-md font-display text-3xl leading-[1] font-extrabold tracking-[-0.035em] text-balance sm:text-4xl">
                Um link. O dinheiro cai no teu IBAN.
              </h3>
              <p className="mt-4 max-w-md leading-relaxed text-pretty text-surface/70">
                Crias um link, partilhas no WhatsApp e o cliente paga com
                Multicaixa Express ou referência. A MoMenu faz o split no
                momento — o dinheiro não fica retido em nenhuma carteira.
              </p>

              <div
                aria-hidden="true"
                className="mt-9 rounded-2xl border border-surface/15 bg-surface/8 p-3.5 sm:p-4"
              >
                <div className="flex items-center gap-3">
                  <InitialsAvatar name="Ana Manuel" tone="gold" size="md" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-surface">Ana Manuel</p>
                    <p className="text-xs text-surface/55">Link · Flyer da loja</p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-[0.65rem] tracking-[0.14em] text-surface/50 uppercase">
                      No teu IBAN
                    </p>
                    <p className="font-display text-lg leading-tight font-extrabold tracking-[-0.02em] sm:text-xl">
                      Kz 14.406,00
                    </p>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between border-t border-dashed border-surface/15 pt-3">
                  <span className="font-mono text-[0.7rem] text-surface/50">Pago Kz 15.000 · 2% + 2%</span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-2.5 py-1 text-[0.7rem] font-bold text-gold-foreground">
                    Recebido
                    <ArrowUpRight className="size-3.5" strokeWidth={2.5} />
                  </span>
                </div>
              </div>
            </div>
          </article>

          <article className="flex flex-col rounded-[2rem] bg-gold p-7 text-gold-foreground sm:p-8 md:col-span-2">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-ink text-gold">
              <Link2 className="size-5" />
            </span>
            <h3 className="mt-5 font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-3xl">
              Links que fecham negócio.
            </h3>
            <p className="mt-3 leading-relaxed text-pretty text-gold-foreground/80">
              Valor fixo ou livre. Criaste, copiaste, partilhaste. O pagamento
              entra e o link fica marcado como pago.
            </p>

            <div aria-hidden="true" className="mt-auto pt-8">
              <div className="-rotate-[1.5deg] rounded-2xl bg-surface p-4 text-ink shadow-[0_18px_36px_-20px_rgba(17,22,27,0.55)]">
                <div className="flex items-center justify-between text-[0.65rem] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
                  <span>Cobrança</span>
                  <span className="inline-flex items-center gap-1.5 text-ink">
                    <span className="size-1.5 rounded-full bg-brand" />
                    Ativo
                  </span>
                </div>
                <p className="mt-3 font-display text-lg leading-tight font-bold tracking-[-0.02em]">
                  Flyer da loja
                </p>
                <div className="mt-3 flex items-end justify-between gap-3">
                  <span className="font-mono text-[0.7rem] text-muted-foreground">
                    /pagar/7k3m9x2p
                  </span>
                  <span className="font-display text-lg font-extrabold whitespace-nowrap">
                    Kz 25.000
                  </span>
                </div>
              </div>
            </div>
          </article>

          <article className="rounded-[2rem] border border-border bg-surface p-7 sm:p-9 md:col-span-3">
            <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-accent text-ink">
              <ReceiptText className="size-5" />
            </span>
            <h3 className="mt-5 font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-3xl">
              Extrato que se lê.
            </h3>
            <p className="mt-3 max-w-md leading-relaxed text-pretty text-muted-foreground">
              Cada movimento tem data, contraparte e referência. Filtra entradas
              e saídas ou exporta tudo em CSV quando precisares de fazer contas.
            </p>

            <div className="mt-7 overflow-hidden rounded-2xl border border-border bg-background/60">
              {ledgerRows.map((row, index) => {
                const Icon = row.icon
                return (
                  <div
                    key={row.title}
                    className={
                      index === 0
                        ? 'flex items-center gap-3 p-3.5'
                        : 'flex items-center gap-3 border-t border-border p-3.5'
                    }
                  >
                    <span
                      className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl ${row.tone}`}
                    >
                      <Icon className="size-4" strokeWidth={2.5} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">{row.title}</p>
                      <p className="text-xs text-muted-foreground">{row.meta}</p>
                    </div>
                    <p className="font-display text-sm font-bold whitespace-nowrap text-ink">
                      {row.amount}
                    </p>
                  </div>
                )
              })}
            </div>
          </article>

          <article className="relative overflow-hidden rounded-[2rem] bg-brand p-7 text-brand-foreground sm:p-9 md:col-span-3">
            <div aria-hidden="true" className="bg-stripes absolute inset-0 opacity-20" />
            <div className="relative flex h-full flex-col">
              <span className="inline-flex size-11 items-center justify-center rounded-2xl bg-brand-foreground text-brand">
                <LockKeyhole className="size-5" />
              </span>
              <h3 className="mt-5 font-display text-2xl leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-3xl">
                Cada cêntimo fica registado.
              </h3>
              <p className="mt-3 max-w-md leading-relaxed text-pretty text-brand-foreground/85">
                Cada pagamento fica registado com o valor pago, as taxas da MoMenu
                e do Paguei e o valor que caiu no teu IBAN. Extrato exportável em CSV.
              </p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-brand-foreground/30 pt-7 text-xs">
                <span className="font-mono tracking-wide text-brand-foreground/75">
                  REF · PG-7F3A9C21
                </span>
                <span className="inline-flex items-center gap-2 font-semibold">
                  <span aria-hidden="true" className="size-2 rounded-full bg-gold" />
                  Registo verificado
                </span>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
