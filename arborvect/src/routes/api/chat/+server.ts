import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { chatSession, chatMessage } from '$lib/server/schema';
import { eq, asc } from 'drizzle-orm';
import { embedQuery } from '$lib/server/embed';
import { findSimilarChunks, SIMILARITY_THRESHOLD } from '$lib/server/retrieval';

/**
 * Given all messages and a leaf message id, walk up the parentId chain
 * to build the linear conversation path (root → leaf).
 */
function buildPathToRoot(allMessages: any[], leafId: string | null): any[] {
	if (!leafId) return [];
	const byId = new Map(allMessages.map((m) => [m.id, m]));
	const path: any[] = [];
	let current = byId.get(leafId);
	while (current) {
		path.unshift(current);
		current = current.parentId ? byId.get(current.parentId) : undefined;
	}
	return path;
}

export const POST: RequestHandler = async (event) => {
	const user = event.locals.user;
	if (!user) throw error(401, 'Unauthorized');

	const { sessionId, message, parentMessageId } = await event.request.json();

	if (!sessionId || !message) {
		throw error(400, 'sessionId and message are required');
	}

	// Verify session belongs to user
	const [session] = await db
		.select()
		.from(chatSession)
		.where(eq(chatSession.id, sessionId))
		.limit(1);

	if (!session || session.userId !== user.id) {
		throw error(404, 'Session not found');
	}

	// Parse scoped document IDs from session
	let documentIds: string[] = [];
	try {
		documentIds = JSON.parse(session.documentIds);
	} catch { /* empty = search all */ }

	// Embed the user query
	const { embedding } = await embedQuery(message);

	// Retrieve similar chunks with threshold + document scoping
	const chunks = await findSimilarChunks(embedding, user.id, {
		limit: 5,
		threshold: SIMILARITY_THRESHOLD,
		documentIds: documentIds.length > 0 ? documentIds : undefined
	});

	const hasContext = chunks.length > 0;

	// Build context from retrieved chunks
	const context = chunks
		.map((chunk, i) => `[Source ${i + 1}: ${chunk.documentTitle}]\n${chunk.content}`)
		.join('\n\n');

	// Build conversation history from tree path
	const allMessages = await db
		.select()
		.from(chatMessage)
		.where(eq(chatMessage.sessionId, sessionId))
		.orderBy(asc(chatMessage.createdAt));

	const conversationPath = parentMessageId
		? buildPathToRoot(allMessages, parentMessageId)
		: allMessages.filter((m) => !m.parentId || allMessages.every((o) => o.id !== m.parentId || o.parentId === null)).length === 0
			? []
			: buildPathToRoot(allMessages, allMessages[allMessages.length - 1]?.id);

	const historyMessages = conversationPath
		.map((m) => ({
			role: m.role as 'user' | 'assistant',
			content: m.content
		}));

	// Add current user message to history
	historyMessages.push({ role: 'user', content: message });

	const systemPrompt = hasContext
		? `You are ArborVect AI, a helpful assistant that answers questions based on the user's uploaded documents. Use the provided context to answer accurately and thoroughly.

When referencing information from the documents, cite your sources using the format [DOC:title] where "title" is the document title.

If the context does not fully answer the question, you may supplement with your general knowledge but clearly distinguish between document-sourced and general information.

Context from documents:
${context}`
		: `You are ArborVect AI, a helpful assistant. The user's question did not closely match any uploaded documents (similarity below threshold). Answer using your general knowledge. If the question seems like it should be answered from documents, suggest the user upload relevant documents or rephrase their query.`;

	// Save user message to DB
	const userMessageId = crypto.randomUUID();
	await db.insert(chatMessage).values({
		id: userMessageId,
		sessionId,
		parentId: parentMessageId ?? null,
		role: 'user',
		content: message
	});

	// Update session timestamp
	await db
		.update(chatSession)
		.set({ updatedAt: new Date() })
		.where(eq(chatSession.id, sessionId));

	// Stream response
	const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });
	const result = streamText({
		model: google('gemini-2.5-flash'),
		system: systemPrompt,
		messages: historyMessages,
		onFinish: async ({ text }) => {
			const sources = hasContext
				? chunks.map((chunk) => ({
						id: chunk.id,
						documentId: chunk.documentId,
						documentTitle: chunk.documentTitle,
						chunkIndex: chunk.chunkIndex,
						content: chunk.content.slice(0, 200),
						similarity: chunk.similarity
					}))
				: [];

			await db.insert(chatMessage).values({
				id: crypto.randomUUID(),
				sessionId,
				parentId: userMessageId,
				role: 'assistant',
				content: text,
				sources: JSON.stringify(sources)
			});
		}
	});

	return result.toTextStreamResponse();
};
