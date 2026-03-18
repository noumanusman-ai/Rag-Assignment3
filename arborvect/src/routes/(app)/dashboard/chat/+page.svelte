<script lang="ts">
	import { goto } from '$app/navigation';

	let sessions = $state<any[]>([]);
	let loading = $state(true);
	let error = $state('');

	async function loadSessions() {
		try {
			const res = await fetch('/api/chat/sessions');
			if (!res.ok) throw new Error(`Failed to load sessions (${res.status})`);
			sessions = await res.json();
		} catch (err) {
			error = (err as Error).message;
		}
		loading = false;
	}

	async function createSession() {
		error = '';
		try {
			const res = await fetch('/api/chat/sessions', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ title: 'New Chat' })
			});
			if (!res.ok) throw new Error(`Failed to create session (${res.status})`);
			const session = await res.json();
			goto(`/dashboard/chat/${session.id}`);
		} catch (err) {
			error = (err as Error).message;
		}
	}

	async function deleteSession(id: string) {
		error = '';
		try {
			const res = await fetch(`/api/chat/sessions/${id}`, { method: 'DELETE' });
			if (!res.ok) throw new Error(`Failed to delete session (${res.status})`);
			await loadSessions();
		} catch (err) {
			error = (err as Error).message;
		}
	}

	$effect(() => { loadSessions(); });

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
	}
</script>

<svelte:head>
	<title>Chat | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<div class="flex items-start justify-between gap-4">
		<div>
			<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
				AI_CHAT_SYSTEM
			</div>
			<h1 class="pixel-headline text-4xl text-white leading-none">CHAT_SESSIONS</h1>
			<p class="text-slate-500 font-mono text-sm uppercase mt-2">Context-aware AI chat powered by your documents.</p>
		</div>
		<button
			onclick={createSession}
			class="bg-primary text-white font-bold px-6 py-3 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest hover:bg-indigo-500 transition-all shrink-0 flex items-center gap-2"
		>
			<span class="material-symbols-outlined text-lg">add</span>
			New_Chat
		</button>
	</div>

	{#if error}
		<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
			<span class="text-red-500 font-bold">ERR&gt;</span> {error}
		</div>
	{/if}

	{#if loading}
		<div class="retro-panel p-8 text-center">
			<p class="text-slate-500 font-mono text-sm uppercase animate-pulse">&gt; Loading sessions...</p>
		</div>
	{:else if sessions.length === 0}
		<div class="retro-panel p-12 text-center space-y-4">
			<span class="material-symbols-outlined text-slate-700 text-5xl block">forum</span>
			<p class="text-slate-500 font-mono text-sm uppercase">No chat sessions yet.</p>
			<button
				onclick={createSession}
				class="bg-primary text-white font-bold px-6 py-3 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest hover:bg-indigo-500 transition-all"
			>
				&gt; Start_First_Chat
			</button>
		</div>
	{:else}
		<div class="space-y-3">
			{#each sessions as session}
				<div class="retro-panel p-5 flex items-center justify-between gap-4 hover:border-primary/50 transition-colors">
					<a href="/dashboard/chat/{session.id}" class="flex items-center gap-4 min-w-0 flex-1">
						<span class="material-symbols-outlined text-primary text-xl shrink-0">chat_bubble</span>
						<div class="min-w-0">
							<p class="text-white font-bold text-sm truncate">{session.title}</p>
							<p class="text-[10px] font-mono text-slate-500 uppercase mt-1">{formatDate(session.updatedAt)}</p>
						</div>
					</a>
					<button
						onclick={() => deleteSession(session.id)}
						class="text-slate-600 hover:text-red-400 transition-colors shrink-0"
					>
						<span class="material-symbols-outlined text-lg">delete</span>
					</button>
				</div>
			{/each}
		</div>
	{/if}
</div>
