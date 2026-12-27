const amountFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const LUANDA_TIME_ZONE = 'Africa/Luanda'

export function formatKz(cents: number): string {
  const safe = Number.isFinite(cents) ? cents : 0
  return `Kz ${amountFormatter.format(safe / 100)}`
}

export function formatSignedKz(cents: number, direction: 'in' | 'out'): string {
  return `${direction === 'in' ? '+' : '−'} ${formatKz(cents)}`
}

export function formatCentsForInput(cents: number): string {
  return amountFormatter.format(cents / 100)
}

/**
 * Accepts the ways people in Angola type amounts: "12.500", "12500,50",
 * "1 250,00" or "Kz 1.250,00". Returns integer cêntimos, or null when invalid.
 */
export function parseKzToCents(raw: string): number | null {
  if (typeof raw !== 'string') return null

  const cleaned = raw.trim().replace(/kz/gi, '').replace(/\s/g, '')
  if (!cleaned || !/^[0-9.,]+$/.test(cleaned)) return null

  const lastComma = cleaned.lastIndexOf(',')
  const lastDot = cleaned.lastIndexOf('.')
  let normalized = cleaned

  if (lastComma >= 0 && lastDot >= 0) {
    const decimalIndex = Math.max(lastComma, lastDot)
    const integerPart = cleaned.slice(0, decimalIndex).replace(/[.,]/g, '')
    const decimalPart = cleaned.slice(decimalIndex + 1)
    if (!/^\d{1,2}$/.test(decimalPart)) return null
    normalized = `${integerPart || '0'}.${decimalPart}`
  } else if (lastComma >= 0) {
    const parts = cleaned.split(',')
    if (parts.length === 2 && parts[0].length > 0 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`
    } else if (parts.length > 1 && parts.every((part) => part.length === 3)) {
      normalized = parts.join('')
    } else {
      return null
    }
  } else if (lastDot >= 0) {
    const parts = cleaned.split('.')
    if (parts.length === 2 && parts[0].length > 0 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`
    } else if (parts.length > 1 && parts.slice(1).every((part) => part.length === 3)) {
      normalized = parts.join('')
    } else {
      return null
    }
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) return null

  const cents = Math.round(Number(normalized) * 100)
  if (!Number.isSafeInteger(cents) || cents < 0) return null
  return cents
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value)
}

const dayKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: LUANDA_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function luandaDayKey(value: Date | string): string {
  return dayKeyFormatter.format(toDate(value))
}

const shortDateFormatter = new Intl.DateTimeFormat('pt-PT', {
  timeZone: LUANDA_TIME_ZONE,
  day: '2-digit',
  month: 'short',
})

const timeFormatter = new Intl.DateTimeFormat('pt-PT', {
  timeZone: LUANDA_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
})

const longDateFormatter = new Intl.DateTimeFormat('pt-PT', {
  timeZone: LUANDA_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const dayMonthFormatter = new Intl.DateTimeFormat('pt-PT', {
  timeZone: LUANDA_TIME_ZONE,
  day: 'numeric',
  month: 'long',
})

const monthYearFormatter = new Intl.DateTimeFormat('pt-PT', {
  timeZone: LUANDA_TIME_ZONE,
  month: 'long',
  year: 'numeric',
})

export function formatDateTime(value: Date | string): string {
  const date = toDate(value)
  return `${shortDateFormatter.format(date).replace(/\.$/, '')} · ${timeFormatter.format(date)}`
}

export function formatTime(value: Date | string): string {
  return timeFormatter.format(toDate(value))
}

export function formatDateLong(value: Date | string): string {
  return longDateFormatter.format(toDate(value))
}

export function formatDayMonth(value: Date | string): string {
  return dayMonthFormatter.format(toDate(value))
}

export function formatMonthYear(value: Date | string): string {
  const formatted = monthYearFormatter.format(toDate(value))
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

export function formatDayLabel(
  value: Date | string,
  now: Date = new Date(),
): string {
  const date = toDate(value)
  const key = luandaDayKey(date)
  const todayKey = luandaDayKey(now)
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000)
  if (key === todayKey) return 'Hoje'
  if (key === luandaDayKey(yesterday)) return 'Ontem'
  return longDateFormatter.format(date)
}

export function luandaHour(now: Date = new Date()): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: LUANDA_TIME_ZONE,
    hour: '2-digit',
    hour12: false,
  }).formatToParts(now)
  return Number(parts.find((part) => part.type === 'hour')?.value ?? 12)
}

export function greeting(now: Date = new Date()): string {
  const hour = luandaHour(now)
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

export function initials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) return 'P'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const SPLIT_STATUS_LABELS: Record<string, string> = {
  pending: 'Repasse pendente',
  processing: 'Repasse em processamento',
  completed: 'Repasse concluído',
  partial: 'Repasse parcial',
  failed: 'Repasse falhou',
}

export function splitStatusLabel(status: string | null): string | null {
  if (!status) return null
  return SPLIT_STATUS_LABELS[status] ?? status
}
