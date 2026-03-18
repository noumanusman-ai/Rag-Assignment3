<script lang="ts">
	import { page } from '$app/state';
	import { authClient } from '$lib/auth-client';

	const email = $derived(page.url.searchParams.get('email') ?? '');
	let resending = $state(false);
	let resent = $state(false);

	async function resendEmail() {
		if (!email || resending) return;
		resending = true;
		await fetch('/api/auth/send-verification-email', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ email })
		});
		resending = false;
		resent = true;
	}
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
		<div class="text-center space-y-3">
			<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
				EMAIL_DISPATCH_CONFIRMED
			</div>
			<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">CHECK_YOUR<br/>INBOX</h1>
			<p class="text-slate-500 font-mono text-sm uppercase">Verification link has been transmitted.</p>
		</div>

		<div class="retro-panel p-8 border-primary">
			<div class="text-center space-y-6">
				<div class="w-20 h-20 mx-auto bg-primary/10 border-2 border-primary/30 flex items-center justify-center">
					<span class="material-symbols-outlined text-primary text-4xl">mark_email_read</span>
				</div>

				<div class="space-y-3">
					<p class="text-slate-300 font-mono text-sm uppercase leading-relaxed">
						&gt; Verification email dispatched to:
					</p>
					{#if email}
						<div class="bg-black border-2 border-border-subtle px-4 py-3">
							<span class="text-primary font-mono text-sm font-bold">{email}</span>
						</div>
					{/if}
					<p class="text-slate-500 font-mono text-xs uppercase leading-relaxed">
						Click the link in the email to activate your operator account. Check your spam folder if you don't see it.
					</p>
				</div>

				<div class="border-t-2 border-border-subtle pt-6 space-y-4">
					{#if resent}
						<div class="bg-green-500/10 border-2 border-green-500/30 p-3 text-green-400 text-xs font-mono uppercase">
							<span class="text-green-500 font-bold">OK&gt;</span> Verification email re-sent successfully.
						</div>
					{/if}
					<button
						onclick={resendEmail}
						disabled={resending || resent}
						class="w-full bg-black border-2 border-border-subtle hover:border-primary/50 text-slate-300 hover:text-white font-bold h-12 uppercase text-xs tracking-widest transition-all font-mono disabled:opacity-50 disabled:cursor-not-allowed"
					>
						{resending ? '> TRANSMITTING...' : '> Resend_Verification'}
					</button>
					<a
						href="/signin"
						class="block w-full bg-primary text-white text-center font-bold h-12 leading-[3rem] border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500"
					>
						&gt; Back_To_Sign_In
					</a>
				</div>
			</div>
		</div>
	</div>
</main>

<footer class="w-full px-6 py-8 flex flex-col items-center gap-4 border-t-4 border-border-subtle">
	<div class="text-[10px] text-slate-700 uppercase tracking-widest font-bold font-mono">
		&copy; 2024 ARBORVECT_INC.
	</div>
</footer>
