import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { user, document, chatSession } from '$lib/server/schema';
import { eq, count, sql } from 'drizzle-orm';

export const GET: RequestHandler = async ({ locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	if (locals.user.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const users = await db
		.select({
			id: user.id,
			name: user.name,
			email: user.email,
			emailVerified: user.emailVerified,
			image: user.image,
			bio: user.bio,
			role: user.role,
			createdAt: user.createdAt,
			updatedAt: user.updatedAt,
			documentCount: sql<number>`cast(count(distinct ${document.id}) as int)`,
			chatSessionCount: sql<number>`cast(count(distinct ${chatSession.id}) as int)`
		})
		.from(user)
		.leftJoin(document, eq(document.userId, user.id))
		.leftJoin(chatSession, eq(chatSession.userId, user.id))
		.groupBy(user.id);

	return json(users);
};
