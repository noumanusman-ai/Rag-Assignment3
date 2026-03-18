<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '$lib/auth-client';

	let password = $state('');
	let confirmPassword = $state('');
	let loading = $state(false);
	let error = $state('');
	let success = $state(false);

	async function handleReset(e: Event) {
		e.preventDefault();
		error = '';

		if (password !== confirmPassword) {
			error = 'Passwords do not match.';
			return;
		}

		if (password.length < 8) {
			error = 'Password must be at least 8 characters.';
			return;
		}

		loading = true;

		const token = page.url.searchParams.get('token');
		if (!token) {
			error = 'No reset token found. Please request a new link.';
			loading = false;
			return;
		}

		try {
			const res = await fetch('/api/auth/reset-password', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ newPassword: password, token })
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({ message: 'Failed to reset password.' }));
				error = data.message ?? 'Failed to reset password.';
				loading = false;
				return;
			}
		} catch {
			error = 'Network error. Please try again.';
			loading = false;
			return;
		}

		loading = false;
		success = true;
	}
</script>

<svelte:head>
	<title>Reset Password | ArborVect</title>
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
		{#if !success}
			<div class="text-center space-y-3">
				<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					CREDENTIAL_UPDATE
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">RESET<br/>PASSWORD</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Enter your new password below.</p>
			</div>

			<div class="retro-panel p-8 border-primary">
				<form onsubmit={handleReset} class="space-y-5">
					{#if error}
						<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
							<span class="text-red-500 font-bold">ERR&gt;</span> {error}
						</div>
					{/if}

					<div class="space-y-2">
						<label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">New_Password</label>
						<input
							bind:value={password}
							class="w-full bg-black border-2 border-border-subtle px-4 py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:border-primary focus:outline-none transition-colors"
							placeholder="••••••••"
							type="password"
							required
							minlength="8"
						/>
					</div>
					<div class="space-y-2">
						<label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Confirm_Password</label>
						<input
							bind:value={confirmPassword}
							class="w-full bg-black border-2 border-border-subtle px-4 py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:border-primary focus:outline-none transition-colors"
							placeholder="••••••••"
							type="password"
							required
							minlength="8"
						/>
					</div>
					<button
						type="submit"
						disabled={loading}
						class="w-full bg-primary text-white font-bold h-12 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{loading ? '> PROCESSING...' : '> Update_Password'}
					</button>
				</form>
			</div>
		{:else}
			<div class="text-center space-y-3">
				<div class="inline-block bg-green-500 text-black text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					PASSWORD_UPDATED
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">SUCCESS</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Your password has been updated.</p>
			</div>

			<div class="retro-panel p-8 border-primary">
				<div class="text-center space-y-6">
					<div class="w-20 h-20 mx-auto bg-green-500/10 border-2 border-green-500/30 flex items-center justify-center">
						<span class="material-symbols-outlined text-green-500 text-4xl">lock_reset</span>
					</div>
					<div class="bg-green-500/10 border-2 border-green-500/30 p-3 text-green-400 text-xs font-mono uppercase">
						<span class="text-green-500 font-bold">OK&gt;</span> Password reset complete. You may now sign in with your new credentials.
					</div>
					<a
						href="/signin"
						class="block w-full bg-primary text-white text-center font-bold h-12 leading-[3rem] border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500"
					>
						&gt; Sign_In_Now
					</a>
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
