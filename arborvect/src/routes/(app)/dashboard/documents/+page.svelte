<script lang="ts">

	let files: FileList | null = $state(null);
	let uploading = $state(false);
	let error = $state('');
	let documents = $state<any[]>([]);
	let loading = $state(true);

	async function loadDocuments() {
		try {
			const res = await fetch('/api/documents');
			if (!res.ok) throw new Error(`Failed to load documents (${res.status})`);
			documents = await res.json();
		} catch (err) {
			error = (err as Error).message;
		}
		loading = false;
	}

	async function handleUpload() {
		if (!files?.length) return;
		uploading = true;
		error = '';

		try {
			const formData = new FormData();
			formData.append('file', files[0]);

			const res = await fetch('/api/documents', { method: 'POST', body: formData });
			if (!res.ok) {
				const data = await res.json().catch(() => ({ error: 'Upload failed' }));
				throw new Error(data.error ?? `Upload failed (${res.status})`);
			}
		} catch (err) {
			error = (err as Error).message;
		}

		uploading = false;
		files = null;
		await loadDocuments();
	}

	async function deleteDocument(id: string) {
		error = '';
		try {
			const res = await fetch(`/api/documents/${id}`, { method: 'DELETE' });
			if (!res.ok) throw new Error(`Failed to delete document (${res.status})`);
			await loadDocuments();
		} catch (err) {
			error = (err as Error).message;
		}
	}

	$effect(() => { loadDocuments(); });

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
	<title>Documents | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<div>
		<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
			DOCUMENT_MANAGEMENT
		</div>
		<h1 class="pixel-headline text-4xl text-white leading-none">UPLOADED_FILES</h1>
		<p class="text-slate-500 font-mono text-sm uppercase mt-2">Upload text/PDF for RAG ingestion.</p>
	</div>

	<!-- Upload Section -->
	<div class="retro-panel p-6 border-primary">
		<h2 class="pixel-headline text-xl text-white mb-4">UPLOAD_NEW_DOCUMENT</h2>

		{#if error}
			<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase mb-4">
				<span class="text-red-500 font-bold">ERR&gt;</span> {error}
			</div>
		{/if}

		<div class="flex flex-col sm:flex-row gap-4">
			<label class="flex-1 bg-black border-2 border-dashed border-border-subtle hover:border-primary/50 p-6 text-center cursor-pointer transition-colors">
				<input type="file" accept=".txt,.pdf" bind:files class="hidden" />
				<span class="material-symbols-outlined text-primary text-3xl mb-2 block">cloud_upload</span>
				<p class="text-xs font-mono text-slate-400 uppercase">
					{files?.length ? files[0].name : 'Click to select .txt or .pdf'}
				</p>
			</label>
			<button
				onclick={handleUpload}
				disabled={!files?.length || uploading}
				class="bg-primary text-white font-bold px-8 py-4 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
			>
				{uploading ? '> PROCESSING...' : '> Upload_File'}
			</button>
		</div>
	</div>

	<!-- Documents List -->
	<div class="space-y-4">
		{#if loading}
			<div class="retro-panel p-8 text-center">
				<p class="text-slate-500 font-mono text-sm uppercase animate-pulse">&gt; Loading documents...</p>
			</div>
		{:else if documents.length === 0}
			<div class="retro-panel p-8 text-center">
				<span class="material-symbols-outlined text-slate-700 text-4xl mb-2 block">folder_off</span>
				<p class="text-slate-500 font-mono text-sm uppercase">No documents uploaded yet.</p>
			</div>
		{:else}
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
					<div class="flex items-center gap-3 shrink-0">
						<span class="text-[10px] font-bold font-mono uppercase px-2 py-1 border {statusColors[doc.status] ?? statusColors.pending}">
							{doc.status}
						</span>
						<button
							onclick={() => deleteDocument(doc.id)}
							class="text-slate-600 hover:text-red-400 transition-colors"
							title="Delete"
						>
							<span class="material-symbols-outlined text-lg">delete</span>
						</button>
					</div>
				</div>
			{/each}
		{/if}
	</div>
</div>
