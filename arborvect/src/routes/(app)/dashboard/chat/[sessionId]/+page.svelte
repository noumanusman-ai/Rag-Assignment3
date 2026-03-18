<script lang="ts">
	import { page } from '$app/state';
	import { Chat } from '@ai-sdk/svelte';
	import MarkdownRenderer from '$lib/components/chat/MarkdownRenderer.svelte';
	import { onMount, tick } from 'svelte';

	const sessionId = page.params.sessionId!;

	let messagesContainer: HTMLDivElement;
	let dbMessages = $state<any[]>([]);
	let sessionTitle = $state('New Chat');
	let copiedId = $state('');
	let inputText = $state('');

	class ChatTransport {
		api = '/api/chat';
		async sendMessages({ messages, abortSignal }: any) {
			const lastUserMsg = [...messages].reverse().find((m: any) => m.role === 'user');
			const text = lastUserMsg?.parts?.filter((p: any) => p.type === 'text').map((p: any) => p.text).join('') ?? '';

			const res = await fetch(this.api, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionId, message: text }),
				signal: abortSignal
			});
			if (!res.ok) throw new Error(`Chat API error: ${res.status}`);
			return res.body!;
		}
		async reconnectToStream() {
			return undefined;
		}
	}

	const chat = new Chat({ transport: new ChatTransport() as any });

	async function loadMessages() {
		const res = await fetch(`/api/chat/sessions/${sessionId}/messages`);
		if (res.ok) dbMessages = await res.json();
	}

	async function loadSession() {
		const res = await fetch(`/api/chat/sessions/${sessionId}`);
		if (res.ok) {
			const data = await res.json();
			sessionTitle = data.title;
		}
	}

	onMount(() => {
		loadSession();
		loadMessages();
	});

	$effect(() => {
		if (chat.messages.length) {
			tick().then(() => {
				messagesContainer?.scrollTo({ top: messagesContainer.scrollHeight, behavior: 'smooth' });
			});
		}
	});

	async function handleSend() {
		if (!inputText.trim() || chat.status === 'streaming') return;
		const msg = inputText;
		inputText = '';
		await chat.sendMessage({ text: msg });
		loadMessages();
	}

	function handleKeydown(e: KeyboardEvent) {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	}

	async function copyMessage(content: string, id: string) {
		await navigator.clipboard.writeText(content);
		copiedId = id;
		setTimeout(() => copiedId = '', 2000);
	}

	function getSourcesForMessage(msgId: string) {
		const dbMsg = dbMessages.find((m) => m.id === msgId);
		if (!dbMsg?.sources) return [];
		try { return JSON.parse(dbMsg.sources); } catch { return []; }
	}

	function getMessageText(message: any): string {
		const textParts = message.parts?.filter((p: any) => p.type === 'text') ?? [];
		if (textParts.length > 0) return textParts.map((p: any) => p.text).join('');
		return '';
	}
</script>

<svelte:head>
	<title>{sessionTitle} | Chat | ArborVect</title>
</svelte:head>

<div class="flex flex-col h-full">
	<!-- Chat Header -->
	<div class="shrink-0 px-6 py-3 border-b-4 border-border-subtle flex items-center justify-between bg-background-dark">
		<div class="flex items-center gap-3 min-w-0">
			<a href="/dashboard/chat" class="text-slate-500 hover:text-white transition-colors shrink-0">
				<span class="material-symbols-outlined text-xl">arrow_back</span>
			</a>
			<div class="min-w-0">
				<h2 class="pixel-headline text-lg text-white truncate">{sessionTitle}</h2>
				<p class="text-[10px] font-mono text-slate-500 uppercase">Session: {sessionId.slice(0, 8)}...</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			{#if chat.status === 'streaming'}
				<span class="text-[10px] font-mono text-yellow-400 uppercase animate-pulse">STREAMING...</span>
			{/if}
		</div>
	</div>

	<!-- Messages -->
	<div bind:this={messagesContainer} class="flex-1 overflow-y-auto p-6 space-y-6">
		{#if chat.messages.length === 0 && chat.status !== 'streaming'}
			<div class="flex flex-col items-center justify-center h-full text-center space-y-4">
				<span class="material-symbols-outlined text-slate-700 text-6xl">smart_toy</span>
				<div>
					<p class="pixel-headline text-2xl text-slate-600">AWAITING_INPUT</p>
					<p class="text-xs font-mono text-slate-600 uppercase mt-2">Ask a question about your uploaded documents.</p>
				</div>
			</div>
		{/if}

		{#each chat.messages as message (message.id)}
			{@const text = getMessageText(message)}
			<div class="flex gap-4 {message.role === 'user' ? 'flex-row-reverse' : ''}">
				<!-- Avatar -->
				<div class="shrink-0 w-8 h-8 border-2 flex items-center justify-center {message.role === 'user' ? 'bg-primary/20 border-primary' : 'bg-green-500/20 border-green-500/50'}">
					<span class="material-symbols-outlined text-sm {message.role === 'user' ? 'text-primary' : 'text-green-400'}">
						{message.role === 'user' ? 'person' : 'smart_toy'}
					</span>
				</div>

				<!-- Message Content -->
				<div class="max-w-[75%] min-w-0 space-y-2">
					<div class="retro-panel p-4 {message.role === 'user' ? 'border-primary bg-primary/5' : 'bg-[#050505]'}">
						{#if message.role === 'assistant'}
							<MarkdownRenderer content={text} />
							{#if chat.messages[chat.messages.length - 1]?.id === message.id && chat.status === 'streaming'}
								<span class="inline-block w-2 h-4 bg-primary animate-pulse mt-1"></span>
							{/if}
						{:else}
							<p class="text-sm font-mono text-white leading-relaxed whitespace-pre-wrap">{text}</p>
						{/if}
					</div>

					<!-- Message actions -->
					<div class="flex items-center gap-3 {message.role === 'user' ? 'justify-end' : ''}">
						<span class="text-[10px] font-mono text-slate-700 uppercase">
							{message.role === 'user' ? 'USR' : 'AV_SYS'}
						</span>
						<button
							onclick={() => copyMessage(text, message.id)}
							class="text-slate-700 hover:text-slate-400 transition-colors"
							title="Copy"
						>
							<span class="material-symbols-outlined text-sm">
								{copiedId === message.id ? 'check' : 'content_copy'}
							</span>
						</button>
					</div>

					<!-- Sources / Citations -->
					{#if message.role === 'assistant'}
						{@const sources = getSourcesForMessage(message.id)}
						{#if sources.length > 0}
							<div class="flex flex-wrap gap-2 mt-2">
								{#each sources as source}
									<span class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400 font-mono" title={source.content?.slice(0, 200)}>
										REF: {source.documentTitle}[{source.chunkIndex}]
									</span>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		{/each}
	</div>

	<!-- Error -->
	{#if chat.error}
		<div class="mx-6 mb-2 bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
			<span class="text-red-500 font-bold">ERR&gt;</span> {chat.error.message}
		</div>
	{/if}

	<!-- Input -->
	<div class="shrink-0 border-t-4 border-border-subtle p-4 bg-background-dark">
		<div class="flex gap-3">
			<div class="flex-1 flex items-center gap-3 bg-black border-2 border-border-subtle focus-within:border-primary px-4 transition-colors">
				<span class="text-primary font-mono font-bold text-sm">&gt;</span>
				<input
					bind:value={inputText}
					onkeydown={handleKeydown}
					class="flex-1 bg-transparent border-none py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:outline-none"
					placeholder="Ask about your documents..."
					disabled={chat.status === 'streaming'}
				/>
			</div>
			<button
				onclick={handleSend}
				disabled={chat.status === 'streaming' || !inputText.trim()}
				class="bg-primary text-white font-bold px-6 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
			>
				<span class="material-symbols-outlined text-lg">send</span>
			</button>
		</div>
	</div>
</div>
