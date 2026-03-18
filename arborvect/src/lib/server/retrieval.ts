import { db } from './db';
import { sql } from 'drizzle-orm';

export interface RetrievedChunk {
	id: string;
	content: string;
	documentId: string;
	documentTitle: string;
	chunkIndex: number;
	similarity: number;
}

export async function findSimilarChunks(
	queryEmbedding: number[],
	userId: string,
	limit = 5
): Promise<RetrievedChunk[]> {
	const vectorStr = `[${queryEmbedding.join(',')}]`;

	const results = await db.execute(sql`
		SELECT
			dc.id,
			dc.content,
			dc.document_id as "documentId",
			d.title as "documentTitle",
			dc.chunk_index as "chunkIndex",
			1 - (dc.embedding <=> ${vectorStr}::vector) as similarity
		FROM document_chunk dc
		JOIN document d ON dc.document_id = d.id
		WHERE d.user_id = ${userId} AND d.status = 'ready'
		ORDER BY dc.embedding <=> ${vectorStr}::vector
		LIMIT ${limit}
	`);

	return results as unknown as RetrievedChunk[];
}
