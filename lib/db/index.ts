import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as typeof globalThis & {
  __pagueiPool?: Pool
}

const pool =
  globalForDb.__pagueiPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    keepAlive: true,
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.__pagueiPool = pool
}

export const db = drizzle(pool, { schema })
export { pool }
