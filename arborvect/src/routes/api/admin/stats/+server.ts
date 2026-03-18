import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { user, document, documentChunk, chatSession, chatMessage } from '$lib/server/schema';
import { count } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	if (locals.user.role !== 'admin') {
		return json({ error: 'Forbidden: admin access required' }, { status: 403 });
	}

	try {
		const [users, documents, chunks, chatSessions, chatMessages] = await Promise.all([
			db.select({ count: count() }).from(user),
			db.select({ count: count() }).from(document),
			db.select({ count: count() }).from(documentChunk),
			db.select({ count: count() }).from(chatSession),
			db.select({ count: count() }).from(chatMessage)
		]);

		return json({
			users: users[0].count,
			documents: documents[0].count,
			chunks: chunks[0].count,
			chatSessions: chatSessions[0].count,
			chatMessages: chatMessages[0].count
		});
	} catch (err) {
		console.error('[Admin] Failed to fetch stats:', (err as Error).message);
		return json({ error: 'Failed to load system stats' }, { status: 500 });
	}
};
