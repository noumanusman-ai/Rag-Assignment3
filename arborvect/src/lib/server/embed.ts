import { env } from '$env/dynamic/private';

const getBaseUrl = () => env.EMBED_API_URL ?? 'http://localhost:8000';

export async function semanticChunk(text: string) {
	let res: Response;
	try {
		res = await fetch(`${getBaseUrl()}/semantic-chunk`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text })
		});
	} catch (err) {
		throw new Error(`Embedding service unavailable at ${getBaseUrl()}. Is the embed-api container running? (${(err as Error).message})`);
	}
	if (!res.ok) {
		const body = await res.text().catch(() => '');
		throw new Error(`Embedding service error (${res.status}): ${body || res.statusText}`);
	}
	return res.json() as Promise<{
		chunks: Array<{
			content: string;
			embedding: number[];
			chunk_index: number;
			start_offset: number;
			end_offset: number;
			sentence_count: number;
		}>;
		model: string;
		dimensions: number;
		total_sentences: number;
	}>;
}

export async function embedQuery(text: string) {
	let res: Response;
	try {
		res = await fetch(`${getBaseUrl()}/embed-query`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ text })
		});
	} catch (err) {
		throw new Error(`Embedding service unavailable at ${getBaseUrl()}. Is the embed-api container running? (${(err as Error).message})`);
	}
	if (!res.ok) {
		const body = await res.text().catch(() => '');
		throw new Error(`Embedding service error (${res.status}): ${body || res.statusText}`);
	}
	return res.json() as Promise<{
		embedding: number[];
		model: string;
		dimensions: number;
	}>;
}
