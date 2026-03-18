import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { chatSession } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';

export const GET: RequestHandler = async (event) => {
	const user = event.locals.user;
	if (!user) throw error(401, 'Unauthorized');

	const sessions = await db
		.select()
		.from(chatSession)
		.where(eq(chatSession.userId, user.id))
		.orderBy(desc(chatSession.updatedAt));

	return json(sessions);
};

export const POST: RequestHandler = async (event) => {
	const user = event.locals.user;
	if (!user) throw error(401, 'Unauthorized');

	const body = await event.request.json();
	const title = body.title || 'New Chat';
	const documentIds = Array.isArray(body.documentIds) ? body.documentIds : [];

	const id = crypto.randomUUID();
	const now = new Date();

	const [created] = await db
		.insert(chatSession)
		.values({
			id,
			userId: user.id,
			title,
			documentIds: JSON.stringify(documentIds),
			createdAt: now,
			updatedAt: now
		})
		.returning();

	return json(created, { status: 201 });
};
