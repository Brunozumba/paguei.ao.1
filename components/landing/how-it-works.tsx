const steps = [
  {
    number: '01',
    title: 'Crias a tua conta',
    copy: 'Nome, email e uma palavra-passe. Em segundos tens um @paguei só teu e podes começar a cobrar.',
  },
  {
    number: '02',
    title: 'Indicas o teu IBAN',
    copy: 'Preenches o IBAN, o nome do beneficiário e o NIF. É para essa conta que cada pagamento é transferido automaticamente.',
  },
  {
    number: '03',
    title: 'Cobras com um link',
    copy: 'Crias um link com valor fixo ou livre e partilhas no WhatsApp. O cliente paga e o dinheiro cai na tua conta, com o split feito pela MoMenu.',
  },
]

export function HowItWorks() {
  return (
    <section id="como-funciona" className="scroll-mt-20 border-b border-border bg-surface">
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand uppercase">
            Como funciona
          </p>
          <h2 className="mt-3 font-display text-4xl leading-[0.98] font-extrabold tracking-[-0.04em] text-balance text-ink sm:text-5xl lg:text-[3.4rem]">
            Do primeiro toque ao «já está».
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-muted-foreground">
            Sem filas nem formulários intermináveis. O Paguei foi desenhado para
            resolver em três passos — e deixar-te seguir com o dia.
          </p>
        </div>

        <ol className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {steps.map((step) => (
            <li key={step.number} className="border-t-2 border-ink pt-6">
              <span className="font-display text-5xl leading-none font-extrabold tracking-[-0.05em] text-brand">
                {step.number}
              </span>
              <h3 className="mt-5 font-display text-2xl font-bold tracking-[-0.02em] text-ink">
                {step.title}
              </h3>
              <p className="mt-3 leading-relaxed text-pretty text-muted-foreground">
                {step.copy}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
