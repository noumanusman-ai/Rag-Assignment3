import { relations } from "drizzle-orm/relations";
import { user, account, session, chatSession, chatMessage, document, documentChunk } from "./schema";

export const accountRelations = relations(account, ({one}) => ({
	user: one(user, {
		fields: [account.userId],
		references: [user.id]
	}),
}));

export const userRelations = relations(user, ({many}) => ({
	accounts: many(account),
	sessions: many(session),
	documents: many(document),
	chatSessions: many(chatSession),
}));

export const sessionRelations = relations(session, ({one}) => ({
	user: one(user, {
		fields: [session.userId],
		references: [user.id]
	}),
}));

export const chatMessageRelations = relations(chatMessage, ({one}) => ({
	chatSession: one(chatSession, {
		fields: [chatMessage.sessionId],
		references: [chatSession.id]
	}),
}));

export const chatSessionRelations = relations(chatSession, ({one, many}) => ({
	chatMessages: many(chatMessage),
	user: one(user, {
		fields: [chatSession.userId],
		references: [user.id]
	}),
}));

export const documentRelations = relations(document, ({one, many}) => ({
	user: one(user, {
		fields: [document.userId],
		references: [user.id]
	}),
	documentChunks: many(documentChunk),
}));

export const documentChunkRelations = relations(documentChunk, ({one}) => ({
	document: one(document, {
		fields: [documentChunk.documentId],
		references: [document.id]
	}),
}));