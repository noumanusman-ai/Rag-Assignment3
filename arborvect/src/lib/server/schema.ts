import { pgTable, text, timestamp, boolean, integer, unique, foreignKey, customType, index } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// ── Custom pgvector type ──────────────────────────────────────────

const vector = customType<{ data: number[] }>({
	dataType() {
		return 'vector(384)';
	},
	toDriver(value: number[]) {
		return `[${value.join(',')}]`;
	},
	fromDriver(value: unknown) {
		if (typeof value === 'string') {
			return value
				.slice(1, -1)
				.split(',')
				.map(Number);
		}
		return value as number[];
	}
});

// ── Auth tables (Better Auth) ──────────────────────────────────────

export const user = pgTable('user', {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	email: text().notNull(),
	emailVerified: boolean('email_verified').default(false).notNull(),
	image: text(),
	bio: text(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow().notNull(),
	role: text().default('user').notNull()
}, (table) => [
	unique('user_email_unique').on(table.email)
]);

export const account = pgTable('account', {
	id: text().primaryKey().notNull(),
	accountId: text('account_id').notNull(),
	providerId: text('provider_id').notNull(),
	userId: text('user_id').notNull(),
	accessToken: text('access_token'),
	refreshToken: text('refresh_token'),
	idToken: text('id_token'),
	accessTokenExpiresAt: timestamp('access_token_expires_at', { mode: 'date' }),
	refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { mode: 'date' }),
	scope: text(),
	password: text(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow().notNull()
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: 'account_user_id_user_id_fk'
	}).onDelete('cascade')
]);

export const session = pgTable('session', {
	id: text().primaryKey().notNull(),
	expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
	token: text().notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow().notNull(),
	ipAddress: text('ip_address'),
	userAgent: text('user_agent'),
	userId: text('user_id').notNull()
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: 'session_user_id_user_id_fk'
	}).onDelete('cascade'),
	unique('session_token_unique').on(table.token)
]);

export const verification = pgTable('verification', {
	id: text().primaryKey().notNull(),
	identifier: text().notNull(),
	value: text().notNull(),
	expiresAt: timestamp('expires_at', { mode: 'date' }).notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow()
});

// ── App tables ─────────────────────────────────────────────────────

export const document = pgTable('document', {
	id: text().primaryKey().notNull(),
	userId: text('user_id').notNull(),
	title: text().notNull(),
	filename: text().notNull(),
	size: integer().notNull(),
	chunkCount: integer('chunk_count').default(0).notNull(),
	status: text().default('pending').notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull()
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: 'document_user_id_user_id_fk'
	}).onDelete('cascade')
]);

export const documentChunk = pgTable('document_chunk', {
	id: text().primaryKey().notNull(),
	documentId: text('document_id').notNull(),
	content: text().notNull(),
	embedding: vector('embedding'),
	chunkIndex: integer('chunk_index').notNull(),
	startOffset: integer('start_offset').notNull(),
	endOffset: integer('end_offset').notNull(),
	sentenceCount: integer('sentence_count').notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull()
}, (table) => [
	foreignKey({
		columns: [table.documentId],
		foreignColumns: [document.id],
		name: 'document_chunk_document_id_document_id_fk'
	}).onDelete('cascade')
]);

export const chatSession = pgTable('chat_session', {
	id: text().primaryKey().notNull(),
	userId: text('user_id').notNull(),
	title: text().default('New Chat').notNull(),
	documentIds: text('document_ids').default('[]').notNull(),
	shareId: text('share_id').unique(),
	isShared: boolean('is_shared').default(false).notNull(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull(),
	updatedAt: timestamp('updated_at', { mode: 'date' }).defaultNow().notNull()
}, (table) => [
	foreignKey({
		columns: [table.userId],
		foreignColumns: [user.id],
		name: 'chat_session_user_id_user_id_fk'
	}).onDelete('cascade')
]);

export const chatMessage = pgTable('chat_message', {
	id: text().primaryKey().notNull(),
	sessionId: text('session_id').notNull(),
	parentId: text('parent_id'),
	role: text().notNull(),
	content: text().notNull(),
	sources: text(),
	createdAt: timestamp('created_at', { mode: 'date' }).defaultNow().notNull()
}, (table) => [
	foreignKey({
		columns: [table.sessionId],
		foreignColumns: [chatSession.id],
		name: 'chat_message_session_id_chat_session_id_fk'
	}).onDelete('cascade')
]);

// ── Relations ──────────────────────────────────────────────────────

export const userRelations = relations(user, ({ many }) => ({
	accounts: many(account),
	sessions: many(session),
	documents: many(document),
	chatSessions: many(chatSession)
}));

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, { fields: [account.userId], references: [user.id] })
}));

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, { fields: [session.userId], references: [user.id] })
}));

export const documentRelations = relations(document, ({ one, many }) => ({
	user: one(user, { fields: [document.userId], references: [user.id] }),
	documentChunks: many(documentChunk)
}));

export const documentChunkRelations = relations(documentChunk, ({ one }) => ({
	document: one(document, { fields: [documentChunk.documentId], references: [document.id] })
}));

export const chatSessionRelations = relations(chatSession, ({ one, many }) => ({
	user: one(user, { fields: [chatSession.userId], references: [user.id] }),
	chatMessages: many(chatMessage)
}));

export const chatMessageRelations = relations(chatMessage, ({ one, many }) => ({
	chatSession: one(chatSession, { fields: [chatMessage.sessionId], references: [chatSession.id] }),
	parent: one(chatMessage, { fields: [chatMessage.parentId], references: [chatMessage.id], relationName: 'messageTree' }),
	children: many(chatMessage, { relationName: 'messageTree' })
}));
