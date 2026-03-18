<script lang="ts">
	let stats = $state<any>(null);
	let loading = $state(true);
	let error = $state('');

	async function loadStats() {
		try {
			const res = await fetch('/api/admin/stats');
			if (!res.ok) throw new Error(`Failed to load stats (${res.status})`);
			stats = await res.json();
		} catch (err) {
			error = (err as Error).message;
		}
		loading = false;
	}

	$effect(() => { loadStats(); });
</script>

<svelte:head>
	<title>Admin | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<div>
		<div class="inline-block bg-red-500 text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
			ADMIN_PANEL
		</div>
		<h1 class="pixel-headline text-4xl md:text-5xl text-white leading-none">SYSTEM_OVERVIEW</h1>
		<p class="text-slate-500 font-mono text-sm uppercase mt-2">Administrative dashboard // Full system access</p>
	</div>

	{#if error}
		<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
			<span class="text-red-500 font-bold">ERR&gt;</span> {error}
		</div>
	{/if}

	{#if loading}
		<div class="retro-panel p-8 text-center">
			<p class="text-slate-500 font-mono text-sm uppercase animate-pulse">&gt; Loading system stats...</p>
		</div>
	{:else if stats}
		<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
			<div class="retro-panel p-6">
				<div class="flex justify-between items-start mb-4">
					<span class="pixel-headline text-3xl text-slate-700">01</span>
					<span class="material-symbols-outlined text-primary text-3xl">group</span>
				</div>
				<p class="pixel-headline text-4xl text-white">{stats.users}</p>
				<p class="text-xs font-mono text-slate-500 uppercase mt-1">Registered Operators</p>
			</div>
			<div class="retro-panel p-6">
				<div class="flex justify-between items-start mb-4">
					<span class="pixel-headline text-3xl text-slate-700">02</span>
					<span class="material-symbols-outlined text-primary text-3xl">description</span>
				</div>
				<p class="pixel-headline text-4xl text-white">{stats.documents}</p>
				<p class="text-xs font-mono text-slate-500 uppercase mt-1">Documents Ingested</p>
			</div>
			<div class="retro-panel p-6">
				<div class="flex justify-between items-start mb-4">
					<span class="pixel-headline text-3xl text-slate-700">03</span>
					<span class="material-symbols-outlined text-primary text-3xl">data_array</span>
				</div>
				<p class="pixel-headline text-4xl text-white">{stats.chunks}</p>
				<p class="text-xs font-mono text-slate-500 uppercase mt-1">Vector Chunks</p>
			</div>
			<div class="retro-panel p-6">
				<div class="flex justify-between items-start mb-4">
					<span class="pixel-headline text-3xl text-slate-700">04</span>
					<span class="material-symbols-outlined text-primary text-3xl">forum</span>
				</div>
				<p class="pixel-headline text-4xl text-white">{stats.chatSessions}</p>
				<p class="text-xs font-mono text-slate-500 uppercase mt-1">Chat Sessions</p>
			</div>
			<div class="retro-panel p-6">
				<div class="flex justify-between items-start mb-4">
					<span class="pixel-headline text-3xl text-slate-700">05</span>
					<span class="material-symbols-outlined text-primary text-3xl">chat</span>
				</div>
				<p class="pixel-headline text-4xl text-white">{stats.chatMessages}</p>
				<p class="text-xs font-mono text-slate-500 uppercase mt-1">Total Messages</p>
			</div>
		</div>

		<!-- Quick Links -->
		<div class="grid grid-cols-1 md:grid-cols-2 gap-6">
			<a href="/admin/users" class="retro-panel p-6 hover:border-primary transition-colors">
				<div class="flex items-center gap-4">
					<span class="material-symbols-outlined text-primary text-3xl">manage_accounts</span>
					<div>
						<h3 class="pixel-headline text-xl text-white">USER_MANAGEMENT</h3>
						<p class="text-xs font-mono text-slate-500 uppercase mt-1">View, edit roles, or remove operators</p>
					</div>
				</div>
			</a>
			<a href="/admin/documents" class="retro-panel p-6 hover:border-primary transition-colors">
				<div class="flex items-center gap-4">
					<span class="material-symbols-outlined text-primary text-3xl">folder_managed</span>
					<div>
						<h3 class="pixel-headline text-xl text-white">DOCUMENT_OVERVIEW</h3>
						<p class="text-xs font-mono text-slate-500 uppercase mt-1">View all documents across operators</p>
					</div>
				</div>
			</a>
		</div>
	{/if}
</div>
