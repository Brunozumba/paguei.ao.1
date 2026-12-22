import { getOptionalSession } from '@/lib/paguei/account'
import { luandaDayKey } from '@/lib/paguei/format'
import {
  getTransactions,
  TRANSACTION_TYPE_LABELS,
} from '@/lib/paguei/queries'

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
    const rows = await getTransactions(session.user.id, { filter: 'all', limit: 10000 })

    const header = [
      'Data',
      'Descrição',
      'Tipo',
      'Direção',
      'Valor (Kz)',
      'Referência',
      'Contraparte',
      'Tag',
    ]

    const lines = [header.map(csvCell).join(';')]

    for (const row of rows) {
      lines.push(
        [
          csvCell(csvDate(row.createdAt)),
          csvCell(row.description),
          csvCell(TRANSACTION_TYPE_LABELS[row.type] ?? row.type),
          csvCell(row.direction === 'in' ? 'Entrada' : 'Saída'),
          csvCell(csvAmount(row.amountCents)),
          csvCell(row.reference),
          csvCell(row.counterpartyName ?? ''),
          csvCell(row.counterpartyTag ? `@${row.counterpartyTag}` : ''),
        ].join(';'),
      )
    }

    const csv = `\uFEFF${lines.join('\r\n')}\r\n`
    const filename = `paguei-extrato-${luandaDayKey(new Date())}.csv`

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
    return new Response('Não foi possível exportar o extrato agora.', { status: 500 })
  }
}
