import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '@/lib/db'
import * as schema from '@/lib/db/schema'
import { provisionMerchant } from '@/lib/pay/provision'

const devOrigins = (
  process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000'
)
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

// The v0 preview proxy forwards to localhost:3000 and reports the public
// preview hostname in x-forwarded-host. Only these v0-owned hosts (and only in
// development) are derived per request, so the preview origin passes the CSRF
// origin check while any other origin stays rejected.
const V0_PREVIEW_HOST_SUFFIXES = ['.v0.build', '.v0.dev', '.vercel.run', '.vusercontent.net']

function v0PreviewOrigin(request?: Request): string | null {
  const forwardedHost = request?.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  if (!forwardedHost) return null
  const hostname = forwardedHost.replace(/:\d+$/, '').toLowerCase()
  if (!V0_PREVIEW_HOST_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) return null
  const forwardedProto = request?.headers.get('x-forwarded-proto')?.split(',')[0]?.trim()
  return `${forwardedProto === 'http' ? 'http' : 'https'}://${forwardedHost}`
}

const trustedOrigins = Array.from(
  new Set([
    ...devOrigins,
    ...vercelOrigins,
    ...v0Origins,
    ...(baseURL ? [baseURL] : []),
  ]),
)

async function resolveTrustedOrigins(request?: Request): Promise<string[]> {
  const extra = process.env.NODE_ENV === 'development' ? v0PreviewOrigin(request) : null
  return extra ? [...trustedOrigins, extra] : trustedOrigins
}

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
  trustedOrigins: resolveTrustedOrigins,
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
