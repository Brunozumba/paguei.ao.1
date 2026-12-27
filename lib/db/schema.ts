import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  index,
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

export const profiles = pgTable('profiles', {
  id: text('id').primaryKey().default(sql`gen_random_uuid()::text`),
  userId: text('userId').notNull().unique(),
  tag: text('tag').notNull().unique(),
  phone: text('phone'),
  // Beneficiário M1 do split MoMenu: é para este IBAN que o valor de cada
  // pagamento é transferido automaticamente.
  payoutIban: text('payoutIban'),
  payoutName: text('payoutName'),
  payoutNif: text('payoutNif'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
})

export const paymentLinks = pgTable(
  'payment_links',
  {
    id: text('id').primaryKey().default(sql`gen_random_uuid()::text`),
    userId: text('userId').notNull(),
    slug: text('slug').notNull().unique(),
    title: text('title').notNull(),
    description: text('description'),
    amountCents: bigint('amountCents', { mode: 'number' }),
    status: text('status').notNull().default('active'),
    paidAt: timestamp('paidAt', { withTimezone: true }),
    paidByName: text('paidByName'),
    paidAmountCents: bigint('paidAmountCents', { mode: 'number' }),
    paymentReference: text('paymentReference'),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('payment_links_user_created_idx').on(table.userId, table.createdAt)],
)

export const momenuPayments = pgTable(
  'momenu_payments',
  {
    id: text('id').primaryKey().default(sql`gen_random_uuid()::text`),
    userId: text('userId').notNull(),
    kind: text('kind').notNull().default('link'),
    paymentLinkId: text('paymentLinkId'),
    method: text('method').notNull(),
    status: text('status').notNull().default('pending'),
    amountCents: bigint('amountCents', { mode: 'number' }).notNull(),
    phoneNumber: text('phoneNumber').notNull(),
    payerName: text('payerName'),
    idempotencyKey: text('idempotencyKey').notNull(),
    transactionId: text('transactionId'),
    operationId: text('operationId'),
    referenceNumber: text('referenceNumber'),
    entity: text('entity'),
    dueDate: text('dueDate'),
    invoiceUrl: text('invoiceUrl'),
    failureReason: text('failureReason'),
    // Split do marketplace: o líquido (bruto − 2% MoMenu) divide-se entre a
    // comissão do Paguei (M) e o IBAN do vendedor (M1).
    beneficiaryIban: text('beneficiaryIban'),
    beneficiaryName: text('beneficiaryName'),
    beneficiaryNif: text('beneficiaryNif'),
    feeCents: bigint('feeCents', { mode: 'number' }),
    netCents: bigint('netCents', { mode: 'number' }),
    platformFeeCents: bigint('platformFeeCents', { mode: 'number' }),
    beneficiaryCents: bigint('beneficiaryCents', { mode: 'number' }),
    splitStatus: text('splitStatus'),
    splitReason: text('splitReason'),
    platformInvoiceUrl: text('platformInvoiceUrl'),
    createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
    paidAt: timestamp('paidAt', { withTimezone: true }),
  },
  (table) => [
    uniqueIndex('momenu_payments_user_idempotency_idx').on(table.userId, table.idempotencyKey),
    uniqueIndex('momenu_payments_transaction_idx')
      .on(table.transactionId)
      .where(sql`"transactionId" IS NOT NULL`),
    index('momenu_payments_link_created_idx').on(table.paymentLinkId, table.createdAt),
    index('momenu_payments_user_created_idx').on(table.userId, table.createdAt),
  ],
)

export const momenuWebhookEvents = pgTable('momenu_webhook_events', {
  id: text('id').primaryKey(),
  event: text('event').notNull(),
  transactionId: text('transactionId'),
  paymentId: text('paymentId'),
  payload: text('payload').notNull(),
  receivedAt: timestamp('receivedAt', { withTimezone: true }).notNull().defaultNow(),
})
