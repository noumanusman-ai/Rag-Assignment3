import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { chatSession, chatMessage } from '$lib/server/schema';
import { eq, and, asc } from 'drizzle-orm';

export const GET: RequestHandler = async (event) => {
	const user = event.locals.user;
	if (!user) throw error(401, 'Unauthorized');

	const sessionId = event.params.id;

	// Verify session belongs to user
	const [session] = await db
		.select()
		.from(chatSession)
		.where(and(eq(chatSession.id, sessionId), eq(chatSession.userId, user.id)))
		.limit(1);

	if (!session) throw error(404, 'Session not found');

	const messages = await db
		.select()
		.from(chatMessage)
		.where(eq(chatMessage.sessionId, sessionId))
		.orderBy(asc(chatMessage.createdAt));

	return json(messages);
};
