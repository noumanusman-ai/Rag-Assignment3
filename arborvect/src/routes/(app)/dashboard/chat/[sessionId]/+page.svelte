<script lang="ts">
	import { page } from '$app/state';
	import MarkdownRenderer from '$lib/components/chat/MarkdownRenderer.svelte';
	import { onMount, tick } from 'svelte';

	const sessionId = page.params.sessionId!;

	// ── State ───────────────────────────────────────────────────
	let messagesContainer: HTMLDivElement;
	let inputEl: HTMLInputElement;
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
	let userDocuments = $state<any[]>([]);
	let shareId = $state<string | null>(null);
	let isShared = $state(false);
	let sharingLoading = $state(false);
	let shareCopied = $state(false);

	// ── @mention autocomplete ──────────────────────────────────
	let showMentionMenu = $state(false);
	let mentionQuery = $state('');
	let mentionIdx = $state(0);
	let mentionStartPos = $state(0);

	const readyDocs = $derived(userDocuments.filter((d) => d.status === 'ready'));
	const filteredMentionDocs = $derived(
		readyDocs.filter((d) =>
			!sessionDocIds.includes(d.id) &&
			d.title.toLowerCase().includes(mentionQuery.toLowerCase())
		)
	);

	// ── Tree navigation ────────────────────────────────────────
	// branchSelections maps parentId (or '__root' for null) → selected child index
	let branchSelections = $state<Record<string, number>>({});

	// Normalize parentId: null, undefined, '' all become null
	function normParent(parentId: any): string | null {
		return parentId || null;
	}
	function branchKey(parentId: any): string {
		return normParent(parentId) ?? '__root';
	}

	// Build a map of parentId → sorted children
	function buildChildrenMap(messages: any[]): Map<string | null, any[]> {
		const map = new Map<string | null, any[]>();
		for (const m of messages) {
			const key = normParent(m.parentId);
			if (!map.has(key)) map.set(key, []);
			map.get(key)!.push(m);
		}
		for (const children of map.values()) {
			children.sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
		}
		return map;
	}

	// Compute the active path through the tree following branch selections
	const activePath = $derived.by(() => {
		if (allMessages.length === 0) return [];
		const childrenOf = buildChildrenMap(allMessages);
		const path: any[] = [];
		let currentParent: string | null = null;

		while (true) {
			const children = childrenOf.get(currentParent);
			if (!children || children.length === 0) break;
			const key = branchKey(currentParent);
			const selectedIdx = branchSelections[key];
			// Default to last child (newest) if no selection
			const idx = selectedIdx !== undefined
				? Math.min(selectedIdx, children.length - 1)
				: children.length - 1;
			const chosen = children[idx];
			path.push(chosen);
			currentParent = chosen.id;
		}
		return path;
	});

	function getSiblings(parentId: any): any[] {
		const key = normParent(parentId);
		return allMessages
			.filter((m) => normParent(m.parentId) === key)
			.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
	}

	function getSiblingIndex(message: any): number {
		return getSiblings(message.parentId).findIndex((s) => s.id === message.id);
	}

	function getSiblingCount(message: any): number {
		return getSiblings(message.parentId).length;
	}

	function navigateBranch(parentId: any, direction: number) {
		const key = branchKey(parentId);
		const siblings = getSiblings(parentId);
		if (siblings.length <= 1) return;
		const current = branchSelections[key] ?? siblings.length - 1;
		const next = Math.max(0, Math.min(siblings.length - 1, current + direction));
		branchSelections = { ...branchSelections, [key]: next };
	}

	// Last message in active path — next message will be a child of this
	const lastActiveMessage = $derived(activePath.length > 0 ? activePath[activePath.length - 1] : null);

	// ── Data loading ───────────────────────────────────────────
	async function loadMessages() {
		try {
			const res = await fetch(`/api/chat/sessions/${sessionId}/messages`);
			if (!res.ok) throw new Error(`Failed to load messages (${res.status})`);
			allMessages = await res.json();
		} catch (err) {
			errorMsg = (err as Error).message;
		}
	}
	async function loadSession() {
		try {
			const res = await fetch(`/api/chat/sessions/${sessionId}`);
			if (!res.ok) throw new Error(`Session not found (${res.status})`);
			const data = await res.json();
			sessionTitle = data.title;
			shareId = data.shareId ?? null;
			isShared = data.isShared ?? false;
			try { sessionDocIds = JSON.parse(data.documentIds); } catch { sessionDocIds = []; }
		} catch (err) {
			errorMsg = (err as Error).message;
		}
	}

	async function toggleShare() {
		sharingLoading = true;
		try {
			if (isShared) {
				const res = await fetch(`/api/chat/sessions/${sessionId}/share`, { method: 'DELETE' });
				if (!res.ok) throw new Error('Failed to disable sharing');
				isShared = false;
				shareId = null;
			} else {
				const res = await fetch(`/api/chat/sessions/${sessionId}/share`, { method: 'POST' });
				if (!res.ok) throw new Error('Failed to enable sharing');
				const data = await res.json();
				shareId = data.shareId;
				isShared = true;
			}
		} catch (err) {
			errorMsg = (err as Error).message;
		}
		sharingLoading = false;
	}

	async function copyShareLink() {
		if (!shareId) return;
		await navigator.clipboard.writeText(`${window.location.origin}/share/${shareId}`);
		shareCopied = true;
		setTimeout(() => shareCopied = false, 2000);
	}
	async function loadDocuments() {
		try {
			const res = await fetch('/api/documents');
			if (!res.ok) throw new Error(`Failed to load documents (${res.status})`);
			userDocuments = await res.json();
		} catch (err) {
			console.warn('Could not load documents for @mention:', (err as Error).message);
		}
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

	// ── @mention logic ─────────────────────────────────────────
	function handleInput(e: Event) {
		const el = e.target as HTMLInputElement;
		const val = el.value;
		const cursorPos = el.selectionStart ?? val.length;
		const beforeCursor = val.slice(0, cursorPos);
		const atIdx = beforeCursor.lastIndexOf('@');

		if (atIdx !== -1 && (atIdx === 0 || beforeCursor[atIdx - 1] === ' ')) {
			const query = beforeCursor.slice(atIdx + 1);
			if (!query.includes(' ') || query.length === 0) {
				mentionQuery = query;
				mentionStartPos = atIdx;
				mentionIdx = 0;
				showMentionMenu = true;
				return;
			}
		}
		showMentionMenu = false;
	}

	function selectMention(doc: any) {
		const before = inputText.slice(0, mentionStartPos);
		const afterCursor = inputText.slice(mentionStartPos + 1 + mentionQuery.length);
		inputText = before + afterCursor;
		showMentionMenu = false;

		if (!sessionDocIds.includes(doc.id)) {
			const newIds = [...sessionDocIds, doc.id];
			sessionDocIds = newIds;
			persistDocIds(newIds);
		}
		tick().then(() => inputEl?.focus());
	}

	function removeTaggedDoc(docId: string) {
		const newIds = sessionDocIds.filter((id) => id !== docId);
		sessionDocIds = newIds;
		persistDocIds(newIds);
	}

	async function persistDocIds(ids: string[]) {
		try {
			const res = await fetch(`/api/chat/sessions/${sessionId}`, {
				method: 'PATCH',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ documentIds: ids })
			});
			if (!res.ok) errorMsg = 'Failed to save document tags';
		} catch {
			errorMsg = 'Failed to save document tags — network error';
		}
	}

	function getDocTitle(docId: string): string {
		return userDocuments.find((d) => d.id === docId)?.title ?? docId.slice(0, 8);
	}

	// ── Core stream helper ─────────────────────────────────────
	async function streamChat(apiBody: Record<string, any>) {
		errorMsg = '';
		streaming = true;
		streamingContent = '';

		try {
			const res = await fetch('/api/chat', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(apiBody)
			});
			if (!res.ok) {
				let msg = `Request failed (${res.status})`;
				try {
					const data = await res.json();
					msg = data.error ?? data.message ?? msg;
				} catch {}
				errorMsg = msg;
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
			errorMsg = err.message === 'Failed to fetch'
				? 'Network error — check your connection and try again'
				: (err.message ?? 'An unexpected error occurred');
		}

		streaming = false;
		streamingContent = '';
		await loadMessages();
		scrollToBottom();
	}

	// ── Send new message ───────────────────────────────────────
	async function handleSend() {
		if (!inputText.trim() || streaming) return;
		const msg = inputText;
		inputText = '';
		showMentionMenu = false;

		const parentId = lastActiveMessage?.id ?? null;

		// Optimistic user message
		const tempId = 'temp-' + Date.now();
		allMessages = [...allMessages, {
			id: tempId, parentId, role: 'user', content: msg,
			sources: null, createdAt: new Date().toISOString()
		}];
		// Select this new branch
		branchSelections = { ...branchSelections, [branchKey(parentId)]: getSiblings(parentId).length - 1 };
		scrollToBottom();

		await streamChat({ sessionId, message: msg, parentMessageId: parentId });
	}

	// ── Edit user message → new branch from same parent ────────
	async function handleEdit(message: any) {
		if (!editText.trim() || streaming) return;
		const msg = editText;
		editingId = null;
		editText = '';

		const parentId = normParent(message.parentId);

		// Optimistic
		allMessages = [...allMessages, {
			id: 'temp-' + Date.now(), parentId, role: 'user', content: msg,
			sources: null, createdAt: new Date().toISOString()
		}];
		branchSelections = { ...branchSelections, [branchKey(parentId)]: getSiblings(parentId).length - 1 };
		scrollToBottom();

		await streamChat({ sessionId, message: msg, parentMessageId: parentId });
	}

	// ── Regenerate assistant → new AI response under same user msg ──
	async function handleRegenerate(assistantMessage: any) {
		if (streaming) return;
		// The assistant's parent is the user message
		const userMsgId = normParent(assistantMessage.parentId);
		if (!userMsgId) return;

		const userMsg = allMessages.find((m) => m.id === userMsgId);
		if (!userMsg) return;

		scrollToBottom();

		// Send with regenerate flag — server won't create new user msg
		await streamChat({
			sessionId,
			message: userMsg.content,
			parentMessageId: userMsgId,
			regenerate: true
		});

		// After reload, select the newest assistant branch under this user msg
		const newSiblings = getSiblings(userMsgId);
		branchSelections = { ...branchSelections, [branchKey(userMsgId)]: newSiblings.length - 1 };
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
		if (showMentionMenu && filteredMentionDocs.length > 0) {
			if (e.key === 'ArrowDown') { e.preventDefault(); mentionIdx = Math.min(mentionIdx + 1, filteredMentionDocs.length - 1); return; }
			if (e.key === 'ArrowUp') { e.preventDefault(); mentionIdx = Math.max(mentionIdx - 1, 0); return; }
			if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); selectMention(filteredMentionDocs[mentionIdx]); return; }
			if (e.key === 'Escape') { e.preventDefault(); showMentionMenu = false; return; }
		}
		if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
	}

	async function copyMessage(content: string, id: string) {
		await navigator.clipboard.writeText(content);
		copiedId = id;
		setTimeout(() => copiedId = '', 2000);
	}

	function getSources(msg: any) {
		if (!msg?.sources) return [];
		try {
			return JSON.parse(msg.sources).filter((s: any) => s.similarity >= 0.3);
		} catch { return []; }
	}
</script>

<svelte:head>
	<title>{sessionTitle} | Chat | ArborVect</title>
</svelte:head>

<div class="flex flex-col h-full">
	<!-- Header -->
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
						<span class="text-primary">// {sessionDocIds.length} doc{sessionDocIds.length > 1 ? 's' : ''} scoped</span>
					{/if}
				</p>
			</div>
		</div>
		<div class="flex items-center gap-2">
			{#if streaming}
				<span class="text-[10px] font-mono text-yellow-400 uppercase animate-pulse">STREAMING...</span>
			{/if}

			<!-- Share button -->
			{#if isShared && shareId}
				<button
					onclick={copyShareLink}
					class="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 border-2 transition-colors {shareCopied ? 'border-green-500 text-green-400 bg-green-500/10' : 'border-primary/50 text-primary bg-primary/10 hover:bg-primary/20'}"
					title="Copy share link"
				>
					<span class="material-symbols-outlined text-sm">{shareCopied ? 'check' : 'link'}</span>
					{shareCopied ? 'Copied!' : 'Shared'}
				</button>
			{/if}

			<button
				onclick={toggleShare}
				disabled={sharingLoading}
				class="flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1 border-2 transition-colors {isShared ? 'border-green-500/30 text-green-400 hover:border-red-500/30 hover:text-red-400' : 'border-border-subtle text-slate-400 hover:border-primary/50 hover:text-white'} disabled:opacity-50"
				title={isShared ? 'Disable sharing' : 'Share this chat'}
			>
				<span class="material-symbols-outlined text-sm">{isShared ? 'link_off' : 'share'}</span>
				{sharingLoading ? '...' : isShared ? 'Unshare' : 'Share'}
			</button>
		</div>
	</div>

	<!-- Messages -->
	<div bind:this={messagesContainer} class="flex-1 overflow-y-auto p-6 space-y-5">
		{#if activePath.length === 0 && !streaming}
			<div class="flex flex-col items-center justify-center h-full text-center space-y-4">
				<span class="material-symbols-outlined text-slate-700 text-6xl">smart_toy</span>
				<div>
					<p class="pixel-headline text-2xl text-slate-600">AWAITING_INPUT</p>
					<p class="text-xs font-mono text-slate-600 uppercase mt-2">Type a message. Use <span class="text-primary">@</span> to tag documents.</p>
				</div>
			</div>
		{/if}

		{#each activePath as message (message.id)}
			{@const sibCount = getSiblingCount(message)}
			{@const sibIdx = getSiblingIndex(message)}

			<div class="flex gap-3 {message.role === 'user' ? 'flex-row-reverse' : ''}">
				<!-- Avatar -->
				<div class="shrink-0 w-8 h-8 border-2 flex items-center justify-center mt-1 {message.role === 'user' ? 'bg-primary/20 border-primary' : 'bg-green-500/20 border-green-500/50'}">
					<span class="material-symbols-outlined text-sm {message.role === 'user' ? 'text-primary' : 'text-green-400'}">
						{message.role === 'user' ? 'person' : 'smart_toy'}
					</span>
				</div>

				<div class="max-w-[80%] min-w-0 space-y-1.5">
					<!-- Branch navigator (ChatGPT style: < 1/3 >) -->
					{#if sibCount > 1}
						<div class="flex items-center gap-1 {message.role === 'user' ? 'justify-end' : ''}">
							<button onclick={() => navigateBranch(message.parentId, -1)} disabled={sibIdx === 0}
								class="text-slate-600 hover:text-white disabled:text-slate-800 disabled:cursor-not-allowed transition-colors">
								<span class="material-symbols-outlined text-xs">chevron_left</span>
							</button>
							<span class="text-[10px] font-mono text-slate-500 font-bold">{sibIdx + 1}/{sibCount}</span>
							<button onclick={() => navigateBranch(message.parentId, 1)} disabled={sibIdx === sibCount - 1}
								class="text-slate-600 hover:text-white disabled:text-slate-800 disabled:cursor-not-allowed transition-colors">
								<span class="material-symbols-outlined text-xs">chevron_right</span>
							</button>
						</div>
					{/if}

					<!-- Message bubble (or edit mode) -->
					{#if editingId === message.id}
						<div class="retro-panel p-4 border-primary">
							<textarea bind:value={editText}
								class="w-full bg-black border-2 border-border-subtle px-3 py-2 text-white font-mono text-sm focus:border-primary focus:outline-none resize-none" rows="3"></textarea>
							<div class="flex gap-2 mt-3">
								<button onclick={() => handleEdit(message)} disabled={!editText.trim() || streaming}
									class="bg-primary text-white font-bold px-4 py-1.5 text-[10px] uppercase tracking-widest hover:bg-indigo-500 disabled:opacity-50 transition-all">Send &amp; Branch</button>
								<button onclick={cancelEdit}
									class="border-2 border-border-subtle text-slate-400 font-bold px-4 py-1.5 text-[10px] uppercase tracking-widest hover:text-white transition-all">Cancel</button>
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

					<!-- Actions -->
					<div class="flex items-center gap-2 {message.role === 'user' ? 'justify-end' : ''} flex-wrap">
						<span class="text-[10px] font-mono text-slate-700 uppercase">{message.role === 'user' ? 'USR' : 'AV_SYS'}</span>
						<button onclick={() => copyMessage(message.content, message.id)} class="text-slate-700 hover:text-slate-400 transition-colors" title="Copy">
							<span class="material-symbols-outlined text-sm">{copiedId === message.id ? 'check' : 'content_copy'}</span>
						</button>
						{#if message.role === 'user' && !streaming}
							<button onclick={() => startEdit(message)} class="text-slate-700 hover:text-primary transition-colors" title="Edit (new branch)">
								<span class="material-symbols-outlined text-sm">edit</span>
							</button>
						{/if}
						{#if message.role === 'assistant' && !streaming}
							<button onclick={() => handleRegenerate(message)} class="text-slate-700 hover:text-primary transition-colors" title="Regenerate (new branch)">
								<span class="material-symbols-outlined text-sm">refresh</span>
							</button>
						{/if}
					</div>

					<!-- Citations -->
					{#if message.role === 'assistant'}
						{@const sources = getSources(message)}
						{#if sources.length > 0}
							<div class="flex flex-wrap gap-2">
								{#each sources as source}
									<span class="text-[10px] bg-slate-800 px-2 py-1 border border-slate-700 text-slate-400 font-mono cursor-help"
										title="{source.content ?? ''}\n\nSimilarity: {(source.similarity * 100).toFixed(0)}%">
										REF: {source.documentTitle}[{source.chunkIndex}] ({(source.similarity * 100).toFixed(0)}%)
									</span>
								{/each}
							</div>
						{/if}
					{/if}
				</div>
			</div>
		{/each}

		<!-- Streaming -->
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

	<!-- Input area -->
	<div class="shrink-0 border-t-4 border-border-subtle bg-background-dark">
		<!-- Tagged doc chips -->
		{#if sessionDocIds.length > 0}
			<div class="px-4 pt-3 flex flex-wrap gap-1.5">
				{#each sessionDocIds as docId}
					<span class="inline-flex items-center gap-1.5 bg-primary/10 border border-primary/30 text-primary text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-1">
						<span class="material-symbols-outlined text-xs">description</span>
						{getDocTitle(docId)}
						<button onclick={() => removeTaggedDoc(docId)} class="hover:text-white transition-colors" title="Remove">
							<span class="material-symbols-outlined text-xs">close</span>
						</button>
					</span>
				{/each}
			</div>
		{/if}

		<!-- Input with @mention -->
		<div class="p-4 pt-2 relative">
			{#if showMentionMenu && filteredMentionDocs.length > 0}
				<div class="absolute bottom-full left-4 right-4 mb-1 bg-[#0d0d0d] border-2 border-border-subtle max-h-48 overflow-y-auto z-50">
					<div class="px-3 py-2 border-b border-border-subtle">
						<span class="text-[10px] font-mono font-bold text-slate-500 uppercase tracking-widest">Tag a document</span>
					</div>
					{#each filteredMentionDocs as doc, i}
						<button
							onmousedown={(e) => { e.preventDefault(); selectMention(doc); }}
							class="w-full text-left px-3 py-2 flex items-center gap-3 transition-colors {i === mentionIdx ? 'bg-primary/15 text-white' : 'text-slate-400 hover:bg-border-subtle hover:text-white'}"
						>
							<span class="material-symbols-outlined text-primary text-sm">description</span>
							<div class="min-w-0">
								<span class="text-xs font-mono font-bold block truncate">{doc.title}</span>
								<span class="text-[10px] font-mono text-slate-600">{doc.chunkCount} chunks // {doc.filename}</span>
							</div>
						</button>
					{/each}
				</div>
			{/if}

			<div class="flex gap-3">
				<div class="flex-1 flex items-center gap-3 bg-black border-2 border-border-subtle focus-within:border-primary px-4 transition-colors">
					<span class="text-primary font-mono font-bold text-sm">&gt;</span>
					<input
						bind:this={inputEl}
						bind:value={inputText}
						oninput={handleInput}
						onkeydown={handleKeydown}
						class="flex-1 bg-transparent border-none py-3 text-white placeholder:text-slate-700 font-mono text-sm focus:outline-none"
						placeholder="Message... (type @ to tag docs)"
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
</div>
