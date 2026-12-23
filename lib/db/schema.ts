import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').default('user'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

export const merchants = pgTable(
  'pay_merchants',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    name: text('name').notNull(),
    handle: text('handle').notNull(),
    phone: text('phone'),
    website: text('website'),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('pay_merchants_user_idx').on(table.userId),
    uniqueIndex('pay_merchants_handle_idx').on(table.handle),
  ],
)

export const apiKeys = pgTable(
  'pay_api_keys',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    name: text('name').notNull(),
    secretKey: text('secretKey').notNull(),
    publishableKey: text('publishableKey').notNull(),
    lastFour: text('lastFour').notNull(),
    status: text('status').notNull().default('active'),
    lastUsedAt: timestamp('lastUsedAt', { withTimezone: true }),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('pay_api_keys_secret_idx').on(table.secretKey),
    uniqueIndex('pay_api_keys_publishable_idx').on(table.publishableKey),
    index('pay_api_keys_user_idx').on(table.userId, table.createdAt),
  ],
)

export const payLinks = pgTable(
  'pay_links',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    description: text('description'),
    amountCents: bigint('amountCents', { mode: 'number' }),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('pay_links_slug_idx').on(table.slug),
    index('pay_links_user_idx').on(table.userId, table.createdAt),
  ],
)

export const payPayments = pgTable(
  'pay_payments',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    linkId: text('linkId'),
    apiKeyId: text('apiKeyId'),
    source: text('source').notNull().default('dashboard'),
    method: text('method').notNull(),
    status: text('status').notNull().default('pending'),
    amountCents: bigint('amountCents', { mode: 'number' }).notNull(),
    description: text('description').notNull(),
    reference: text('reference'),
    phoneNumber: text('phoneNumber').notNull(),
    customerName: text('customerName'),
    customerNif: text('customerNif'),
    customerEmail: text('customerEmail'),
    metadata: text('metadata'),
    idempotencyKey: text('idempotencyKey'),
    momenuTransactionId: text('momenuTransactionId'),
    momenuOperationId: text('momenuOperationId'),
    referenceNumber: text('referenceNumber'),
    entity: text('entity'),
    dueDate: text('dueDate'),
    invoiceUrl: text('invoiceUrl'),
    failureReason: text('failureReason'),
    paidAt: timestamp('paidAt', { withTimezone: true }),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('pay_payments_user_idempotency_idx')
      .on(table.userId, table.idempotencyKey)
      .where(sql`"idempotencyKey" IS NOT NULL`),
    uniqueIndex('pay_payments_momenu_tx_idx')
      .on(table.momenuTransactionId)
      .where(sql`"momenuTransactionId" IS NOT NULL`),
    index('pay_payments_user_created_idx').on(table.userId, table.createdAt),
    index('pay_payments_link_idx').on(table.linkId, table.createdAt),
  ],
)

export const webhookEndpoints = pgTable(
  'pay_webhook_endpoints',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    url: text('url').notNull(),
    description: text('description'),
    secret: text('secret').notNull(),
    events: text('events').notNull(),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('pay_webhooks_user_idx').on(table.userId, table.createdAt)],
)

export const webhookDeliveries = pgTable(
  'pay_webhook_deliveries',
  {
    id: text('id').primaryKey(),
    endpointId: text('endpointId').notNull(),
    userId: text('userId').notNull(),
    eventId: text('eventId').notNull(),
    event: text('event').notNull(),
    url: text('url').notNull(),
    payload: text('payload').notNull(),
    statusCode: integer('statusCode'),
    success: boolean('success').notNull().default(false),
    error: text('error'),
    durationMs: integer('durationMs'),
    attempts: integer('attempts').notNull().default(1),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('pay_webhook_deliveries_user_idx').on(table.userId, table.createdAt),
    index('pay_webhook_deliveries_endpoint_idx').on(table.endpointId, table.createdAt),
  ],
)

export const apiRequests = pgTable(
  'pay_api_requests',
  {
    id: text('id').primaryKey(),
    userId: text('userId').notNull(),
    apiKeyId: text('apiKeyId'),
    source: text('source').notNull().default('api'),
    method: text('method').notNull(),
    path: text('path').notNull(),
    status: integer('status').notNull(),
    durationMs: integer('durationMs').notNull().default(0),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('pay_api_requests_user_idx').on(table.userId, table.createdAt)],
)

export const inboundEvents = pgTable('pay_inbound_events', {
  id: text('id').primaryKey(),
  event: text('event').notNull(),
  paymentId: text('paymentId'),
  transactionId: text('transactionId'),
  payload: text('payload').notNull(),
  receivedAt: timestamp('receivedAt', { withTimezone: true }).notNull().defaultNow(),
})
