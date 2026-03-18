import { env } from '$env/dynamic/private';

const getBaseUrl = () => env.EMBED_API_URL ?? 'http://localhost:8000';

export async function semanticChunk(text: string) {
	const res = await fetch(`${getBaseUrl()}/semantic-chunk`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ text })
	});
	if (!res.ok) throw new Error(`Embed API error: ${res.statusText}`);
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
	const res = await fetch(`${getBaseUrl()}/embed-query`, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify({ text })
	});
	if (!res.ok) throw new Error(`Embed API error: ${res.statusText}`);
	return res.json() as Promise<{
		embedding: number[];
		model: string;
		dimensions: number;
	}>;
}
