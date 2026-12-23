import { NextResponse } from 'next/server'
import { isMomenuConfigured } from '@/lib/momenu/client'
import { runApiHandler, type ApiContext } from '@/lib/pay/api-auth'
import { createLinkForUser, getLinkForUser, listLinksForUser, serializeLink } from '@/lib/pay/links'
import {
  createPayment,
  getPaymentForUser,
  listPaymentsForUser,
  serializePayment,
} from '@/lib/pay/payments'
import { baseUrlFromRequest } from '@/lib/pay/url'
import { validateLinkPayload, validatePaymentPayload } from '@/lib/pay/validate'
import { WEBHOOK_EVENTS } from '@/lib/pay/constants'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const PROTOCOL_VERSION = '2025-06-18'

const TOOLS = [
  {
    name: 'create_payment',
    description:
      'Cria uma cobrança em Kwanzas (AOA). method "mcx" envia um pedido Multicaixa Express para o telemóvel do cliente; method "reference" gera uma referência bancária (entidade, referência, prazo). O dinheiro é liquidado diretamente na conta bancária do comerciante.',
    inputSchema: {
      type: 'object',
      properties: {
        amount: { type: 'number', description: 'Valor em Kwanzas, ex.: 5000 ou 2500.50. Mínimo 100 Kz.' },
        method: { type: 'string', enum: ['mcx', 'reference'], default: 'mcx' },
        phone: { type: 'string', description: 'Telemóvel angolano do cliente, ex.: 923456789.' },
        description: { type: 'string', description: 'Descrição que aparece na fatura.' },
        reference: { type: 'string', description: 'Referência livre para reconciliação.' },
        customer: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            nif: { type: 'string' },
            email: { type: 'string' },
          },
        },
        metadata: { type: 'object', description: 'Metadados livres (máx. 4 KB).' },
        idempotencyKey: { type: 'string' },
      },
      required: ['amount', 'phone'],
    },
  },
  {
    name: 'get_payment',
    description: 'Consulta o estado atual de um pagamento pelo id (pay_...).',
    inputSchema: {
      type: 'object',
      properties: { id: { type: 'string' } },
      required: ['id'],
    },
  },
  {
    name: 'list_payments',
    description: 'Lista os pagamentos mais recentes do comerciante.',
    inputSchema: {
      type: 'object',
      properties: {
        status: { type: 'string', enum: ['pending', 'paid', 'failed'] },
        limit: { type: 'integer', minimum: 1, maximum: 50 },
      },
    },
  },
  {
    name: 'create_payment_link',
    description: 'Cria uma cobrança com link/checkout alojado e checkout embutível (iframe).',
    inputSchema: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        description: { type: 'string' },
        amount: { type: 'number', description: 'Valor fixo em Kwanza. Omite para valor livre.' },
      },
      required: ['title'],
    },
  },
  {
    name: 'list_payment_links',
    description: 'Lista as cobranças (links de pagamento) do comerciante.',
    inputSchema: { type: 'object', properties: {} },
  },
]

function rpcResult(id: unknown, result: unknown) {
  return NextResponse.json({ jsonrpc: '2.0', id: id ?? null, result })
}

function rpcError(id: unknown, code: number, message: string) {
  return NextResponse.json({ jsonrpc: '2.0', id: id ?? null, error: { code, message } })
}

function toolText(payload: unknown, isError = false) {
  return {
    content: [{ type: 'text', text: typeof payload === 'string' ? payload : JSON.stringify(payload, null, 2) }],
    ...(isError ? { isError: true } : {}),
  }
}

async function callTool(
  name: string,
  args: Record<string, unknown>,
  ctx: ApiContext,
  request: Request,
): Promise<unknown> {
  const baseUrl = baseUrlFromRequest(request)

  if (name === 'create_payment') {
    const parsed = validatePaymentPayload(args)
    if (!parsed.ok) return toolText(`${parsed.code}: ${parsed.message}`, true)
    if (!isMomenuConfigured()) return toolText('O motor Multicaixa ainda não está configurado.', true)
    const result = await createPayment({
      userId: ctx.userId,
      apiKeyId: ctx.apiKeyId,
      source: 'mcp',
      method: parsed.data.method,
      amountCents: parsed.data.amountCents,
      phone: parsed.data.phone,
      description: parsed.data.description,
      reference: parsed.data.reference,
      customer: parsed.data.customer,
      metadata: parsed.data.metadata,
      idempotencyKey: parsed.data.idempotencyKey,
    })
    if (!result.ok) return toolText(`${result.code}: ${result.error}`, true)
    return toolText(serializePayment(result.payment))
  }

  if (name === 'get_payment') {
    const id = typeof args.id === 'string' ? args.id : ''
    if (!id) return toolText('Indica o id do pagamento.', true)
    const payment = await getPaymentForUser(ctx.userId, id)
    if (!payment) return toolText('PAYMENT_NOT_FOUND: pagamento não encontrado.', true)
    return toolText(serializePayment(payment))
  }

  if (name === 'list_payments') {
    const status = typeof args.status === 'string' ? args.status : null
    const limit = typeof args.limit === 'number' ? args.limit : 20
    const rows = await listPaymentsForUser(ctx.userId, { status, limit })
    return toolText({ object: 'list', data: rows.map(serializePayment) })
  }

  if (name === 'create_payment_link') {
    const parsed = validateLinkPayload(args)
    if (!parsed.ok) return toolText(`${parsed.code}: ${parsed.message}`, true)
    const link = await createLinkForUser(ctx.userId, parsed.data)
    const serialized = serializeLink(link, baseUrl)
    return toolText({
      ...serialized,
      embedSnippet: `<iframe src="${serialized.url}?embed=1" style="width:100%;max-width:480px;height:640px;border:0" title="${serialized.title}"></iframe>`,
    })
  }

  if (name === 'list_payment_links') {
    const links = await listLinksForUser(ctx.userId)
    return toolText({ object: 'list', data: links.map((link) => serializeLink(link, baseUrl)) })
  }

  return toolText(`Ferramenta desconhecida: ${name}`, true)
}

async function handleRpc(request: Request, ctx: ApiContext): Promise<Response> {
  let body: unknown
  try {
    body = await request.json()
  } catch {
    return rpcError(null, -32700, 'Parse error: JSON inválido.')
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return rpcError(null, -32600, 'Invalid Request.')
  }

  const message = body as Record<string, unknown>
  const id = message.id
  const method = typeof message.method === 'string' ? message.method : ''
  const params = (message.params as Record<string, unknown> | undefined) ?? {}

  if (!method) return rpcError(id, -32600, 'Invalid Request: method em falta.')

  if (method.startsWith('notifications/')) {
    return new Response(null, { status: 202 })
  }

  if (method === 'initialize') {
    return rpcResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: 'Paguei MCP', version: '1.0.0' },
      instructions:
        `Servidor MCP do Paguei, plataforma de pagamentos angolana. Usa create_payment para cobrar por Multicaixa Express (method "mcx") ou referência bancária (method "reference"). Valores em Kwanzas (AOA). Eventos disponíveis por webhook: ${WEBHOOK_EVENTS.join(', ')}.`,
    })
  }

  if (method === 'ping') {
    return rpcResult(id, {})
  }

  if (method === 'tools/list') {
    return rpcResult(id, { tools: TOOLS })
  }

  if (method === 'tools/call') {
    const name = typeof params.name === 'string' ? params.name : ''
    const args =
      params.arguments && typeof params.arguments === 'object' && !Array.isArray(params.arguments)
        ? (params.arguments as Record<string, unknown>)
        : {}
    if (!name) return rpcError(id, -32602, 'Invalid params: name em falta.')
    const result = await callTool(name, args, ctx, request)
    return rpcResult(id, result)
  }

  if (method === 'resources/list') {
    return rpcResult(id, { resources: [] })
  }
  if (method === 'prompts/list') {
    return rpcResult(id, { prompts: [] })
  }

  return rpcError(id, -32601, `Method not found: ${method}`)
}

export async function POST(request: Request) {
  return runApiHandler(request, (ctx) => handleRpc(request, ctx), {
    source: 'mcp',
    path: '/api/mcp',
  })
}

export async function GET() {
  return NextResponse.json(
    {
      name: 'Paguei MCP',
      transport: 'streamable-http',
      endpoint: '/api/mcp',
      auth: 'Authorization: Bearer sk_live_...',
      docs: '/docs#mcp',
    },
    { status: 200 },
  )
}
