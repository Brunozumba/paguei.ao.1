const audiences = [
  {
    label: 'Quem vende',
    title: 'Fecha a venda. Manda o link.',
    copy: 'A cliente escolheu, combinou e ficou de pagar depois. Criaste o link em segundos e o extrato guarda a referência.',
  },
  {
    label: 'Quem presta',
    title: 'Cobra o serviço sem correr atrás.',
    copy: 'Marcou, fez e entregou? Envia o link de pagamento pelo WhatsApp e deixa o pagamento entrar sem teres de pedir comprovativos.',
  },
  {
    label: 'Quem divide',
    title: 'Acerta contas sem trocos perdidos.',
    copy: 'A conta do almoço, a prenda do grupo, o combustível da boleia. Um @, um valor, e fica tudo certo na hora.',
  },
]

export function UseCases() {
  return (
    <section id="para-quem" className="relative scroll-mt-20 overflow-hidden bg-brand text-brand-foreground">
      <div aria-hidden="true" className="bg-stripes absolute inset-0 opacity-15" />
      <div className="relative mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-28">
        <div className="max-w-3xl">
          <p className="text-xs font-semibold tracking-[0.18em] text-brand-foreground/75 uppercase">
            Para quem é
          </p>
          <h2 className="mt-3 font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.045em] text-balance sm:text-5xl lg:text-[3.7rem]">
            Para quem faz acontecer.
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-pretty text-brand-foreground/85">
            Do mercado ao escritório, da loja de bairro à prestação de serviços:
            se há dinheiro para mover, o Paguei dá conta do recado.
          </p>
        </div>

        <div className="mt-14 grid gap-10 md:grid-cols-3 md:gap-8">
          {audiences.map((audience) => (
            <article
              key={audience.label}
              className="border-t border-brand-foreground/35 pt-6"
            >
              <p className="text-xs font-bold tracking-[0.18em] text-gold uppercase">
                {audience.label}
              </p>
              <h3 className="mt-4 font-display text-2xl leading-[1.05] font-bold tracking-[-0.025em] text-balance sm:text-[1.7rem]">
                {audience.title}
              </h3>
              <p className="mt-3 leading-relaxed text-pretty text-brand-foreground/85">
                {audience.copy}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
