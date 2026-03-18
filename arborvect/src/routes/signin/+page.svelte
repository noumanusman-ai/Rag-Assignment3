<script lang="ts">
	import { authClient } from '$lib/auth-client';
	import { goto } from '$app/navigation';

	let email = $state('');
	let password = $state('');
	let loading = $state(false);
	let error = $state('');

	async function handleSignIn(e: Event) {
		e.preventDefault();
		loading = true;
		error = '';

		const { error: err } = await authClient.signIn.email({
			email,
			password
		});

		if (err) {
			error = err.message ?? 'Invalid credentials.';
			loading = false;
			return;
		}

		// Fetch session to get role for redirect
		const session = await authClient.getSession();
		const role = (session?.data?.user as any)?.role ?? 'user';
		goto(role === 'admin' ? '/admin' : '/dashboard');
	}
</script>

<svelte:head>
	<title>Sign In | ArborVect</title>
</svelte:head>

<div class="crt-overlay"></div>

<!-- Navbar -->
<header class="w-full px-6 h-16 flex items-center justify-between border-b-4 border-border-subtle bg-background-dark sticky top-0 z-50">
	<a href="/" class="flex items-center gap-3">
		<div class="bg-primary p-1.5 border-2 border-white">
			<span class="material-symbols-outlined text-white text-xl">account_tree</span>
		</div>
		<span class="pixel-headline text-2xl font-bold tracking-widest text-white">ARBOR_VECT.SYS</span>
	</a>
	<div class="flex items-center gap-4">
		<span class="hidden sm:inline text-xs font-mono text-slate-500 uppercase">New_operator?</span>
		<a class="text-xs font-bold text-primary hover:bg-primary hover:text-white px-2 py-1 transition-colors uppercase tracking-wider" href="/signup">[SIGN_UP]</a>
	</div>
</header>

<!-- Main -->
<main class="flex-1 flex flex-col items-center justify-center p-6 relative overflow-hidden min-h-[calc(100vh-4rem)]">
	<!-- Background glow -->
	<div class="absolute top-1/4 left-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[120px] -z-10"></div>
	<div class="absolute bottom-1/4 right-1/4 w-96 h-96 bg-primary/5 rounded-full blur-[120px] -z-10"></div>

	<div class="w-full max-w-[460px] space-y-8">
		<!-- Heading -->
		<div class="text-center space-y-3">
			<div class="inline-block bg-primary text-white text-[10px] px-3 py-1 font-bold tracking-widest uppercase">
				OPERATOR_AUTHENTICATION
			</div>
			<h1 class="pixel-headline text-5xl md:text-6xl font-black text-white leading-none">WELCOME_BACK</h1>
			<p class="text-slate-500 font-mono text-sm uppercase">Authenticate to access your workspace.</p>
		</div>

		<!-- Card -->
		<div class="retro-panel p-8 border-primary">
			<!-- Social Sign In -->
			<div class="space-y-3">
				<button
					onclick={() => authClient.signIn.social({ provider: 'google', callbackURL: '/dashboard' })}
					class="w-full flex items-center justify-center gap-3 h-12 bg-black border-2 border-border-subtle hover:border-primary/50 transition-all font-bold text-sm font-mono uppercase tracking-wider text-slate-300 hover:text-white"
				>
					<svg class="w-5 h-5" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
						<path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path>
						<path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path>
						<path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path>
						<path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path>
					</svg>
					<span>Google_Auth</span>
				</button>
				<button
					onclick={() => authClient.signIn.social({ provider: 'github', callbackURL: '/dashboard' })}
					class="w-full flex items-center justify-center gap-3 h-12 bg-black border-2 border-border-subtle hover:border-primary/50 transition-all font-bold text-sm font-mono uppercase tracking-wider text-slate-300 hover:text-white"
				>
					<svg class="w-5 h-5 fill-white" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
						<path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"></path>
					</svg>
					<span>GitHub_Auth</span>
				</button>
			</div>

			<!-- Divider -->
			<div class="relative my-8">
				<div class="absolute inset-0 flex items-center">
					<span class="w-full border-t-2 border-border-subtle"></span>
				</div>
				<div class="relative flex justify-center">
					<span class="bg-[#0a0a0a] px-4 text-[10px] text-slate-500 font-bold tracking-widest uppercase">OR_SIGN_IN_WITH_EMAIL</span>
				</div>
			</div>

			<!-- Email Form -->
			<form onsubmit={handleSignIn} class="space-y-5">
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
				<div class="space-y-2">
					<div class="flex items-center justify-between">
						<label class="text-[10px] font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
						<a href="/auth/forgot-password" class="text-[10px] font-bold text-primary hover:text-white uppercase tracking-wider transition-colors">Forgot_Password?</a>
					</div>
					<input
						bind:value={password}
						class="w-full bg-black border-2 border-border-subtle px-4 py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:border-primary focus:outline-none transition-colors"
						placeholder="••••••••"
						type="password"
						required
					/>
				</div>
				<button
					type="submit"
					disabled={loading}
					class="w-full bg-primary text-white font-bold h-12 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest transition-all hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
				>
					{loading ? '> AUTHENTICATING...' : '> Access_System'}
				</button>
			</form>
		</div>

		<!-- Footer Link -->
		<p class="text-center text-slate-500 text-sm font-mono uppercase">
			New operator?
			<a class="font-bold text-primary hover:bg-primary hover:text-white px-1 transition-colors" href="/signup">Register_Now</a>
		</p>
	</div>
</main>

<footer class="w-full px-6 py-8 flex flex-col items-center gap-4 border-t-4 border-border-subtle">
	<div class="flex gap-8 text-xs font-bold font-mono text-slate-600 uppercase tracking-wider">
		<a class="hover:text-primary transition-colors" href="#">Docs</a>
		<a class="hover:text-primary transition-colors" href="#">Status</a>
		<a class="hover:text-primary transition-colors" href="#">Contact</a>
	</div>
	<div class="text-[10px] text-slate-700 uppercase tracking-widest font-bold font-mono">
		&copy; 2024 ARBORVECT_INC.
	</div>
</footer>
