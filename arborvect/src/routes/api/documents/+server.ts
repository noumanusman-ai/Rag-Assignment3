import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { document, documentChunk } from '$lib/server/schema';
import { semanticChunk } from '$lib/server/embed';
import { eq, desc } from 'drizzle-orm';
import { PDFParse } from 'pdf-parse';
import crypto from 'node:crypto';

const ALLOWED_TYPES = new Set([
	'text/plain',
	'application/pdf'
]);

export const POST: RequestHandler = async ({ request, locals }) => {
	const user = locals.user;
	if (!user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	const formData = await request.formData();
	const file = formData.get('file');

	if (!file || !(file instanceof File)) {
		return json({ error: 'No file provided' }, { status: 400 });
	}

	const ext = file.name.split('.').pop()?.toLowerCase();
	if (!ext || !['txt', 'pdf'].includes(ext)) {
		return json({ error: 'Only .txt and .pdf files are supported' }, { status: 400 });
	}

	const docId = crypto.randomUUID();

	// Insert document with processing status
	await db.insert(document).values({
		id: docId,
		userId: user.id,
		title: file.name.replace(/\.[^.]+$/, ''),
		filename: file.name,
		size: file.size,
		status: 'processing'
	});

	try {
		// Extract text content
		let text: string;
		const buffer = Buffer.from(await file.arrayBuffer());

		if (ext === 'pdf') {
			const parser = new PDFParse({ data: buffer });
			await parser.load();
			const result = await parser.getText();
			text = result.pages.map((p: any) => p.text).join('\n');
		} else {
			text = buffer.toString('utf-8');
		}

		if (!text.trim()) {
			await db
				.update(document)
				.set({ status: 'error' })
				.where(eq(document.id, docId));
			return json({ error: 'Document contains no extractable text' }, { status: 400 });
		}

		// Chunk and embed
		const result = await semanticChunk(text);

		// Insert chunks
		const chunkRows = result.chunks.map((chunk) => ({
			id: crypto.randomUUID(),
			documentId: docId,
			content: chunk.content,
			embedding: chunk.embedding,
			chunkIndex: chunk.chunk_index,
			startOffset: chunk.start_offset,
			endOffset: chunk.end_offset,
			sentenceCount: chunk.sentence_count
		}));

		if (chunkRows.length > 0) {
			await db.insert(documentChunk).values(chunkRows);
		}

		// Update document status
		await db
			.update(document)
			.set({ status: 'ready', chunkCount: chunkRows.length })
			.where(eq(document.id, docId));

		return json({
			id: docId,
			filename: file.name,
			chunkCount: chunkRows.length,
			status: 'ready'
		}, { status: 201 });
	} catch (err) {
		console.error('Document processing error:', err);
		await db
			.update(document)
			.set({ status: 'error' })
			.where(eq(document.id, docId));
		return json({ error: 'Failed to process document' }, { status: 500 });
	}
};

export const GET: RequestHandler = async ({ locals, url }) => {
	const user = locals.user;
	if (!user) {
		return json({ error: 'Unauthorized' }, { status: 401 });
	}

	// Admin can view all documents
	const showAll = url.searchParams.get('all') === 'true' && user.role === 'admin';

	const docs = showAll
		? await db.select().from(document).orderBy(desc(document.createdAt))
		: await db.select().from(document).where(eq(document.userId, user.id)).orderBy(desc(document.createdAt));

	return json(docs);
};
