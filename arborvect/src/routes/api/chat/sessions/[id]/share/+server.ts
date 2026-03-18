import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { chatSession } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';

function generateShareId(): string {
	const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
	let id = '';
	for (let i = 0; i < 12; i++) {
		id += chars[Math.floor(Math.random() * chars.length)];
	}
	return id;
}

// POST - Enable sharing (generate share link)
export const POST: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const [session] = await db
		.select()
		.from(chatSession)
		.where(and(eq(chatSession.id, params.id), eq(chatSession.userId, locals.user.id)))
		.limit(1);

	if (!session) throw error(404, 'Session not found');

	// If already shared, return existing link
	if (session.isShared && session.shareId) {
		return json({ shareId: session.shareId, isShared: true });
	}

	const shareId = generateShareId();

	await db
		.update(chatSession)
		.set({ shareId, isShared: true })
		.where(eq(chatSession.id, params.id));

	return json({ shareId, isShared: true }, { status: 201 });
};

// DELETE - Disable sharing (revoke share link)
export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) throw error(401, 'Unauthorized');

	const [session] = await db
		.select()
		.from(chatSession)
		.where(and(eq(chatSession.id, params.id), eq(chatSession.userId, locals.user.id)))
		.limit(1);

	if (!session) throw error(404, 'Session not found');

	await db
		.update(chatSession)
		.set({ shareId: null, isShared: false })
		.where(eq(chatSession.id, params.id));

	return json({ isShared: false });
};
