import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { user } from '$lib/server/schema';
import { eq, count } from 'drizzle-orm';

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

	// Prevent admins from changing their own role
	if (params.id === locals.user.id) {
		return json({ error: 'You cannot change your own role.' }, { status: 403 });
	}

	// Prevent demoting the last admin
	if (role === 'user') {
		const [{ count: adminCount }] = await db
			.select({ count: count() })
			.from(user)
			.where(eq(user.role, 'admin'));

		const target = await db.select({ role: user.role }).from(user).where(eq(user.id, params.id)).limit(1);
		if (target[0]?.role === 'admin' && adminCount <= 1) {
			return json({ error: 'Cannot demote the last admin.' }, { status: 403 });
		}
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

	// Prevent self-deletion
	if (params.id === locals.user.id) {
		return json({ error: 'You cannot delete your own account.' }, { status: 403 });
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
