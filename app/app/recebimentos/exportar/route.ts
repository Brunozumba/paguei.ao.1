import { getOptionalSession } from '@/lib/paguei/account'
import { luandaDayKey, splitStatusLabel } from '@/lib/paguei/format'
import { getReceivedPayments } from '@/lib/paguei/queries'

const LUANDA_TIME_ZONE = 'Africa/Luanda'

function csvDate(value: Date): string {
  const parts = new Intl.DateTimeFormat('pt-PT', {
    timeZone: LUANDA_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(value)

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? ''

  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`
}

function csvAmount(cents: number): string {
  return (cents / 100).toFixed(2).replace('.', ',')
}

function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? '' : String(value)
  // Neutralise spreadsheet formulas in user-provided text before Excel opens it.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}

export async function GET() {
  const session = await getOptionalSession().catch(() => null)
  if (!session?.user) {
    return new Response('Não autorizado.', { status: 401 })
  }

  try {
    const rows = await getReceivedPayments(session.user.id, { limit: 10000 })

    const header = [
      'Data',
      'Descrição',
      'Método',
      'Valor pago (Kz)',
      'Taxa MoMenu (Kz)',
      'Comissão Paguei (Kz)',
      'Recebido (Kz)',
      'Estado do repasse',
      'Referência',
      'Telefone',
    ]

    const lines = [header.map(csvCell).join(';')]

    for (const row of rows) {
      const fees = (row.feeCents ?? 0) + (row.platformFeeCents ?? 0)
      const received = row.beneficiaryCents ?? row.amountCents - fees
      lines.push(
        [
          csvCell(row.paidAt ? csvDate(row.paidAt) : ''),
          csvCell(row.linkTitle ?? 'Pagamento recebido'),
          csvCell(row.method === 'reference' ? 'Referência bancária' : 'Multicaixa Express'),
          csvCell(csvAmount(row.amountCents)),
          csvCell(csvAmount(row.feeCents ?? 0)),
          csvCell(csvAmount(row.platformFeeCents ?? 0)),
          csvCell(csvAmount(received)),
          csvCell(splitStatusLabel(row.splitStatus) ?? ''),
          csvCell(row.referenceNumber ?? row.transactionId ?? ''),
          csvCell(row.phoneNumber),
        ].join(';'),
      )
    }

    const csv = `\uFEFF${lines.join('\r\n')}\r\n`
    const filename = `paguei-recebimentos-${luandaDayKey(new Date())}.csv`

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('[paguei] export-csv', error)
    return new Response('Não foi possível exportar os recebimentos agora.', { status: 500 })
  }
}
