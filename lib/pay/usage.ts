import { and, desc, eq, gte, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { apiRequests, payPayments } from '@/lib/db/schema'
import { luandaDayKey } from './format'

export type DailyPoint = {
  day: string
  label: string
  value: number
  secondary: number
}

export type OverviewStats = {
  monthPaidCents: number
  monthPaidCount: number
  monthTotalCount: number
  pendingCount: number
  failedCount: number
  successRate: number
  daily: DailyPoint[]
}

function lastDays(days: number): Array<{ day: string; label: string }> {
  const result: Array<{ day: string; label: string }> = []
  const now = new Date()
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date(now.getTime() - index * 24 * 60 * 60 * 1000)
    result.push({
      day: luandaDayKey(date),
      label: new Intl.DateTimeFormat('pt-PT', { day: '2-digit', month: '2-digit' }).format(date),
    })
  }
  return result
}

export async function getOverviewStats(userId: string): Promise<OverviewStats> {
  const since = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)

  const [totalsRows, dailyRows] = await Promise.all([
    db
      .select({
        monthPaidCents: sql<string>`coalesce(sum(${payPayments.amountCents}) filter (where ${payPayments.status} = 'paid' and ${payPayments.paidAt} >= date_trunc('month', now() AT TIME ZONE 'Africa/Luanda') AT TIME ZONE 'Africa/Luanda'), 0)::text`,
        monthPaidCount: sql<number>`count(*) filter (where ${payPayments.status} = 'paid' and ${payPayments.paidAt} >= date_trunc('month', now() AT TIME ZONE 'Africa/Luanda') AT TIME ZONE 'Africa/Luanda')::int`,
        monthTotalCount: sql<number>`count(*) filter (where ${payPayments.createdAt} >= date_trunc('month', now() AT TIME ZONE 'Africa/Luanda') AT TIME ZONE 'Africa/Luanda')::int`,
        pendingCount: sql<number>`count(*) filter (where ${payPayments.status} = 'pending')::int`,
        failedCount: sql<number>`count(*) filter (where ${payPayments.status} = 'failed')::int`,
        paidCount: sql<number>`count(*) filter (where ${payPayments.status} = 'paid')::int`,
        settledCount: sql<number>`count(*) filter (where ${payPayments.status} in ('paid', 'failed'))::int`,
      })
      .from(payPayments)
      .where(eq(payPayments.userId, userId)),
    db
      .select({
        day: sql<string>`to_char(${payPayments.createdAt} AT TIME ZONE 'Africa/Luanda', 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
        paidCents: sql<string>`coalesce(sum(${payPayments.amountCents}) filter (where ${payPayments.status} = 'paid'), 0)::text`,
      })
      .from(payPayments)
      .where(and(eq(payPayments.userId, userId), gte(payPayments.createdAt, since)))
      .groupBy(sql`1`),
  ])

  const totals = totalsRows[0]
  const dailyMap = new Map(dailyRows.map((row) => [row.day, row]))
  const daily = lastDays(14).map(({ day, label }) => {
    const match = dailyMap.get(day)
    return {
      day,
      label,
      value: Number(match?.paidCents ?? 0),
      secondary: Number(match?.count ?? 0),
    }
  })

  const settled = Number(totals?.settledCount ?? 0)
  const paid = Number(totals?.paidCount ?? 0)

  return {
    monthPaidCents: Number(totals?.monthPaidCents ?? 0),
    monthPaidCount: Number(totals?.monthPaidCount ?? 0),
    monthTotalCount: Number(totals?.monthTotalCount ?? 0),
    pendingCount: Number(totals?.pendingCount ?? 0),
    failedCount: Number(totals?.failedCount ?? 0),
    successRate: settled > 0 ? Math.round((paid / settled) * 100) : 0,
    daily,
  }
}

export type ApiUsageSummary = {
  totalRequests: number
  successRequests: number
  errorRequests: number
  avgDurationMs: number
  daily: DailyPoint[]
  endpoints: Array<{ method: string; path: string; count: number; errors: number; avgMs: number }>
  recent: Array<{
    id: string
    method: string
    path: string
    status: number
    durationMs: number
    source: string
    createdAt: Date
  }>
}

export async function getApiUsage(userId: string): Promise<ApiUsageSummary> {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
  const dailySince = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)

  const [totalsRows, dailyRows, endpointRows, recentRows] = await Promise.all([
    db
      .select({
        total: sql<number>`count(*)::int`,
        success: sql<number>`count(*) filter (where ${apiRequests.status} < 400)::int`,
        avgMs: sql<number>`coalesce(avg(${apiRequests.durationMs}), 0)::int`,
      })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since))),
    db
      .select({
        day: sql<string>`to_char(${apiRequests.createdAt} AT TIME ZONE 'Africa/Luanda', 'YYYY-MM-DD')`,
        count: sql<number>`count(*)::int`,
        errors: sql<number>`count(*) filter (where ${apiRequests.status} >= 400)::int`,
      })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, dailySince)))
      .groupBy(sql`1`),
    db
      .select({
        method: apiRequests.method,
        path: apiRequests.path,
        count: sql<number>`count(*)::int`,
        errors: sql<number>`count(*) filter (where ${apiRequests.status} >= 400)::int`,
        avgMs: sql<number>`coalesce(avg(${apiRequests.durationMs}), 0)::int`,
      })
      .from(apiRequests)
      .where(and(eq(apiRequests.userId, userId), gte(apiRequests.createdAt, since)))
      .groupBy(apiRequests.method, apiRequests.path)
      .orderBy(desc(sql`count(*)`))
      .limit(12),
    db
      .select({
        id: apiRequests.id,
        method: apiRequests.method,
        path: apiRequests.path,
        status: apiRequests.status,
        durationMs: apiRequests.durationMs,
        source: apiRequests.source,
        createdAt: apiRequests.createdAt,
      })
      .from(apiRequests)
      .where(eq(apiRequests.userId, userId))
      .orderBy(desc(apiRequests.createdAt))
      .limit(25),
  ])

  const totals = totalsRows[0]
  const dailyMap = new Map(dailyRows.map((row) => [row.day, row]))
  const daily = lastDays(14).map(({ day, label }) => {
    const match = dailyMap.get(day)
    return {
      day,
      label,
      value: Number(match?.count ?? 0),
      secondary: Number(match?.errors ?? 0),
    }
  })

  const total = Number(totals?.total ?? 0)
  const success = Number(totals?.success ?? 0)

  return {
    totalRequests: total,
    successRequests: success,
    errorRequests: total - success,
    avgDurationMs: Math.round(Number(totals?.avgMs ?? 0)),
    daily,
    endpoints: endpointRows.map((row) => ({
      method: row.method,
      path: row.path,
      count: Number(row.count),
      errors: Number(row.errors),
      avgMs: Math.round(Number(row.avgMs)),
    })),
    recent: recentRows,
  }
}
