import Link from 'next/link'
import { ArrowUpRight, Code2, Terminal, Webhook } from 'lucide-react'

const TOOLS = [
  { icon: Code2, label: 'API REST' },
  { icon: Webhook, label: 'Webhooks assinados' },
  { icon: Terminal, label: 'Servidor MCP' },
]

export function ForDevelopers() {
  return (
    <section id="developers" className="scroll-mt-20 border-b border-border py-14 sm:py-16">
      <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-[2rem] border border-ink bg-ink px-6 py-8 text-paper sm:px-10 sm:py-10">
          <div aria-hidden="true" className="bg-blueprint-dark absolute inset-0 opacity-60" />
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <p className="label-mono text-sun">Para developers</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] text-paper sm:text-3xl">
                Também tens uma API pronta a usar.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-paper/75 sm:text-base">
                API REST, checkout embutido, webhooks assinados e servidor MCP. Tudo o que precisas
                para automatizar cobranças está na documentação.
              </p>
              <ul className="mt-4 flex flex-wrap gap-2">
                {TOOLS.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="inline-flex items-center gap-2 rounded-full border border-paper/15 bg-paper/5 px-3 py-1.5 text-xs font-medium text-paper/85"
                  >
                    <Icon className="size-3.5 text-sun" aria-hidden="true" />
                    {label}
                  </li>
                ))}
              </ul>
            </div>
            <Link
              href="/docs"
              className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-paper px-5 text-sm font-bold text-ink transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              Ler documentação
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  )
}
