import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { streamText } from 'ai';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { env } from '$env/dynamic/private';
import { db } from '$lib/server/db';
import { chatSession, chatMessage } from '$lib/server/schema';
import { eq, asc } from 'drizzle-orm';
import { embedQuery } from '$lib/server/embed';
import { findSimilarChunks, SIMILARITY_THRESHOLD } from '$lib/server/retrieval';

function buildPathToLeaf(allMessages: any[], leafId: string): any[] {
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

	let body: any;
	try {
		body = await event.request.json();
	} catch {
		throw error(400, 'Invalid JSON body');
	}

	const { sessionId, message, parentMessageId, regenerate } = body;

	if (!sessionId || !message) {
		throw error(400, 'sessionId and message are required');
	}

	// Verify session
	const [session] = await db
		.select()
		.from(chatSession)
		.where(eq(chatSession.id, sessionId))
		.limit(1);

	if (!session || session.userId !== user.id) {
		throw error(404, 'Chat session not found or access denied');
	}

	// Parse scoped document IDs
	let documentIds: string[] = [];
	try {
		const parsed = JSON.parse(session.documentIds);
		if (Array.isArray(parsed)) documentIds = parsed;
	} catch {
		console.warn('[Chat] Invalid documentIds JSON in session:', sessionId);
	}

	// Embed user query
	let embedding: number[];
	try {
		const result = await embedQuery(message);
		embedding = result.embedding;
	} catch (err) {
		console.error('[Chat] Embedding failed:', (err as Error).message);
		return json(
			{ error: 'Embedding service is unavailable. Make sure the embed-api container is running.' },
			{ status: 503 }
		);
	}

	// Retrieve similar chunks
	let chunks: Awaited<ReturnType<typeof findSimilarChunks>> = [];
	try {
		chunks = await findSimilarChunks(embedding, user.id, {
			limit: 5,
			threshold: SIMILARITY_THRESHOLD,
			documentIds: documentIds.length > 0 ? documentIds : undefined
		});
	} catch (err) {
		console.error('[Chat] Retrieval failed:', (err as Error).message);
		// Continue without context rather than failing completely
	}

	const hasContext = chunks.length > 0;
	const context = chunks
		.map((chunk, i) => `[Source ${i + 1}: ${chunk.documentTitle}]\n${chunk.content}`)
		.join('\n\n');

	// Load existing messages for history
	let allMessages: any[] = [];
	try {
		allMessages = await db
			.select()
			.from(chatMessage)
			.where(eq(chatMessage.sessionId, sessionId))
			.orderBy(asc(chatMessage.createdAt));
	} catch (err) {
		console.error('[Chat] Failed to load message history:', (err as Error).message);
	}

	let userMessageId: string;
	let historyMessages: { role: 'user' | 'assistant'; content: string }[];

	if (regenerate && parentMessageId) {
		userMessageId = parentMessageId;
		const pathToUser = buildPathToLeaf(allMessages, parentMessageId);
		historyMessages = pathToUser.map((m) => ({
			role: m.role as 'user' | 'assistant',
			content: m.content
		}));
	} else {
		userMessageId = crypto.randomUUID();
		try {
			await db.insert(chatMessage).values({
				id: userMessageId,
				sessionId,
				parentId: parentMessageId ?? null,
				role: 'user',
				content: message
			});
		} catch (err) {
			console.error('[Chat] Failed to save user message:', (err as Error).message);
			return json({ error: 'Failed to save your message. Please try again.' }, { status: 500 });
		}

		if (parentMessageId) {
			const pathToParent = buildPathToLeaf(allMessages, parentMessageId);
			historyMessages = pathToParent.map((m) => ({
				role: m.role as 'user' | 'assistant',
				content: m.content
			}));
		} else {
			historyMessages = [];
		}
		historyMessages.push({ role: 'user', content: message });
	}

	const systemPrompt = hasContext
		? `You are ArborVect AI, a helpful assistant that answers questions based on the user's uploaded documents. Use the provided context to answer accurately and thoroughly.

When referencing information from the documents, cite your sources using the format [DOC:title] where "title" is the document title.

If the context does not fully answer the question, you may supplement with your general knowledge but clearly distinguish between document-sourced and general information.

Context from documents:
${context}`
		: `You are ArborVect AI, a helpful assistant. The user's question did not closely match any uploaded documents (similarity below threshold). Answer using your general knowledge. If the question seems like it should be answered from documents, suggest the user upload relevant documents or rephrase their query.`;

	// Update session timestamp (non-blocking)
	db.update(chatSession)
		.set({ updatedAt: new Date() })
		.where(eq(chatSession.id, sessionId))
		.catch((err) => console.error('[Chat] Failed to update session timestamp:', err.message));

	// Validate API key
	if (!env.GOOGLE_GENERATIVE_AI_API_KEY) {
		return json({ error: 'Google AI API key is not configured. Set GOOGLE_GENERATIVE_AI_API_KEY in .env' }, { status: 500 });
	}

	// Stream response
	const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY });

	try {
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

				try {
					await db.insert(chatMessage).values({
						id: crypto.randomUUID(),
						sessionId,
						parentId: userMessageId,
						role: 'assistant',
						content: text,
						sources: JSON.stringify(sources)
					});
				} catch (err) {
					console.error('[Chat] Failed to save assistant message:', (err as Error).message);
				}
			}
		});

		return result.toTextStreamResponse();
	} catch (err) {
		console.error('[Chat] AI streaming failed:', (err as Error).message);
		return json({ error: 'AI service error. Please check your API key and try again.' }, { status: 502 });
	}
};
