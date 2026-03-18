<script lang="ts">
	import { onMount } from 'svelte';
	import { Marked } from 'marked';

	let { content }: { content: string } = $props();
	let html = $state('');

	const marked = new Marked();

	$effect(() => {
		html = marked.parse(content, { async: false }) as string;
	});
</script>

<div class="prose prose-invert prose-sm max-w-none
	prose-pre:bg-black prose-pre:border-2 prose-pre:border-border-subtle prose-pre:font-mono prose-pre:text-xs
	prose-code:text-primary prose-code:font-mono prose-code:text-xs
	prose-p:text-slate-300 prose-p:font-mono prose-p:text-sm prose-p:leading-relaxed
	prose-headings:font-pixel prose-headings:uppercase prose-headings:tracking-wider prose-headings:text-white
	prose-a:text-primary prose-a:no-underline hover:prose-a:underline
	prose-strong:text-white prose-em:text-slate-200
	prose-li:text-slate-300 prose-li:font-mono prose-li:text-sm
	prose-blockquote:border-primary prose-blockquote:text-slate-400">
	{@html html}
</div>
