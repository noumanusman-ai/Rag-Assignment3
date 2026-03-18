<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import { onMount } from 'svelte';
	import { authClient } from '$lib/auth-client';

	let status = $state<'verifying' | 'success' | 'error'>('verifying');
	let errorMessage = $state('');

	onMount(async () => {
		const token = page.url.searchParams.get('token');
		if (!token) {
			status = 'error';
			errorMessage = 'No verification token provided.';
			return;
		}

		try {
			const res = await fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`);
			if (!res.ok) {
				const data = await res.json().catch(() => ({ message: 'Verification failed.' }));
				status = 'error';
				errorMessage = data.message ?? 'Verification failed.';
			} else {
				status = 'success';
			}
		} catch {
			status = 'error';
			errorMessage = 'Network error during verification.';
		}
	});
</script>

<svelte:head>
	<title>Verify Email | ArborVect</title>
</svelte:head>

<div class="crt-overlay"></div>

<header class="w-full px-6 h-16 flex items-center justify-between border-b-4 border-border-subtle bg-background-dark sticky top-0 z-50">
	<a href="/" class="flex items-center gap-3">
		<div class="bg-primary p-1.5 border-2 border-white">
			<span class="material-symbols-outlined text-white text-xl">account_tree</span>
		</div>
		<span class="pixel-headline text-2xl font-bold tracking-widest text-white">ARBOR_VECT.SYS</span>
	</a>
</header>

<main class="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden min-h-[calc(100vh-4rem)]">
	<div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] -z-10"></div>
	<div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[120px] -z-10"></div>

	<div class="w-full max-w-[460px] space-y-8">
		{#if status === 'verifying'}
			<div class="text-center space-y-3">
				<div class="inline-block bg-yellow-500 text-black text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					PROCESSING_REQUEST
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">VERIFYING...</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Please wait while we validate your token.</p>
			</div>
			<div class="retro-panel p-8 border-primary">
				<div class="text-center space-y-6">
					<div class="w-20 h-20 mx-auto bg-yellow-500/10 border-2 border-yellow-500/30 flex items-center justify-center">
						<span class="material-symbols-outlined text-yellow-500 text-4xl animate-pulse">hourglass_top</span>
					</div>
					<p class="text-slate-400 font-mono text-sm uppercase">&gt; Validating verification token...</p>
				</div>
			</div>
		{:else if status === 'success'}
			<div class="text-center space-y-3">
				<div class="inline-block bg-green-500 text-black text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					VERIFICATION_COMPLETE
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">EMAIL<br/>VERIFIED</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Your operator account is now active.</p>
			</div>
			<div class="retro-panel p-8 border-primary">
				<div class="text-center space-y-6">
					<div class="w-20 h-20 mx-auto bg-green-500/10 border-2 border-green-500/30 flex items-center justify-center">
						<span class="material-symbols-outlined text-green-500 text-4xl">verified</span>
					</div>
					<div class="space-y-3">
						<div class="bg-green-500/10 border-2 border-green-500/30 p-3 text-green-400 text-xs font-mono uppercase">
							<span class="text-green-500 font-bold">OK&gt;</span> Email verified successfully. System access granted.
						</div>
					</div>
					<a
						href="/"
						class="block w-full bg-primary text-white text-center font-bold h-12 leading-[3rem] border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500"
					>
						&gt; Enter_System
					</a>
				</div>
			</div>
		{:else}
			<div class="text-center space-y-3">
				<div class="inline-block bg-red-500 text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					VERIFICATION_FAILED
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">ERROR</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Verification could not be completed.</p>
			</div>
			<div class="retro-panel p-8 border-primary">
				<div class="text-center space-y-6">
					<div class="w-20 h-20 mx-auto bg-red-500/10 border-2 border-red-500/30 flex items-center justify-center">
						<span class="material-symbols-outlined text-red-500 text-4xl">error</span>
					</div>
					<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
						<span class="text-red-500 font-bold">ERR&gt;</span> {errorMessage}
					</div>
					<div class="space-y-3">
						<a
							href="/signup"
							class="block w-full bg-primary text-white text-center font-bold h-12 leading-[3rem] border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500"
						>
							&gt; Try_Again
						</a>
						<a
							href="/signin"
							class="block w-full bg-black border-2 border-border-subtle text-slate-300 text-center font-bold h-12 leading-[3rem] hover:border-primary/50 hover:text-white uppercase text-xs tracking-widest transition-all font-mono"
						>
							&gt; Back_To_Sign_In
						</a>
					</div>
				</div>
			</div>
		{/if}
	</div>
</main>

<footer class="w-full px-6 py-8 flex flex-col items-center gap-4 border-t-4 border-border-subtle">
	<div class="text-[10px] text-slate-700 uppercase tracking-widest font-bold font-mono">
		&copy; 2024 ARBORVECT_INC.
	</div>
</footer>
