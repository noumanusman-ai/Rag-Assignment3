<script lang="ts">
	let documents = $state<any[]>([]);
	let loading = $state(true);

	async function loadDocuments() {
		const res = await fetch('/api/admin/stats');
		if (!res.ok) return;
		// For now, load documents from admin users endpoint context
		// We'll use a dedicated admin documents API
		loading = false;
	}

	// Use a simple fetch to get all documents (admin-level)
	async function loadAllDocuments() {
		const res = await fetch('/api/documents?all=true');
		if (res.ok) documents = await res.json();
		loading = false;
	}

	$effect(() => { loadAllDocuments(); });

	function formatSize(bytes: number) {
		if (bytes < 1024) return bytes + ' B';
		if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
		return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
	}

	const statusColors: Record<string, string> = {
		ready: 'text-green-400 border-green-500/30 bg-green-500/10',
		processing: 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10',
		pending: 'text-slate-400 border-slate-500/30 bg-slate-500/10',
		error: 'text-red-400 border-red-500/30 bg-red-500/10'
	};
</script>

<svelte:head>
	<title>All Documents | Admin | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<div>
		<div class="inline-block bg-red-500 text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
			DOCUMENT_OVERVIEW
		</div>
		<h1 class="pixel-headline text-4xl text-white leading-none">ALL_DOCUMENTS</h1>
		<p class="text-slate-500 font-mono text-sm uppercase mt-2">System-wide document inventory.</p>
	</div>

	{#if loading}
		<div class="retro-panel p-8 text-center">
			<p class="text-slate-500 font-mono text-sm uppercase animate-pulse">&gt; Loading documents...</p>
		</div>
	{:else if documents.length === 0}
		<div class="retro-panel p-8 text-center">
			<span class="material-symbols-outlined text-slate-700 text-4xl mb-2 block">folder_off</span>
			<p class="text-slate-500 font-mono text-sm uppercase">No documents in the system.</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each documents as doc}
				<div class="retro-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div class="flex items-start gap-4 min-w-0">
						<span class="material-symbols-outlined text-primary text-2xl shrink-0 mt-0.5">description</span>
						<div class="min-w-0">
							<p class="text-white font-bold text-sm truncate">{doc.title}</p>
							<div class="flex flex-wrap gap-3 mt-1">
								<span class="text-[10px] font-mono text-slate-500 uppercase">{doc.filename}</span>
								<span class="text-[10px] font-mono text-slate-500 uppercase">{formatSize(doc.size)}</span>
								<span class="text-[10px] font-mono text-slate-500 uppercase">{doc.chunkCount} chunks</span>
							</div>
						</div>
					</div>
					<span class="text-[10px] font-bold font-mono uppercase px-2 py-1 border shrink-0 {statusColors[doc.status] ?? statusColors.pending}">
						{doc.status}
					</span>
				</div>
			{/each}
		</div>
	{/if}
</div>
