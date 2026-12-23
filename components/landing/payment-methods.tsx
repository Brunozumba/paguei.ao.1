import Link from 'next/link'
import { ArrowRight, Check, Landmark, ReceiptText, Smartphone } from 'lucide-react'

const MCX_POINTS = [
  'Sem aplicação para o cliente instalar',
  'Confirmação em tempo real',
  'Ideal para vendas à distância',
]

const REFERENCE_POINTS = [
  'Funciona em qualquer ATM ou homebanking',
  'Referência válida durante 24 horas',
  'Ideal para quem não usa o telemóvel para pagar',
]

function Bullet({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      <span className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-current/15">
        <Check className="size-2.5" strokeWidth={3.5} aria-hidden="true" />
      </span>
      {children}
    </li>
  )
}

export function PaymentMethods() {
  return (
    <section
      id="formas-de-pagar"
      className="scroll-mt-20 border-b border-border bg-surface py-16 sm:py-24"
    >
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="label-mono text-brand">Formas de receber</p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-4xl">
            O teu cliente paga como mais gosta.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-pretty text-muted-foreground">
            Multicaixa Express ou referência bancária, sempre em Kwanzas. O cliente não precisa de
            instalar nada e tu recebes em segundos.
          </p>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          <article className="relative overflow-hidden rounded-[2rem] bg-ink p-6 text-paper sm:p-8">
            <div aria-hidden="true" className="bg-blueprint-dark absolute inset-0 opacity-70" />
            <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xs">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-brand text-brand-foreground">
                  <Smartphone className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em]">
                  Multicaixa Express
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-paper/75">
                  O cliente recebe o pedido no telemóvel, confirma com o PIN e o pagamento fica
                  concluído em segundos.
                </p>
                <ul className="mt-4 flex flex-col gap-2 text-paper/85">
                  {MCX_POINTS.map((point) => (
                    <Bullet key={point}>{point}</Bullet>
                  ))}
                </ul>
              </div>

              <div className="relative mx-auto w-[196px] shrink-0 sm:mx-0">
                <div className="rotate-2 rounded-[2rem] border-[6px] border-paper/15 bg-paper p-3 text-ink shadow-[0_24px_50px_-20px_rgba(0,0,0,0.7)]">
                  <span
                    aria-hidden="true"
                    className="mx-auto mb-3 block h-1.5 w-12 rounded-full bg-ink/15"
                  />
                  <div className="rounded-2xl bg-ink p-3 text-paper">
                    <p className="text-[0.6rem] tracking-wide text-paper/60 uppercase">
                      Pedido de pagamento
                    </p>
                    <p className="mt-1 font-display text-xl font-extrabold">Kz 15.000</p>
                    <p className="text-[0.65rem] text-paper/70">Loja da Ana · Consultoria</p>
                  </div>
                  <div className="relative mt-3 rounded-xl bg-money-soft px-3 py-2.5 text-center">
                    <span
                      aria-hidden="true"
                      className="animate-ping-ring absolute inset-0 rounded-xl border-2 border-money/60"
                    />
                    <p className="relative inline-flex items-center gap-1.5 text-xs font-bold text-money">
                      <Check className="size-3.5" strokeWidth={3} aria-hidden="true" />
                      Confirmar com PIN
                    </p>
                  </div>
                  <div aria-hidden="true" className="mt-3 flex items-center justify-center gap-2">
                    {[0, 1, 2, 3].map((dot) => (
                      <span key={dot} className="size-2 rounded-full bg-ink/15" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </article>

          <article className="relative overflow-hidden rounded-[2rem] bg-sun p-6 text-ink sm:p-8">
            <div className="relative flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
              <div className="max-w-xs">
                <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-ink text-sun">
                  <ReceiptText className="size-6" aria-hidden="true" />
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-[-0.03em]">
                  Referência bancária
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink/75">
                  O cliente paga a referência em qualquer ATM, Multicaixa ou homebanking — mesmo sem
                  ter Multicaixa Express.
                </p>
                <ul className="mt-4 flex flex-col gap-2 text-ink/85">
                  {REFERENCE_POINTS.map((point) => (
                    <Bullet key={point}>{point}</Bullet>
                  ))}
                </ul>
              </div>

              <div className="relative mx-auto w-[204px] shrink-0 sm:mx-0">
                <div className="-rotate-2 rounded-2xl border border-ink/10 bg-surface p-4 shadow-[0_24px_45px_-22px_rgba(20,22,28,0.45)]">
                  <p className="text-[0.62rem] font-semibold tracking-wide text-muted-foreground uppercase">
                    Referência de pagamento
                  </p>
                  <dl className="mt-3 grid gap-2 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted-foreground">Entidade</dt>
                      <dd className="font-mono font-semibold">12345</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-muted-foreground">Referência</dt>
                      <dd className="font-mono font-semibold">987 654 321</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2 border-t border-border pt-2">
                      <dt className="text-muted-foreground">Valor</dt>
                      <dd className="font-bold">Kz 15.000</dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-between rounded-lg bg-money-soft px-2.5 py-2 text-xs font-bold text-money">
                    <span>Prazo</span>
                    <span>24 horas</span>
                  </div>
                </div>
              </div>
            </div>
          </article>
        </div>

        <div className="mt-6 flex flex-col items-start gap-3 rounded-2xl border border-border bg-background px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="inline-flex items-start gap-2 text-sm font-medium text-ink sm:items-center">
            <Landmark className="mt-0.5 size-5 shrink-0 text-money sm:mt-0" aria-hidden="true" />
            E o dinheiro? Entra direto na tua conta bancária — o Paguei não retém saldo.
          </p>
          <Link
            href="#como-funciona"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-bold text-brand hover:underline"
          >
            Ver como funciona
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
