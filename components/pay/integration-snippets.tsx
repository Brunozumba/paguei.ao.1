'use client'

import { useState } from 'react'
import { CodeBlock } from '@/components/pay/code-block'
import { cn } from '@/lib/utils'

type Snippet = { id: string; label: string; title: string; language: string; code: string }

export function IntegrationSnippets({ baseUrl }: { baseUrl: string }) {
  const snippets: Snippet[] = [
    {
      id: 'curl',
      label: 'cURL',
      title: 'POST /api/v1/payments',
      language: 'bash',
      code: `curl -X POST ${baseUrl}/api/v1/payments \\
  -H "Authorization: Bearer sk_live_..." \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: pedido-0001" \\
  -d '{
    "amount": 2500,
    "method": "mcx",
    "phone": "923456789",
    "description": "Consultoria",
    "reference": "ENC-1042"
  }'`,
    },
    {
      id: 'node',
      label: 'Node.js',
      title: 'criar-pagamento.ts',
      language: 'typescript',
      code: `const response = await fetch('${baseUrl}/api/v1/payments', {
  method: 'POST',
  headers: {
    Authorization: \`Bearer \${process.env.PAGUEI_SECRET_KEY}\`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    amount: 2500,
    method: 'mcx', // ou 'reference'
    phone: '923456789',
    description: 'Consultoria',
  }),
})

const payment = await response.json()
if (!response.ok) throw new Error(payment.error.message)
console.log(payment.id, payment.status)`,
    },
    {
      id: 'python',
      label: 'Python',
      title: 'criar_pagamento.py',
      language: 'python',
      code: `import os, requests

response = requests.post(
    "${baseUrl}/api/v1/payments",
    headers={"Authorization": f"Bearer {os.environ['PAGUEI_SECRET_KEY']}"},
    json={
        "amount": 2500,
        "method": "mcx",
        "phone": "923456789",
        "description": "Consultoria",
    },
    timeout=30,
)
payment = response.json()
print(payment["id"], payment["status"])`,
    },
    {
      id: 'mcp',
      label: 'MCP',
      title: 'mcp.json',
      language: 'json',
      code: `{
  "mcpServers": {
    "paguei": {
      "type": "http",
      "url": "${baseUrl}/api/mcp",
      "headers": {
        "Authorization": "Bearer sk_live_..."
      }
    }
  }
}`,
    },
    {
      id: 'embed',
      label: 'Iframe',
      title: 'checkout-embutido.html',
      language: 'html',
      code: `<iframe
  src="${baseUrl}/pagar/SEU-LINK?embed=1"
  title="Checkout Paguei"
  style="width:100%;max-width:480px;height:680px;border:0;border-radius:16px"
  loading="lazy"
></iframe>`,
    },
  ]

  const [active, setActive] = useState(snippets[0].id)
  const current = snippets.find((snippet) => snippet.id === active) ?? snippets[0]

  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Formas de integrar">
        {snippets.map((snippet) => (
          <button
            key={snippet.id}
            type="button"
            role="tab"
            aria-selected={active === snippet.id}
            onClick={() => setActive(snippet.id)}
            className={cn(
              'inline-flex h-8 items-center rounded-lg border px-3 text-xs font-medium transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              active === snippet.id
                ? 'border-ink bg-ink text-paper'
                : 'border-border bg-surface text-muted-foreground hover:text-ink',
            )}
          >
            {snippet.label}
          </button>
        ))}
      </div>
      <CodeBlock code={current.code} title={current.title} language={current.language} className="mt-3" />
    </div>
  )
}
