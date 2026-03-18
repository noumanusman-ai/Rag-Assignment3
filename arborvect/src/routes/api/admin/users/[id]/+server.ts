import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { user } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const PATCH: RequestHandler = async ({ params, request, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	if (locals.user.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const { role } = await request.json();

	if (!role || !['user', 'admin'].includes(role)) {
		return json({ error: 'Invalid role. Must be "user" or "admin".' }, { status: 400 });
	}

	const [updated] = await db
		.update(user)
		.set({ role })
		.where(eq(user.id, params.id))
		.returning();

	if (!updated) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	return json(updated);
};

export const DELETE: RequestHandler = async ({ params, locals }) => {
	if (!locals.user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}
	if (locals.user.role !== 'admin') {
		return json({ error: 'Forbidden' }, { status: 403 });
	}

	const [deleted] = await db
		.delete(user)
		.where(eq(user.id, params.id))
		.returning();

	if (!deleted) {
		return json({ error: 'User not found' }, { status: 404 });
	}

	return json({ success: true });
};
