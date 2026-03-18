<script lang="ts">
	let { data } = $props();
	const user = $derived(data.user);
</script>

<svelte:head>
	<title>Dashboard | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<!-- Header -->
	<div>
		<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
			OPERATOR_DASHBOARD
		</div>
		<h1 class="pixel-headline text-4xl md:text-5xl text-white leading-none">
			WELCOME,_{user.name?.toUpperCase().replace(/\s/g, '_') ?? 'OPERATOR'}
		</h1>
		<p class="text-slate-500 font-mono text-sm uppercase mt-2">System status: Online // Role: {user.role}</p>
	</div>

	<!-- Quick Actions Grid -->
	<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
		<a href="/dashboard/documents" class="retro-panel p-6 group hover:border-primary transition-colors">
			<div class="flex justify-between items-start mb-4">
				<span class="pixel-headline text-3xl text-slate-700">01</span>
				<span class="material-symbols-outlined text-primary text-3xl">upload_file</span>
			</div>
			<h3 class="pixel-headline text-xl text-white mb-2">UPLOAD_DOCS</h3>
			<p class="text-xs font-mono text-slate-500 uppercase">Upload text/PDF files for RAG ingestion and vector search.</p>
		</a>

		<a href="/dashboard/chat" class="retro-panel p-6 group hover:border-primary transition-colors border-primary">
			<div class="flex justify-between items-start mb-4">
				<span class="pixel-headline text-3xl text-primary">02</span>
				<span class="material-symbols-outlined text-primary text-3xl">smart_toy</span>
			</div>
			<h3 class="pixel-headline text-xl text-white mb-2">AI_CHAT</h3>
			<p class="text-xs font-mono text-slate-500 uppercase">Context-aware chat powered by your documents.</p>
		</a>

		<a href="/dashboard/documents" class="retro-panel p-6 group hover:border-primary transition-colors">
			<div class="flex justify-between items-start mb-4">
				<span class="pixel-headline text-3xl text-slate-700">03</span>
				<span class="material-symbols-outlined text-primary text-3xl">manage_search</span>
			</div>
			<h3 class="pixel-headline text-xl text-white mb-2">MANAGE_DATA</h3>
			<p class="text-xs font-mono text-slate-500 uppercase">View and manage your uploaded documents and chunks.</p>
		</a>
	</div>

	<!-- System Info -->
	<div class="retro-panel p-6 bg-[#050505]">
		<div class="flex items-center gap-4 mb-4">
			<span class="material-symbols-outlined text-green-500">circle</span>
			<span class="pixel-headline text-lg text-white">SYSTEM_STATUS</span>
		</div>
		<div class="font-mono text-sm space-y-2">
			<p class="text-slate-400"><span class="text-primary font-bold">SYS&gt;</span> Operator: <span class="text-white">{user.email}</span></p>
			<p class="text-slate-400"><span class="text-primary font-bold">SYS&gt;</span> Access_Level: <span class="text-white uppercase">{user.role}</span></p>
			<p class="text-slate-400"><span class="text-primary font-bold">SYS&gt;</span> RAG_Engine: <span class="text-green-400">ONLINE</span></p>
			<p class="text-slate-400"><span class="text-primary font-bold">SYS&gt;</span> Vector_DB: <span class="text-green-400">pgvector_ACTIVE</span></p>
		</div>
	</div>
</div>
