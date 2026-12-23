import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { DevTabs } from '@/components/app/dev-tabs'
import { PageHeader } from '@/components/app/page-header'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

export default function DevelopersLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        eyebrow="Developer"
        title="Desenvolvedores"
        description="As tuas chaves de API, webhooks assinados, consumo em tempo real e todas as formas de integrar o Paguei."
        action={
          <Link
            href="/docs"
            target="_blank"
            className={cn(buttonVariants({ variant: 'outline' }), 'h-10 gap-2 rounded-lg px-3.5')}
          >
            <BookOpen className="size-4" />
            Documentação
          </Link>
        }
      />
      <DevTabs />
      {children}
    </div>
  )
}
