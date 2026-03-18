<script lang="ts">
	import { Marked } from 'marked';
	import { codeToHtml } from 'shiki';

	let { content }: { content: string } = $props();
	let container: HTMLDivElement;
	let html = $state('');

	// Synchronous markdown parse (highlight happens post-render)
	const marked = new Marked({
		breaks: true,
		gfm: true
	});

	// Custom renderer for code blocks — wraps in a container with language label + copy button
	const renderer = {
		code({ text, lang }: { text: string; lang?: string }) {
			const langLabel = lang || 'text';
			const escaped = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
			return `<div class="code-block-wrapper" data-lang="${langLabel}" data-code="${encodeURIComponent(text)}">
				<div class="code-block-header">
					<span class="code-lang">${langLabel}</span>
					<button class="code-copy-btn" onclick="(() => { navigator.clipboard.writeText(decodeURIComponent(this.parentElement.parentElement.dataset.code)); this.textContent = 'Copied!'; setTimeout(() => this.textContent = 'Copy', 1500); })()">Copy</button>
				</div>
				<pre class="code-block"><code class="language-${langLabel}">${escaped}</code></pre>
			</div>`;
		},
		codespan({ text }: { text: string }) {
			return `<code class="inline-code">${text}</code>`;
		},
		table({ header, rows }: { header: string; rows: string }) {
			return `<div class="table-wrapper"><table>${header}${rows}</table></div>`;
		}
	};

	marked.use({ renderer });

	$effect(() => {
		html = marked.parse(content, { async: false }) as string;
	});

	// Post-render: apply shiki syntax highlighting to code blocks
	$effect(() => {
		if (!container || !html) return;
		const codeBlocks = container.querySelectorAll('.code-block code');
		codeBlocks.forEach(async (el) => {
			const lang = el.className.replace('language-', '') || 'text';
			const code = decodeURIComponent(el.closest('.code-block-wrapper')?.getAttribute('data-code') ?? '');
			if (!code) return;
			try {
				const highlighted = await codeToHtml(code, {
					lang: lang === 'text' ? 'plaintext' : lang,
					theme: 'github-dark-default'
				});
				const pre = el.closest('pre');
				if (pre) {
					const wrapper = document.createElement('div');
					wrapper.innerHTML = highlighted;
					const shikiPre = wrapper.querySelector('pre');
					if (shikiPre) {
						shikiPre.className = 'code-block ' + (shikiPre.className || '');
						pre.replaceWith(shikiPre);
					}
				}
			} catch {
				// fallback: keep the plain escaped code
			}
		});
	});
</script>

<div bind:this={container} class="md-rendered">
	{@html html}
</div>

<style>
	/* ── Base typography ────────────────────────────────────── */
	.md-rendered {
		font-family: 'Space Mono', monospace;
		font-size: 0.875rem;
		line-height: 1.75;
		color: #cbd5e1;
		word-break: break-word;
	}

	.md-rendered :global(p) {
		margin-bottom: 0.75rem;
	}
	.md-rendered :global(p:last-child) {
		margin-bottom: 0;
	}

	/* ── Bold / Italic / Emphasis ──────────────────────────── */
	.md-rendered :global(strong) {
		color: #fff;
		font-weight: 700;
	}
	.md-rendered :global(em) {
		color: #e2e8f0;
		font-style: italic;
	}

	/* ── Headings ──────────────────────────────────────────── */
	.md-rendered :global(h1),
	.md-rendered :global(h2),
	.md-rendered :global(h3),
	.md-rendered :global(h4) {
		color: #fff;
		font-weight: 700;
		margin-top: 1.25rem;
		margin-bottom: 0.5rem;
		line-height: 1.3;
	}
	.md-rendered :global(h1) { font-size: 1.25rem; }
	.md-rendered :global(h2) { font-size: 1.125rem; }
	.md-rendered :global(h3) { font-size: 1rem; }
	.md-rendered :global(h4) { font-size: 0.875rem; }
	.md-rendered :global(h1:first-child),
	.md-rendered :global(h2:first-child),
	.md-rendered :global(h3:first-child) {
		margin-top: 0;
	}

	/* ── Lists ─────────────────────────────────────────────── */
	.md-rendered :global(ul) {
		list-style: none;
		padding-left: 0;
		margin-bottom: 0.75rem;
	}
	.md-rendered :global(ul li) {
		position: relative;
		padding-left: 1.25rem;
		margin-bottom: 0.35rem;
	}
	.md-rendered :global(ul li::before) {
		content: '▸';
		position: absolute;
		left: 0;
		color: #6467f2;
		font-weight: bold;
	}
	.md-rendered :global(ol) {
		padding-left: 1.5rem;
		margin-bottom: 0.75rem;
		counter-reset: item;
		list-style: none;
	}
	.md-rendered :global(ol li) {
		counter-increment: item;
		position: relative;
		padding-left: 0.5rem;
		margin-bottom: 0.35rem;
	}
	.md-rendered :global(ol li::before) {
		content: counter(item) '.';
		position: absolute;
		left: -1.5rem;
		width: 1.5rem;
		text-align: right;
		color: #6467f2;
		font-weight: bold;
	}
	.md-rendered :global(li > ul),
	.md-rendered :global(li > ol) {
		margin-top: 0.25rem;
		margin-bottom: 0;
	}

	/* ── Inline code ───────────────────────────────────────── */
	.md-rendered :global(.inline-code) {
		background: rgba(100, 103, 242, 0.15);
		color: #a5b4fc;
		padding: 0.15rem 0.4rem;
		font-size: 0.8125rem;
		border: 1px solid rgba(100, 103, 242, 0.25);
		font-family: 'Space Mono', monospace;
	}

	/* ── Code blocks ───────────────────────────────────────── */
	.md-rendered :global(.code-block-wrapper) {
		margin: 0.75rem 0;
		border: 2px solid #262626;
		background: #050505;
		overflow: hidden;
	}
	.md-rendered :global(.code-block-header) {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 0.4rem 0.75rem;
		background: #1a1a1a;
		border-bottom: 2px solid #262626;
	}
	.md-rendered :global(.code-lang) {
		font-size: 0.625rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: #6467f2;
		font-family: 'Space Mono', monospace;
	}
	.md-rendered :global(.code-copy-btn) {
		font-size: 0.625rem;
		font-weight: 700;
		text-transform: uppercase;
		letter-spacing: 0.1em;
		color: #64748b;
		background: none;
		border: 1px solid #334155;
		padding: 0.2rem 0.5rem;
		cursor: pointer;
		font-family: 'Space Mono', monospace;
		transition: all 0.15s;
	}
	.md-rendered :global(.code-copy-btn:hover) {
		color: #fff;
		border-color: #6467f2;
	}
	.md-rendered :global(.code-block) {
		margin: 0;
		padding: 1rem;
		overflow-x: auto;
		font-size: 0.8125rem;
		line-height: 1.6;
		background: #050505 !important;
	}
	.md-rendered :global(.code-block code) {
		font-family: 'Space Mono', monospace;
		font-size: 0.8125rem;
	}
	/* Shiki overrides */
	.md-rendered :global(.shiki) {
		background: #050505 !important;
	}

	/* ── Blockquotes ───────────────────────────────────────── */
	.md-rendered :global(blockquote) {
		border-left: 3px solid #6467f2;
		padding: 0.5rem 0 0.5rem 1rem;
		margin: 0.75rem 0;
		color: #94a3b8;
		background: rgba(100, 103, 242, 0.05);
	}
	.md-rendered :global(blockquote p) {
		margin-bottom: 0;
	}

	/* ── Horizontal rule ───────────────────────────────────── */
	.md-rendered :global(hr) {
		border: none;
		border-top: 2px solid #262626;
		margin: 1rem 0;
	}

	/* ── Links ─────────────────────────────────────────────── */
	.md-rendered :global(a) {
		color: #6467f2;
		text-decoration: none;
	}
	.md-rendered :global(a:hover) {
		text-decoration: underline;
	}

	/* ── Tables ─────────────────────────────────────────────── */
	.md-rendered :global(.table-wrapper) {
		overflow-x: auto;
		margin: 0.75rem 0;
		border: 2px solid #262626;
	}
	.md-rendered :global(table) {
		width: 100%;
		border-collapse: collapse;
		font-size: 0.8125rem;
	}
	.md-rendered :global(th) {
		background: #1a1a1a;
		color: #fff;
		font-weight: 700;
		text-align: left;
		padding: 0.5rem 0.75rem;
		border-bottom: 2px solid #262626;
		font-size: 0.75rem;
		text-transform: uppercase;
		letter-spacing: 0.05em;
	}
	.md-rendered :global(td) {
		padding: 0.5rem 0.75rem;
		border-bottom: 1px solid #1a1a1a;
		color: #cbd5e1;
	}
	.md-rendered :global(tr:hover td) {
		background: rgba(100, 103, 242, 0.05);
	}
</style>
