<script lang="ts">
	import { authClient } from '$lib/auth-client';

	const session = authClient.useSession();
</script>

<div class="crt-overlay"></div>

<header class="sticky top-0 z-50 w-full border-b-4 border-border-subtle bg-background-dark">
	<div class="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
		<div class="flex items-center gap-4">
			<div class="bg-primary p-2 border-2 border-white">
				<span class="material-symbols-outlined text-white text-2xl">account_tree</span>
			</div>
			<span class="pixel-headline text-3xl font-bold tracking-widest text-white">ARBOR_VECT.SYS</span>
		</div>
		<nav class="hidden md:flex items-center gap-8 text-sm font-bold uppercase tracking-tighter">
			<a class="text-primary hover:bg-primary hover:text-white px-2" href="#">[01]_FEATURES</a>
			<a class="hover:bg-white hover:text-black px-2 transition-colors" href="#">[02]_TECH_STACK</a>
			<a class="hover:bg-white hover:text-black px-2 transition-colors" href="#">[03]_DOCS</a>
		</nav>
		<div class="flex items-center gap-4">
			{#if session.value?.data?.user}
				<div class="flex items-center gap-3">
					{#if session.value.data.user.image}
						<img src={session.value.data.user.image} alt="avatar" class="w-8 h-8 border-2 border-primary" />
					{/if}
					<span class="text-xs font-bold uppercase text-slate-400 hidden sm:inline">{session.value.data.user.name}</span>
				</div>
				<button
					onclick={() => authClient.signOut()}
					class="bg-white text-black font-bold px-6 py-2 border-b-4 border-r-4 border-slate-400 active:translate-y-1 active:border-0 uppercase text-xs"
				>
					Logout
				</button>
			{:else}
				<a
					href="/signin"
					class="bg-white text-black font-bold px-6 py-2 border-b-4 border-r-4 border-slate-400 active:translate-y-1 active:border-0 uppercase text-xs"
				>
					Login
				</a>
			{/if}
			<a href="/dashboard" class="bg-primary text-white font-bold px-6 py-2 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs">Run_Program</a>
		</div>
	</div>
</header>

<main class="relative z-10">
	<!-- Hero Section -->
	<section class="relative pt-20 pb-32 px-6">
		<div class="max-w-5xl mx-auto relative">
			<div class="retro-panel p-12 bg-black border-primary">
				<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 mb-8 font-bold tracking-widest uppercase">
					SYSTEM_NOTIFICATION: v1.2.0_READY // PDF_CORE_ENGAGED
				</div>
				<h1 class="pixel-headline text-6xl md:text-8xl font-black text-white mb-8 leading-none">
					INTELLIGENCE <br /> ROOTED_IN_CONTEXT
				</h1>
				<div class="grid md:grid-cols-3 gap-8 items-start">
					<div class="md:col-span-2">
						<p class="text-xl md:text-2xl text-slate-400 mb-10 font-mono leading-relaxed border-l-4 border-primary pl-6">
							&gt; INITIALIZING pgvector RAG backend... <br />
							&gt; LOADING Python-driven embeddings... <br />
							&gt; READY for production-scale AI branching.
						</p>
						<div class="flex flex-wrap gap-6">
							<a href="/dashboard" class="px-8 py-4 bg-primary text-white font-bold border-b-4 border-r-4 border-indigo-900 hover:bg-indigo-500 transition-all uppercase tracking-widest flex items-center gap-2">
								<span class="material-symbols-outlined">play_arrow</span>
								Start_New_Task
							</a>
							<button class="px-8 py-4 border-4 border-border-subtle bg-transparent text-white font-bold hover:bg-border-subtle transition-all uppercase tracking-widest flex items-center gap-2">
								<span class="material-symbols-outlined">terminal</span>
								View_Source
							</button>
						</div>
					</div>
					<div class="hidden md:block">
						<div class="border-2 border-border-subtle p-4 bg-black/50 space-y-2">
							<div class="h-2 bg-primary w-full"></div>
							<div class="h-2 bg-primary w-2/3"></div>
							<div class="h-2 bg-slate-700 w-1/2"></div>
							<div class="h-2 bg-slate-800 w-3/4"></div>
							<p class="text-[10px] text-slate-500 font-mono mt-4 uppercase">System_Load: 12%</p>
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Module Overview -->
	<section class="py-24 px-6 relative">
		<div class="max-w-7xl mx-auto">
			<div class="mb-12">
				<h2 class="pixel-headline text-4xl text-white mb-2">MODULE_OVERVIEW</h2>
				<div class="w-24 h-2 bg-primary"></div>
			</div>
			<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
				<div class="retro-panel p-8 group">
					<div class="flex justify-between items-start mb-6">
						<span class="pixel-headline text-4xl text-slate-700">01</span>
						<span class="material-symbols-outlined text-primary text-4xl">search</span>
					</div>
					<h3 class="pixel-headline text-2xl text-white mb-4">VECTOR_SEARCH</h3>
					<p class="text-sm font-mono text-slate-400 leading-relaxed uppercase">
						Instruction: Execute similarity matching via pgvector protocols.
					</p>
				</div>
				<div class="retro-panel p-8 group border-primary">
					<div class="flex justify-between items-start mb-6">
						<span class="pixel-headline text-4xl text-primary">02</span>
						<span class="material-symbols-outlined text-primary text-4xl">account_tree</span>
					</div>
					<h3 class="pixel-headline text-2xl text-white mb-4">GIT_STYLE_TREE</h3>
					<p class="text-sm font-mono text-slate-400 leading-relaxed uppercase">
						Instruction: Branch conversation history without structural loss.
					</p>
				</div>
				<div class="retro-panel p-8 group">
					<div class="flex justify-between items-start mb-6">
						<span class="pixel-headline text-4xl text-slate-700">03</span>
						<span class="material-symbols-outlined text-primary text-4xl">description</span>
					</div>
					<h3 class="pixel-headline text-2xl text-white mb-4">AUTO_INGEST</h3>
					<p class="text-sm font-mono text-slate-400 leading-relaxed uppercase">
						Instruction: Parse multi-format PDF/TXT into optimized chunks.
					</p>
				</div>
				<div class="retro-panel p-8 group">
					<div class="flex justify-between items-start mb-6">
						<span class="pixel-headline text-4xl text-slate-700">04</span>
						<span class="material-symbols-outlined text-primary text-4xl">verified_user</span>
					</div>
					<h3 class="pixel-headline text-2xl text-white mb-4">AUTH_LAYER</h3>
					<p class="text-sm font-mono text-slate-400 leading-relaxed uppercase">
						Instruction: Verify operator credentials via OAuth 2.0.
					</p>
				</div>
			</div>
		</div>
	</section>

	<!-- Interactive Terminal -->
	<section class="py-24 px-6 bg-black/40">
		<div class="max-w-5xl mx-auto">
			<div class="mb-12 flex items-end justify-between border-b-4 border-border-subtle pb-4">
				<div>
					<h2 class="pixel-headline text-4xl text-white">INTERACTIVE_TERMINAL</h2>
					<p class="text-slate-500 uppercase text-xs mt-2">Active_Session: ArborVect_Root_User</p>
				</div>
				<div class="hidden sm:block text-slate-600 font-mono text-xs uppercase">
					Uptime: 1,442 Hours
				</div>
			</div>
			<div class="retro-panel bg-[#050505] overflow-hidden">
				<div class="h-10 bg-border-subtle flex items-center px-4 justify-between">
					<div class="flex gap-2">
						<div class="w-2 h-2 bg-red-500"></div>
						<div class="w-2 h-2 bg-yellow-500"></div>
						<div class="w-2 h-2 bg-green-500"></div>
					</div>
					<div class="font-mono text-[10px] text-slate-400 uppercase tracking-widest">arborvect_cmd_v1.0.exe</div>
					<div class="w-8"></div>
				</div>
				<div class="p-8 font-mono text-sm">
					<div class="space-y-6">
						<div class="flex gap-4">
							<span class="text-primary font-bold">USR&gt;</span>
							<p class="text-white">How do I initialize a new vector collection?</p>
						</div>
						<div class="flex gap-4">
							<span class="text-green-500 font-bold">AV_SYS&gt;</span>
							<div class="flex-grow space-y-4">
								<p class="text-slate-300">COLLECTION_INIT sequence starting. Deploy following snippet:</p>
								<div class="bg-black p-6 border-2 border-primary/30 relative">
									<div class="absolute top-0 right-0 bg-primary/20 text-primary px-2 py-0.5 text-[10px]">PYTHON_SDK</div>
									<pre class="text-xs leading-relaxed overflow-x-auto"><code><span class="text-primary">import</span> arborvect <span class="text-primary">as</span> av
client = av.Client(<span class="text-yellow-500">"http://localhost:8000"</span>)
collection = client.create_collection(
    name=<span class="text-yellow-500">"docs_main"</span>,
    embedding_model=<span class="text-yellow-500">"text-embedding-3-small"</span>
)</code></pre>
								</div>
								<div class="flex flex-wrap gap-4 mt-4">
									<span class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400">REF: API_REF.PDF[42]</span>
									<span class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400">REF: SDK_GUIDE.MD[120]</span>
								</div>
							</div>
						</div>
					</div>
					<div class="mt-12 pt-8 border-t-2 border-border-subtle">
						<div class="flex items-center gap-4">
							<span class="text-primary animate-pulse">&gt;</span>
							<input class="w-full bg-transparent border-none focus:ring-0 text-white placeholder:text-slate-800 font-mono" placeholder="Input command..." type="text" />
						</div>
					</div>
				</div>
			</div>
		</div>
	</section>

	<!-- Hardware Integration -->
	<section class="py-24 px-6 border-t-4 border-border-subtle">
		<div class="max-w-5xl mx-auto text-center">
			<h2 class="pixel-headline text-3xl text-white mb-16">HARDWARE_INTEGRATION</h2>
			<div class="grid grid-cols-2 md:grid-cols-5 gap-12 items-center justify-items-center opacity-60">
				<div class="flex flex-col items-center gap-4">
					<span class="material-symbols-outlined text-4xl text-primary">data_object</span>
					<span class="pixel-headline text-lg tracking-widest">NEXT.JS</span>
				</div>
				<div class="flex flex-col items-center gap-4">
					<span class="material-symbols-outlined text-4xl text-primary">terminal</span>
					<span class="pixel-headline text-lg tracking-widest">PYTHON</span>
				</div>
				<div class="flex flex-col items-center gap-4">
					<span class="material-symbols-outlined text-4xl text-primary">database</span>
					<span class="pixel-headline text-lg tracking-widest">POSTGRES</span>
				</div>
				<div class="flex flex-col items-center gap-4">
					<span class="material-symbols-outlined text-4xl text-primary">schema</span>
					<span class="pixel-headline text-lg tracking-widest">PGVECTOR</span>
				</div>
				<div class="flex flex-col items-center gap-4">
					<span class="material-symbols-outlined text-4xl text-primary">css</span>
					<span class="pixel-headline text-lg tracking-widest">TAILWIND</span>
				</div>
			</div>
		</div>
	</section>
</main>

<footer class="bg-black border-t-4 border-border-subtle py-20 px-6 mt-20">
	<div class="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-12">
		<div class="col-span-1 md:col-span-2 space-y-8">
			<div class="flex items-center gap-3">
				<div class="bg-primary p-2 border-2 border-white">
					<span class="material-symbols-outlined text-white text-xl">account_tree</span>
				</div>
				<span class="pixel-headline text-2xl font-bold tracking-widest text-white">ARBOR_VECT</span>
			</div>
			<p class="text-slate-500 font-mono uppercase text-sm leading-relaxed max-w-sm">
				SYSTEM_MANIFEST: BUILDING_FOUNDATIONS_FOR_INTELLIGENT_APPLICATIONS. VERSION: 1.2.0_STABLE.
			</p>
		</div>
		<div>
			<h4 class="pixel-headline text-xl text-white mb-8 tracking-widest">_FILES</h4>
			<ul class="space-y-4 text-sm font-mono uppercase">
				<li><a class="text-slate-500 hover:text-primary" href="#">[DIR]_DOCS</a></li>
				<li><a class="text-slate-500 hover:text-primary" href="#">[DIR]_REPOS</a></li>
				<li><a class="text-slate-500 hover:text-primary" href="#">[DIR]_ROADMAP</a></li>
				<li><a class="text-slate-500 hover:text-primary" href="#">[DIR]_CHANGELOG</a></li>
			</ul>
		</div>
		<div>
			<div class="retro-panel border-primary p-6 bg-primary/5">
				<h4 class="pixel-headline text-lg text-primary mb-4">COMM_CHANNEL</h4>
				<p class="text-xs font-mono text-slate-300 mb-6 uppercase">Sync with 2,000+ operators in the Slack grid.</p>
				<button class="w-full bg-primary text-white font-bold py-3 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest">Connect_To_Grid</button>
			</div>
		</div>
	</div>
	<div class="max-w-7xl mx-auto mt-20 pt-8 border-t-2 border-border-subtle flex flex-col md:flex-row justify-between gap-4 font-mono text-[10px] text-slate-600 uppercase">
		<p>&copy; 2024 ARBORVECT_INC. ALL_RIGHTS_RESERVED.</p>
		<div class="flex gap-8">
			<a class="hover:text-primary transition-colors" href="#">PRIVACY_CORE.SH</a>
			<a class="hover:text-primary transition-colors" href="#">TERMS_OF_USE.EXE</a>
		</div>
	</div>
</footer>
