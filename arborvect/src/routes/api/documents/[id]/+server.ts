import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { document } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';

export const DELETE: RequestHandler = async ({ params, locals }) => {
	const user = locals.user;
	if (!user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const { id } = params;

	// Verify the document belongs to the current user
	const [doc] = await db
		.select({ id: document.id })
		.from(document)
		.where(and(eq(document.id, id), eq(document.userId, user.id)));

	if (!doc) {
		return json({ error: 'Document not found' }, { status: 404 });
	}

	// Delete document (chunks cascade-delete via FK)
	await db.delete(document).where(eq(document.id, id));

	return json({ success: true });
};
