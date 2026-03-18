<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';

	let { data, children } = $props();
	let sidebarOpen = $state(false);

	const user = $derived(data.user);
	const isAdmin = $derived(user.role === 'admin');
	const pathname = $derived(page.url.pathname);

	const navItems = [
		{ href: '/dashboard', icon: 'dashboard', label: 'Dashboard', exact: true },
		{ href: '/dashboard/documents', icon: 'description', label: 'Documents', exact: false },
		{ href: '/dashboard/chat', icon: 'chat', label: 'Chat', exact: false }
	];

	const adminItems = [
		{ href: '/admin', icon: 'admin_panel_settings', label: 'Admin', exact: true },
		{ href: '/admin/users', icon: 'group', label: 'Users', exact: false },
		{ href: '/admin/documents', icon: 'folder_open', label: 'All_Docs', exact: false }
	];

	function isActive(item: { href: string; exact: boolean }): boolean {
		if (item.exact) return pathname === item.href;
		return pathname === item.href || pathname.startsWith(item.href + '/');
	}

	async function handleLogout() {
		await authClient.signOut();
		goto('/');
	}
</script>

<div class="crt-overlay"></div>

<div class="flex h-screen overflow-hidden">
	<!-- Sidebar -->
	<aside class="hidden md:flex w-64 flex-col border-r-4 border-border-subtle bg-background-dark shrink-0">
		<!-- Logo -->
		<a href="/" class="flex items-center gap-3 px-5 h-16 border-b-4 border-border-subtle shrink-0">
			<div class="bg-primary p-1.5 border-2 border-white">
				<span class="material-symbols-outlined text-white text-lg">account_tree</span>
			</div>
			<span class="pixel-headline text-xl font-bold tracking-widest text-white">ARBOR_VECT</span>
		</a>

		<!-- Nav -->
		<nav class="flex-1 overflow-y-auto py-4 px-3 space-y-1">
			<div class="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-2 mb-2">System</div>
			{#each navItems as item}
				<a
					href={item.href}
					class="flex items-center gap-3 px-3 py-2.5 text-xs font-bold font-mono uppercase tracking-wider transition-colors {isActive(item) ? 'bg-primary text-white' : 'text-slate-400 hover:text-white hover:bg-border-subtle'}"
				>
					<span class="material-symbols-outlined text-lg">{item.icon}</span>
					{item.label}
				</a>
			{/each}

			{#if isAdmin}
				<div class="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-2 mt-6 mb-2">Admin</div>
				{#each adminItems as item}
					<a
						href={item.href}
						class="flex items-center gap-3 px-3 py-2.5 text-xs font-bold font-mono uppercase tracking-wider transition-colors {isActive(item) ? 'bg-primary text-white' : 'text-slate-400 hover:text-white hover:bg-border-subtle'}"
					>
						<span class="material-symbols-outlined text-lg">{item.icon}</span>
						{item.label}
					</a>
				{/each}
			{/if}
		</nav>

		<!-- User -->
		<div class="border-t-4 border-border-subtle p-4 shrink-0">
			<div class="flex items-center gap-3 mb-3">
				{#if user.image}
					<img src={user.image} alt="" class="w-8 h-8 border-2 border-primary" />
				{:else}
					<div class="w-8 h-8 bg-primary/20 border-2 border-primary flex items-center justify-center">
						<span class="text-primary text-xs font-bold">{user.name?.[0]?.toUpperCase() ?? '?'}</span>
					</div>
				{/if}
				<div class="min-w-0">
					<p class="text-xs font-bold text-white truncate">{user.name}</p>
					<p class="text-[10px] text-slate-500 font-mono uppercase">{user.role}</p>
				</div>
			</div>
			<button
				onclick={handleLogout}
				class="w-full bg-black border-2 border-border-subtle hover:border-red-500/50 text-slate-400 hover:text-red-400 font-bold py-2 text-[10px] uppercase tracking-widest transition-colors font-mono"
			>
				&gt; Logout
			</button>
		</div>
	</aside>

	<!-- Mobile header -->
	<div class="flex flex-col flex-1 min-w-0">
		<header class="md:hidden flex items-center justify-between px-4 h-14 border-b-4 border-border-subtle bg-background-dark shrink-0">
			<button onclick={() => sidebarOpen = !sidebarOpen} class="text-white">
				<span class="material-symbols-outlined">menu</span>
			</button>
			<span class="pixel-headline text-lg font-bold tracking-widest text-white">ARBOR_VECT</span>
			<div class="w-6"></div>
		</header>

		<!-- Main content -->
		<main class="flex-1 overflow-y-auto">
			{@render children()}
		</main>
	</div>
</div>

<!-- Mobile sidebar overlay -->
{#if sidebarOpen}
	<div class="fixed inset-0 z-50 md:hidden">
		<button class="absolute inset-0 bg-black/60" onclick={() => sidebarOpen = false}></button>
		<aside class="absolute left-0 top-0 bottom-0 w-64 flex flex-col border-r-4 border-border-subtle bg-background-dark">
			<div class="flex items-center gap-3 px-5 h-14 border-b-4 border-border-subtle">
				<div class="bg-primary p-1.5 border-2 border-white">
					<span class="material-symbols-outlined text-white text-lg">account_tree</span>
				</div>
				<span class="pixel-headline text-xl font-bold tracking-widest text-white">ARBOR_VECT</span>
			</div>
			<nav class="flex-1 overflow-y-auto py-4 px-3 space-y-1">
				{#each navItems as item}
					<a href={item.href} onclick={() => sidebarOpen = false}
						class="flex items-center gap-3 px-3 py-2.5 text-xs font-bold font-mono uppercase tracking-wider transition-colors {isActive(item) ? 'bg-primary text-white' : 'text-slate-400 hover:text-white hover:bg-border-subtle'}"
					>
						<span class="material-symbols-outlined text-lg">{item.icon}</span>
						{item.label}
					</a>
				{/each}
				{#if isAdmin}
					<div class="text-[10px] font-bold text-slate-600 uppercase tracking-widest px-2 mt-6 mb-2">Admin</div>
					{#each adminItems as item}
						<a href={item.href} onclick={() => sidebarOpen = false}
							class="flex items-center gap-3 px-3 py-2.5 text-xs font-bold font-mono uppercase tracking-wider transition-colors {isActive(item) ? 'bg-primary text-white' : 'text-slate-400 hover:text-white hover:bg-border-subtle'}"
						>
							<span class="material-symbols-outlined text-lg">{item.icon}</span>
							{item.label}
						</a>
					{/each}
				{/if}
			</nav>
		</aside>
	</div>
{/if}
