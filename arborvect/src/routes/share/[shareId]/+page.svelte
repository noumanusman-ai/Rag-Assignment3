<script lang="ts">
	import MarkdownRenderer from '$lib/components/chat/MarkdownRenderer.svelte';

	let { data } = $props();
	let copiedId = $state('');
	let copiedLink = $state(false);

	const session = data.session;
	const messages = data.messages;

	// Build the default active path (follow last child at each level)
	function buildActivePath(msgs: any[]): any[] {
		const childrenOf = new Map<string | null, any[]>();
		for (const m of msgs) {
			const key = m.parentId ?? null;
			if (!childrenOf.has(key)) childrenOf.set(key, []);
			childrenOf.get(key)!.push(m);
		}
		for (const children of childrenOf.values()) {
			children.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
		}
		const path: any[] = [];
		let parent: string | null = null;
		while (true) {
			const children = childrenOf.get(parent);
			if (!children?.length) break;
			const chosen = children[children.length - 1];
			path.push(chosen);
			parent = chosen.id;
		}
		return path;
	}

	const activePath = buildActivePath(messages);

	function getSources(msg: any) {
		if (!msg?.sources) return [];
		try {
			return JSON.parse(msg.sources).filter((s: any) => s.similarity >= 0.3);
		} catch { return []; }
	}

	async function copyMessage(content: string, id: string) {
		await navigator.clipboard.writeText(content);
		copiedId = id;
		setTimeout(() => copiedId = '', 2000);
	}

	async function copyShareLink() {
		await navigator.clipboard.writeText(window.location.href);
		copiedLink = true;
		setTimeout(() => copiedLink = false, 2000);
	}

	function formatDate(date: any) {
		return new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
	}
</script>

<svelte:head>
	<title>{session.title} | Shared Chat | ArborVect</title>
</svelte:head>

<div class="crt-overlay"></div>

<!-- Header -->
<header class="sticky top-0 z-50 w-full border-b-4 border-border-subtle bg-background-dark">
	<div class="max-w-4xl mx-auto px-6 h-16 flex items-center justify-between">
		<div class="flex items-center gap-3">
			<a href="/" class="flex items-center gap-3">
				<div class="bg-primary p-1.5 border-2 border-white">
					<span class="material-symbols-outlined text-white text-lg">account_tree</span>
				</div>
				<span class="pixel-headline text-xl font-bold tracking-widest text-white">ARBOR_VECT</span>
			</a>
			<span class="text-border-subtle mx-2">|</span>
			<span class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Shared Chat</span>
		</div>
		<button
			onclick={copyShareLink}
			class="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-wider px-3 py-1.5 border-2 transition-colors {copiedLink ? 'border-green-500 text-green-400 bg-green-500/10' : 'border-border-subtle text-slate-400 hover:border-primary/50 hover:text-white'}"
		>
			<span class="material-symbols-outlined text-sm">{copiedLink ? 'check' : 'link'}</span>
			{copiedLink ? 'Copied!' : 'Copy Link'}
		</button>
	</div>
</header>

<main class="max-w-4xl mx-auto px-6 py-8">
	<!-- Chat info -->
	<div class="mb-8 space-y-3">
		<h1 class="pixel-headline text-3xl md:text-4xl text-white leading-none">{session.title}</h1>
		<div class="flex items-center gap-3 flex-wrap">
			<div class="flex items-center gap-2">
				{#if session.userImage}
					<img src={session.userImage} alt="" class="w-6 h-6 border border-primary" />
				{:else}
					<div class="w-6 h-6 bg-primary/20 border border-primary flex items-center justify-center">
						<span class="text-primary text-[10px] font-bold">{session.userName?.[0]?.toUpperCase() ?? '?'}</span>
					</div>
				{/if}
				<span class="text-xs font-mono text-slate-400">{session.userName}</span>
			</div>
			<span class="text-slate-700">|</span>
			<span class="text-[10px] font-mono text-slate-500 uppercase">{formatDate(session.createdAt)}</span>
			<span class="text-slate-700">|</span>
			<span class="text-[10px] font-mono text-slate-500 uppercase">{activePath.length} messages</span>
		</div>
		<div class="h-0.5 bg-border-subtle"></div>
	</div>

	<!-- Messages (read-only) -->
	{#if activePath.length === 0}
		<div class="retro-panel p-8 text-center">
			<p class="text-slate-500 font-mono text-sm uppercase">This chat has no messages.</p>
		</div>
	{:else}
		<div class="space-y-5">
			{#each activePath as message (message.id)}
				<div class="flex gap-3 {message.role === 'user' ? 'flex-row-reverse' : ''}">
					<!-- Avatar -->
					<div class="shrink-0 w-8 h-8 border-2 flex items-center justify-center mt-1 {message.role === 'user' ? 'bg-primary/20 border-primary' : 'bg-green-500/20 border-green-500/50'}">
						<span class="material-symbols-outlined text-sm {message.role === 'user' ? 'text-primary' : 'text-green-400'}">
							{message.role === 'user' ? 'person' : 'smart_toy'}
						</span>
					</div>

					<div class="max-w-[85%] min-w-0 space-y-1.5">
						<div class="retro-panel p-4 {message.role === 'user' ? 'border-primary bg-primary/5' : 'bg-[#050505]'}">
							{#if message.role === 'assistant'}
								<MarkdownRenderer content={message.content} />
							{:else}
								<p class="text-sm font-mono text-white leading-relaxed whitespace-pre-wrap">{message.content}</p>
							{/if}
						</div>

						<!-- Actions (copy only) -->
						<div class="flex items-center gap-2 {message.role === 'user' ? 'justify-end' : ''}">
							<span class="text-[10px] font-mono text-slate-700 uppercase">{message.role === 'user' ? 'USR' : 'AV_SYS'}</span>
							<button onclick={() => copyMessage(message.content, message.id)} class="text-slate-700 hover:text-slate-400 transition-colors" title="Copy">
								<span class="material-symbols-outlined text-sm">{copiedId === message.id ? 'check' : 'content_copy'}</span>
							</button>
						</div>

						<!-- Citations -->
						{#if message.role === 'assistant'}
							{@const sources = getSources(message)}
							{#if sources.length > 0}
								<div class="flex flex-wrap gap-2">
									{#each sources as source}
										<span class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400 font-mono">
											REF: {source.documentTitle}[{source.chunkIndex}] ({(source.similarity * 100).toFixed(0)}%)
										</span>
									{/each}
								</div>
							{/if}
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}

	<!-- Footer notice -->
	<div class="mt-12 pt-6 border-t-2 border-border-subtle text-center">
		<p class="text-[10px] font-mono text-slate-600 uppercase tracking-widest">
			This is a read-only shared chat from ArborVect.
			<a href="/signup" class="text-primary hover:text-white transition-colors">Create your own account</a> to start chatting.
		</p>
	</div>
</main>
