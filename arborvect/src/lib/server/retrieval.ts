import { db } from './db';
import { sql } from 'drizzle-orm';

export const SIMILARITY_THRESHOLD = 0.3;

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
	options: {
		limit?: number;
		threshold?: number;
		documentIds?: string[];
	} = {}
): Promise<RetrievedChunk[]> {
	const { limit = 5, threshold = SIMILARITY_THRESHOLD, documentIds } = options;
	const vectorLiteral = sql.raw(`'[${queryEmbedding.join(',')}]'::vector`);

	// Build document filter using IN clause
	let docFilter = sql``;
	if (documentIds && documentIds.length > 0) {
		const escaped = documentIds.map((id) => `'${id.replace(/'/g, "''")}'`).join(',');
		docFilter = sql.raw(`AND d.id IN (${escaped})`);
	}

	const results = await db.execute(sql`
		SELECT
			dc.id,
			dc.content,
			dc.document_id as "documentId",
			d.title as "documentTitle",
			dc.chunk_index as "chunkIndex",
			1 - (dc.embedding <=> ${vectorLiteral}) as similarity
		FROM document_chunk dc
		JOIN document d ON dc.document_id = d.id
		WHERE d.user_id = ${userId}
			AND d.status = 'ready'
			AND 1 - (dc.embedding <=> ${vectorLiteral}) >= ${threshold}
			${docFilter}
		ORDER BY dc.embedding <=> ${vectorLiteral}
		LIMIT ${limit}
	`);

	return results as unknown as RetrievedChunk[];
}
