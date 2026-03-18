<script lang="ts">
	import { authClient } from '$lib/auth-client';

	let email = $state('');
	let loading = $state(false);
	let sent = $state(false);
	let error = $state('');

	async function handleSubmit(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		try {
			const res = await fetch('/api/auth/request-password-reset', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email, redirectTo: '/auth/reset-password' })
			});
			if (!res.ok) {
				const data = await res.json().catch(() => ({ message: 'Something went wrong.' }));
				error = data.message ?? 'Something went wrong.';
				loading = false;
				return;
			}
		} catch {
			error = 'Network error. Please try again.';
			loading = false;
			return;
		}

		loading = false;
		sent = true;
	}
</script>

<svelte:head>
	<title>Forgot Password | ArborVect</title>
</svelte:head>

<div class="crt-overlay"></div>

<header class="w-full px-6 h-16 flex items-center justify-between border-b-4 border-border-subtle bg-background-dark sticky top-0 z-50">
	<a href="/" class="flex items-center gap-3">
		<div class="bg-primary p-1.5 border-2 border-white">
			<span class="material-symbols-outlined text-white text-xl">account_tree</span>
		</div>
		<span class="pixel-headline text-2xl font-bold tracking-widest text-white">ARBOR_VECT.SYS</span>
	</a>
	<div class="flex items-center gap-4">
		<a class="text-xs font-bold text-primary hover:bg-primary hover:text-white px-2 py-1 transition-colors uppercase tracking-wider" href="/signin">[SIGN_IN]</a>
	</div>
</header>

<main class="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden min-h-[calc(100vh-4rem)]">
	<div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] -z-10"></div>
	<div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[120px] -z-10"></div>

	<div class="w-full max-w-[460px] space-y-8">
		{#if !sent}
			<div class="text-center space-y-3">
				<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					PASSWORD_RECOVERY
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">FORGOT<br/>PASSWORD</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Enter your email to receive a reset link.</p>
			</div>

			<div class="retro-panel p-8 border-primary">
				<form onsubmit={handleSubmit} class="space-y-5">
					{#if error}
						<div class="bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
							<span class="text-red-500 font-bold">ERR&gt;</span> {error}
						</div>
					{/if}

					<div class="space-y-2">
						<label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Email_Address</label>
						<input
							bind:value={email}
							class="w-full bg-black border-2 border-border-subtle px-4 py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:border-primary focus:outline-none transition-colors"
							placeholder="name@company.com"
							type="email"
							required
						/>
					</div>
					<button
						type="submit"
						disabled={loading}
						class="w-full bg-primary text-white font-bold h-12 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{loading ? '> TRANSMITTING...' : '> Send_Reset_Link'}
					</button>
				</form>

				<div class="mt-6 pt-6 border-t-2 border-border-subtle">
					<a
						href="/signin"
						class="block w-full bg-black border-2 border-border-subtle text-slate-300 text-center font-bold h-12 leading-[3rem] hover:border-primary/50 hover:text-white uppercase text-xs tracking-widest transition-all font-mono"
					>
						&gt; Back_To_Sign_In
					</a>
				</div>
			</div>
		{:else}
			<div class="text-center space-y-3">
				<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
					RESET_LINK_DISPATCHED
				</div>
				<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">CHECK_YOUR<br/>INBOX</h1>
				<p class="text-slate-500 font-mono text-sm uppercase">Password reset link has been transmitted.</p>
			</div>

			<div class="retro-panel p-8 border-primary">
				<div class="text-center space-y-6">
					<div class="w-20 h-20 mx-auto bg-primary/10 border-2 border-primary/30 flex items-center justify-center">
						<span class="material-symbols-outlined text-primary text-4xl">forward_to_inbox</span>
					</div>

					<div class="space-y-3">
						<p class="text-slate-300 font-mono text-sm uppercase leading-relaxed">
							&gt; Reset link dispatched to:
						</p>
						<div class="bg-black border-2 border-border-subtle px-4 py-3">
							<span class="text-primary font-mono text-sm font-bold">{email}</span>
						</div>
						<p class="text-slate-500 font-mono text-xs uppercase leading-relaxed">
							Follow the link in the email to set a new password. Check your spam folder if you don't see it.
						</p>
					</div>

					<a
						href="/signin"
						class="block w-full bg-primary text-white text-center font-bold h-12 leading-[3rem] border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500"
					>
						&gt; Back_To_Sign_In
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
