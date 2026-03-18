import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { streamText } from 'ai';
import { google } from '@ai-sdk/google';
import { db } from '$lib/server/db';
import { chatSession, chatMessage } from '$lib/server/schema';
import { eq } from 'drizzle-orm';
import { embedQuery } from '$lib/server/embed';
import { findSimilarChunks } from '$lib/server/retrieval';

export const POST: RequestHandler = async (event) => {
	const user = event.locals.user;
	if (!user) throw error(401, 'Unauthorized');

	const { sessionId, message, parentMessageId } = await event.request.json();

	if (!sessionId || !message) {
		throw error(400, 'sessionId and message are required');
	}

	// Verify the session belongs to the user
	const [session] = await db
		.select()
		.from(chatSession)
		.where(eq(chatSession.id, sessionId))
		.limit(1);

	if (!session || session.userId !== user.id) {
		throw error(404, 'Session not found');
	}

	// Embed the user query
	const { embedding } = await embedQuery(message);

	// Retrieve top 5 similar chunks
	const chunks = await findSimilarChunks(embedding, user.id, 5);

	// Build context from retrieved chunks
	const context = chunks
		.map(
			(chunk, i) =>
				`[Source ${i + 1}: ${chunk.documentTitle}]\n${chunk.content}`
		)
		.join('\n\n');

	const systemPrompt = `You are a helpful assistant that answers questions based on the user's uploaded documents. Use the provided context to answer accurately and thoroughly.

When referencing information from the documents, cite your sources using the format [DOC:title] where "title" is the document title.

If the context does not contain enough information to answer the question, say so honestly rather than making up an answer.

Context:
${context}`;

	// Save user message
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
		.set({ updatedAt: new Date().toISOString() })
		.where(eq(chatSession.id, sessionId));

	// Stream response using Vercel AI SDK
	const result = streamText({
		model: google('gemini-2.0-flash'),
		system: systemPrompt,
		messages: [{ role: 'user', content: message }],
		onFinish: async ({ text }) => {
			// Save assistant message with sources
			const sources = chunks.map((chunk) => ({
				id: chunk.id,
				documentId: chunk.documentId,
				documentTitle: chunk.documentTitle,
				chunkIndex: chunk.chunkIndex,
				similarity: chunk.similarity
			}));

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
