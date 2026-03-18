<script lang="ts">
	let users = $state<any[]>([]);
	let loading = $state(true);

	async function loadUsers() {
		const res = await fetch('/api/admin/users');
		if (res.ok) users = await res.json();
		loading = false;
	}

	async function toggleRole(userId: string, currentRole: string) {
		const newRole = currentRole === 'admin' ? 'user' : 'admin';
		const res = await fetch(`/api/admin/users/${userId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ role: newRole })
		});
		if (res.ok) await loadUsers();
	}

	async function deleteUser(userId: string) {
		if (!confirm('Delete this user? This cannot be undone.')) return;
		await fetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
		await loadUsers();
	}

	$effect(() => { loadUsers(); });

	function formatDate(dateStr: string) {
		return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
	}
</script>

<svelte:head>
	<title>Users | Admin | ArborVect</title>
</svelte:head>

<div class="p-6 md:p-8 space-y-8">
	<div>
		<div class="inline-block bg-red-500 text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase mb-3">
			USER_MANAGEMENT
		</div>
		<h1 class="pixel-headline text-4xl text-white leading-none">ALL_OPERATORS</h1>
		<p class="text-slate-500 font-mono text-sm uppercase mt-2">Manage operator accounts and access levels.</p>
	</div>

	{#if loading}
		<div class="retro-panel p-8 text-center">
			<p class="text-slate-500 font-mono text-sm uppercase animate-pulse">&gt; Loading users...</p>
		</div>
	{:else}
		<div class="space-y-3">
			{#each users as u}
				<div class="retro-panel p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
					<div class="flex items-center gap-4 min-w-0">
						{#if u.image}
							<img src={u.image} alt="" class="w-10 h-10 border-2 border-primary shrink-0" />
						{:else}
							<div class="w-10 h-10 bg-primary/20 border-2 border-primary flex items-center justify-center shrink-0">
								<span class="text-primary font-bold">{u.name?.[0]?.toUpperCase() ?? '?'}</span>
							</div>
						{/if}
						<div class="min-w-0">
							<p class="text-white font-bold text-sm truncate">{u.name}</p>
							<p class="text-[10px] font-mono text-slate-500 truncate">{u.email}</p>
							<p class="text-[10px] font-mono text-slate-600 uppercase mt-0.5">Joined {formatDate(u.createdAt)}</p>
						</div>
					</div>
					<div class="flex items-center gap-3 shrink-0">
						<span class="text-[10px] font-bold font-mono uppercase px-2 py-1 border {u.emailVerified ? 'text-green-400 border-green-500/30 bg-green-500/10' : 'text-yellow-400 border-yellow-500/30 bg-yellow-500/10'}">
							{u.emailVerified ? 'VERIFIED' : 'UNVERIFIED'}
						</span>
						<button
							onclick={() => toggleRole(u.id, u.role)}
							class="text-[10px] font-bold font-mono uppercase px-2 py-1 border transition-colors cursor-pointer {u.role === 'admin' ? 'text-red-400 border-red-500/30 bg-red-500/10 hover:bg-red-500/20' : 'text-slate-400 border-slate-500/30 bg-slate-500/10 hover:bg-slate-500/20'}"
						>
							{u.role}
						</button>
						<button
							onclick={() => deleteUser(u.id)}
							class="text-slate-600 hover:text-red-400 transition-colors"
							title="Delete user"
						>
							<span class="material-symbols-outlined text-lg">delete</span>
						</button>
					</div>
				</div>
			{/each}
		</div>
	{/if}
</div>
