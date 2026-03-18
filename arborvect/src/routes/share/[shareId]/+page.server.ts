import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { db } from '$lib/server/db';
import { chatSession, chatMessage, user } from '$lib/server/schema';
import { eq, asc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ params }) => {
	const [session] = await db
		.select({
			id: chatSession.id,
			title: chatSession.title,
			isShared: chatSession.isShared,
			shareId: chatSession.shareId,
			createdAt: chatSession.createdAt,
			userId: chatSession.userId,
			userName: user.name,
			userImage: user.image
		})
		.from(chatSession)
		.leftJoin(user, eq(chatSession.userId, user.id))
		.where(eq(chatSession.shareId, params.shareId))
		.limit(1);

	if (!session || !session.isShared) {
		throw error(404, 'Shared chat not found or sharing has been disabled.');
	}

	const messages = await db
		.select()
		.from(chatMessage)
		.where(eq(chatMessage.sessionId, session.id))
		.orderBy(asc(chatMessage.createdAt));

	return {
		session: {
			title: session.title,
			createdAt: session.createdAt,
			userName: session.userName,
			userImage: session.userImage
		},
		messages
	};
};
