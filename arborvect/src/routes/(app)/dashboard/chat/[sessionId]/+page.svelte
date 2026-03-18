<script lang="ts">
	import { page } from '$app/state';
	import MarkdownRenderer from '$lib/components/chat/MarkdownRenderer.svelte';
	import { onMount, tick } from 'svelte';

	const sessionId = page.params.sessionId!;

	// ── State ───────────────────────────────────────────────────
	let messagesContainer: HTMLDivElement;
	let allMessages = $state<any[]>([]);
	let sessionTitle = $state('New Chat');
	let sessionDocIds = $state<string[]>([]);
	let copiedId = $state('');
	let inputText = $state('');
	let streaming = $state(false);
	let streamingContent = $state('');
	let errorMsg = $state('');
	let editingId = $state<string | null>(null);
	let editText = $state('');
	let showDocPicker = $state(false);
	let userDocuments = $state<any[]>([]);

	// ── Tree navigation state ──────────────────────────────────
	// branchSelections[parentId] = chosen child index
	let branchSelections = $state<Record<string, number>>({});

	// ── Derived: active path through the tree ──────────────────
	const activePath = $derived.by(() => {
		if (allMessages.length === 0) return [];
		const childrenOf = new Map<string | null, any[]>();
		for (const m of allMessages) {
			const key = m.parentId ?? null;
			if (!childrenOf.has(key)) childrenOf.set(key, []);
			childrenOf.get(key)!.push(m);
		}
		// Sort children by createdAt
		for (const [, children] of childrenOf) {
			children.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
		}

		const path: any[] = [];
		let currentParent: string | null = null;
		while (true) {
			const children = childrenOf.get(currentParent);
			if (!children || children.length === 0) break;
			const idx = branchSelections[currentParent ?? '__root'] ?? children.length - 1;
			const chosen = children[Math.min(idx, children.length - 1)];
			path.push(chosen);
			currentParent = chosen.id;
		}
		return path;
	});

	// Get siblings at a given parent
	function getSiblings(parentId: string | null): any[] {
		return allMessages
			.filter((m) => (m.parentId ?? null) === (parentId ?? null))
			.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
	}

	function getSiblingIndex(message: any): number {
		const siblings = getSiblings(message.parentId);
		return siblings.findIndex((s) => s.id === message.id);
	}

	function getSiblingCount(message: any): number {
		return getSiblings(message.parentId).length;
	}

	function navigateBranch(parentId: string | null, direction: number) {
		const key = parentId ?? '__root';
		const siblings = getSiblings(parentId);
		const current = branchSelections[key] ?? siblings.length - 1;
		const next = Math.max(0, Math.min(siblings.length - 1, current + direction));
		branchSelections = { ...branchSelections, [key]: next };
	}

	// The last message in the active path — used as parentMessageId for new messages
	const lastActiveMessage = $derived(activePath.length > 0 ? activePath[activePath.length - 1] : null);

	// ── Data loading ───────────────────────────────────────────
	async function loadMessages() {
		const res = await fetch(`/api/chat/sessions/${sessionId}/messages`);
		if (res.ok) allMessages = await res.json();
	}

	async function loadSession() {
		const res = await fetch(`/api/chat/sessions/${sessionId}`);
		if (res.ok) {
			const data = await res.json();
			sessionTitle = data.title;
			try { sessionDocIds = JSON.parse(data.documentIds); } catch { sessionDocIds = []; }
		}
	}

	async function loadDocuments() {
		const res = await fetch('/api/documents');
		if (res.ok) userDocuments = await res.json();
	}

	onMount(() => {
		loadSession();
		loadMessages();
		loadDocuments();
	});

	function scrollToBottom() {
		tick().then(() => {
			messagesContainer?.scrollTo({ top: messagesContainer.scrollHeight, behavior: 'smooth' });
		});
	}

	// ── Send message (new, edit, or regenerate) ────────────────
	async function sendMessage(msg: string, parentId: string | null) {
		if (!msg.trim() || streaming) return;
		errorMsg = '';
		streaming = true;
		streamingContent = '';

		// Optimistically add user message
		allMessages = [...allMessages, {
			id: 'temp-user-' + Date.now(),
			parentId,
			role: 'user',
			content: msg,
			sources: null,
			createdAt: new Date().toISOString()
		}];
		// Select the new branch
		const key = parentId ?? '__root';
		const siblings = allMessages.filter((m) => (m.parentId ?? null) === (parentId ?? null));
		branchSelections = { ...branchSelections, [key]: siblings.length - 1 };
		scrollToBottom();

		try {
			const res = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ sessionId, message: msg, parentMessageId: parentId })
			});

			if (!res.ok) {
				const data = await res.json().catch(() => ({ message: 'Chat request failed' }));
				errorMsg = data.message ?? `Error: ${res.status}`;
				streaming = false;
				return;
			}

			const reader = res.body!.getReader();
			const decoder = new TextDecoder();
			while (true) {
				const { done, value } = await reader.read();
				if (done) break;
				streamingContent += decoder.decode(value, { stream: true });
				scrollToBottom();
			}
		} catch (err: any) {
			errorMsg = err.message ?? 'Network error';
		}

		streaming = false;
		streamingContent = '';
		await loadMessages();
		scrollToBottom();
	}

	async function handleSend() {
		const msg = inputText;
		inputText = '';
		await sendMessage(msg, lastActiveMessage?.id ?? null);
	}

	// Edit a user message → creates a new branch from the same parent
	async function handleEdit(message: any) {
		const msg = editText;
		editingId = null;
		editText = '';
		// Branch from the same parent as the edited message
		await sendMessage(msg, message.parentId);
	}

	// Regenerate an assistant message → creates a new branch from the same parent (the user message)
	async function handleRegenerate(message: any) {
		if (!message.parentId) return;
		// Find the user message that is the parent
		const parentMsg = allMessages.find((m) => m.id === message.parentId);
		if (!parentMsg) return;
		// Re-send the same user message, branching from the same grandparent
		await sendMessage(parentMsg.content, parentMsg.parentId);
	}

	function startEdit(message: any) {
		editingId = message.id;
		editText = message.content;
	}

	function cancelEdit() {
		editingId = null;
		editText = '';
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

	function getSources(msg: any) {
		if (!msg?.sources) return [];
		try {
			const parsed = JSON.parse(msg.sources);
			return parsed.filter((s: any) => s.similarity >= 0.3);
		} catch { return []; }
	}

	// ── Document tagging ───────────────────────────────────────
	function isDocSelected(docId: string) {
		return sessionDocIds.includes(docId);
	}

	async function toggleDoc(docId: string) {
		const newIds = isDocSelected(docId)
			? sessionDocIds.filter((id) => id !== docId)
			: [...sessionDocIds, docId];
		sessionDocIds = newIds;
		await fetch(`/api/chat/sessions/${sessionId}`, {
			method: 'PATCH',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ documentIds: newIds })
		});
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
				<p class="text-[10px] font-mono text-slate-500 uppercase">
					Session: {sessionId.slice(0, 8)}...
					{#if sessionDocIds.length > 0}
						<span class="text-primary">// {sessionDocIds.length} doc{sessionDocIds.length > 1 ? 's' : ''} tagged</span>
					{/if}
				</p>
			</div>
		</div>
		<div class="flex items-center gap-3">
			{#if streaming}
				<span class="text-[10px] font-mono text-yellow-400 uppercase animate-pulse">STREAMING...</span>
			{/if}
			<button
				onclick={() => showDocPicker = !showDocPicker}
				class="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 border-2 transition-colors {showDocPicker ? 'border-primary text-primary bg-primary/10' : 'border-border-subtle text-slate-400 hover:border-primary/50 hover:text-white'}"
				title="Tag documents for this chat"
			>
				<span class="material-symbols-outlined text-sm">attach_file</span>
				Docs
			</button>
		</div>
	</div>

	<!-- Document Picker Dropdown -->
	{#if showDocPicker}
		<div class="shrink-0 border-b-4 border-border-subtle bg-[#050505] px-6 py-4 max-h-48 overflow-y-auto">
			<p class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest mb-3">
				Tag documents to scope AI context:
			</p>
			{#if userDocuments.filter(d => d.status === 'ready').length === 0}
				<p class="text-xs font-mono text-slate-600">No ready documents. Upload some first.</p>
			{:else}
				<div class="flex flex-wrap gap-2">
					{#each userDocuments.filter(d => d.status === 'ready') as doc}
						<button
							onclick={() => toggleDoc(doc.id)}
							class="flex items-center gap-2 text-[10px] font-mono font-bold uppercase px-3 py-1.5 border-2 transition-all {isDocSelected(doc.id) ? 'border-primary text-primary bg-primary/10' : 'border-border-subtle text-slate-500 hover:border-slate-500'}"
						>
							<span class="material-symbols-outlined text-xs">
								{isDocSelected(doc.id) ? 'check_box' : 'check_box_outline_blank'}
							</span>
							{doc.title}
							<span class="text-slate-600">({doc.chunkCount})</span>
						</button>
					{/each}
				</div>
				{#if sessionDocIds.length === 0}
					<p class="text-[10px] font-mono text-slate-600 mt-2">No docs selected = search all documents.</p>
				{/if}
			{/if}
		</div>
	{/if}

	<!-- Messages -->
	<div bind:this={messagesContainer} class="flex-1 overflow-y-auto p-6 space-y-5">
		{#if activePath.length === 0 && !streaming}
			<div class="flex flex-col items-center justify-center h-full text-center space-y-4">
				<span class="material-symbols-outlined text-slate-700 text-6xl">smart_toy</span>
				<div>
					<p class="pixel-headline text-2xl text-slate-600">AWAITING_INPUT</p>
					<p class="text-xs font-mono text-slate-600 uppercase mt-2">Ask a question about your uploaded documents.</p>
				</div>
			</div>
		{/if}

		{#each activePath as message, i (message.id)}
			{@const siblingCount = getSiblingCount(message)}
			{@const siblingIdx = getSiblingIndex(message)}

			<div class="flex gap-3 {message.role === 'user' ? 'flex-row-reverse' : ''}">
				<!-- Avatar -->
				<div class="shrink-0 w-8 h-8 border-2 flex items-center justify-center mt-1 {message.role === 'user' ? 'bg-primary/20 border-primary' : 'bg-green-500/20 border-green-500/50'}">
					<span class="material-symbols-outlined text-sm {message.role === 'user' ? 'text-primary' : 'text-green-400'}">
						{message.role === 'user' ? 'person' : 'smart_toy'}
					</span>
				</div>

				<!-- Content -->
				<div class="max-w-[80%] min-w-0 space-y-1.5">
					<!-- Branch navigator -->
					{#if siblingCount > 1}
						<div class="flex items-center gap-1 {message.role === 'user' ? 'justify-end' : ''}">
							<button
								onclick={() => navigateBranch(message.parentId, -1)}
								disabled={siblingIdx === 0}
								class="text-slate-600 hover:text-white disabled:text-slate-800 disabled:cursor-not-allowed transition-colors"
							>
								<span class="material-symbols-outlined text-xs">chevron_left</span>
							</button>
							<span class="text-[10px] font-mono text-slate-500 font-bold">
								{siblingIdx + 1}/{siblingCount}
							</span>
							<button
								onclick={() => navigateBranch(message.parentId, 1)}
								disabled={siblingIdx === siblingCount - 1}
								class="text-slate-600 hover:text-white disabled:text-slate-800 disabled:cursor-not-allowed transition-colors"
							>
								<span class="material-symbols-outlined text-xs">chevron_right</span>
							</button>
						</div>
					{/if}

					<!-- Message bubble -->
					{#if editingId === message.id}
						<!-- Edit mode -->
						<div class="retro-panel p-4 border-primary">
							<textarea
								bind:value={editText}
								class="w-full bg-black border-2 border-border-subtle px-3 py-2 text-white font-mono text-sm focus:border-primary focus:outline-none resize-none"
								rows="3"
							></textarea>
							<div class="flex gap-2 mt-3">
								<button
									onclick={() => handleEdit(message)}
									disabled={!editText.trim() || streaming}
									class="bg-primary text-white font-bold px-4 py-1.5 text-[10px] uppercase tracking-widest hover:bg-indigo-500 disabled:opacity-50 transition-all"
								>
									Send
								</button>
								<button
									onclick={cancelEdit}
									class="border-2 border-border-subtle text-slate-400 font-bold px-4 py-1.5 text-[10px] uppercase tracking-widest hover:text-white transition-all"
								>
									Cancel
								</button>
							</div>
						</div>
					{:else}
						<div class="retro-panel p-4 {message.role === 'user' ? 'border-primary bg-primary/5' : 'bg-[#050505]'}">
							{#if message.role === 'assistant'}
								<MarkdownRenderer content={message.content} />
							{:else}
								<p class="text-sm font-mono text-white leading-relaxed whitespace-pre-wrap">{message.content}</p>
							{/if}
						</div>
					{/if}

					<!-- Actions bar -->
					<div class="flex items-center gap-2 {message.role === 'user' ? 'justify-end' : ''} flex-wrap">
						<span class="text-[10px] font-mono text-slate-700 uppercase">
							{message.role === 'user' ? 'USR' : 'AV_SYS'}
						</span>

						<!-- Copy -->
						<button onclick={() => copyMessage(message.content, message.id)} class="text-slate-700 hover:text-slate-400 transition-colors" title="Copy">
							<span class="material-symbols-outlined text-sm">{copiedId === message.id ? 'check' : 'content_copy'}</span>
						</button>

						{#if message.role === 'user' && !streaming}
							<!-- Edit user message -->
							<button onclick={() => startEdit(message)} class="text-slate-700 hover:text-primary transition-colors" title="Edit (creates new branch)">
								<span class="material-symbols-outlined text-sm">edit</span>
							</button>
						{/if}

						{#if message.role === 'assistant' && !streaming}
							<!-- Regenerate -->
							<button onclick={() => handleRegenerate(message)} class="text-slate-700 hover:text-primary transition-colors" title="Regenerate (creates new branch)">
								<span class="material-symbols-outlined text-sm">refresh</span>
							</button>
						{/if}
					</div>

					<!-- Citations (threshold-filtered) -->
					{#if message.role === 'assistant'}
						{@const sources = getSources(message)}
						{#if sources.length > 0}
							<div class="flex flex-wrap gap-2">
								{#each sources as source}
									<span
										class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400 font-mono cursor-help"
										title="{source.content ?? ''}\n\nSimilarity: {(source.similarity * 100).toFixed(0)}%"
									>
										REF: {source.documentTitle}[{source.chunkIndex}] ({(source.similarity * 100).toFixed(0)}%)
									</span>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		{/each}

		<!-- Streaming assistant message -->
		{#if streaming && streamingContent}
			<div class="flex gap-3">
				<div class="shrink-0 w-8 h-8 border-2 bg-green-500/20 border-green-500/50 flex items-center justify-center mt-1">
					<span class="material-symbols-outlined text-sm text-green-400">smart_toy</span>
				</div>
				<div class="max-w-[80%] min-w-0">
					<div class="retro-panel p-4 bg-[#050505]">
						<MarkdownRenderer content={streamingContent} />
						<span class="inline-block w-2 h-4 bg-primary animate-pulse mt-1"></span>
					</div>
				</div>
			</div>
		{/if}
	</div>

	<!-- Error -->
	{#if errorMsg}
		<div class="mx-6 mb-2 bg-red-500/10 border-2 border-red-500/30 p-3 text-red-400 text-xs font-mono uppercase">
			<span class="text-red-500 font-bold">ERR&gt;</span> {errorMsg}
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
					disabled={streaming}
				/>
			</div>
			<button
				onclick={handleSend}
				disabled={streaming || !inputText.trim()}
				class="bg-primary text-white font-bold px-6 border-b-4 border-r-4 border-indigo-900 active:translate-y-1 active:border-0 uppercase text-xs tracking-widest hover:bg-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0"
			>
				<span class="material-symbols-outlined text-lg">send</span>
			</button>
		</div>
	</div>
</div>
