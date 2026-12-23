import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { provisionMerchant } from '@/lib/pay/provision'

const devOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:3000')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const vercelOrigins = [
  process.env.VERCEL_URL,
  process.env.VERCEL_BRANCH_URL,
  process.env.VERCEL_PROJECT_PRODUCTION_URL,
]
  .filter((host): host is string => Boolean(host))
  .map((host) => (host.startsWith('http') ? host : `https://${host}`))

const v0Origins = Array.from(
  new Set(
    [process.env.V0_RUNTIME_URL, process.env.V0_PREVIEW_URL, process.env.V0_PROJECT_URL]
      .filter((url): url is string => Boolean(url))
      .map((url) => {
        try {
          return new URL(url).origin
        } catch {
          return url
        }
      }),
  ),
)

const baseURL =
  process.env.BETTER_AUTH_URL ??
  (process.env.V0_RUNTIME_URL
    ? process.env.V0_RUNTIME_URL.startsWith('http')
      ? process.env.V0_RUNTIME_URL
      : `https://${process.env.V0_RUNTIME_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : undefined)

const trustedOrigins = Array.from(
  new Set([
    ...devOrigins,
    ...vercelOrigins,
    ...v0Origins,
    ...(baseURL ? [baseURL] : []),
  ]),
)

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  user: {
    additionalFields: {
      role: { type: 'string', required: false, defaultValue: 'user', input: false },
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  databaseHooks: {
    user: {
      create: {
        // Every new account gets a merchant workspace and a live API key pair.
        after: async (createdUser) => {
          try {
            await provisionMerchant({
              id: createdUser.id,
              name: createdUser.name,
              email: createdUser.email,
            })
          } catch (error) {
            console.error('[auth] merchant provisioning failed', error)
          }
        },
      },
    },
  },
  ...(baseURL ? { baseURL } : {}),
  trustedOrigins,
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
