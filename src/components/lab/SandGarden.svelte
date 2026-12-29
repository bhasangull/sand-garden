<script lang="ts">
	import { onMount } from 'svelte';
	import { prefersReducedMotion } from 'svelte/motion';
	import { type Lang, useTranslations } from '../../i18n';
	import { type Brush, garden, height, swatch, width } from './sand-garden';
	let { locale, autoplay = false }: { locale: Lang; autoplay?: boolean } = $props();
	const t = $derived(useTranslations(locale));
	const groups = {
		nature: ['sand', 'water', 'rock', 'plant', 'wood', 'snow', 'ice', 'cloud', 'steam', 'erase'],
		workshop: ['fire', 'lava', 'oil', 'glass', 'metal', 'spark', 'powder', 'acid', 'salt', 'erase'],
	} as const satisfies Record<string, readonly Brush[]>;
	let group = $state<keyof typeof groups>('nature');
	const selected = { nature: 'sand', workshop: 'fire' } as Record<keyof typeof groups, Brush>;
	function choose(next: keyof typeof groups) {
		selected[group] = tool;
		group = next;
		tool = selected[next];
	}
	const icons = {
		sand: 'M2 18h20l-4-5h-3l-3-4-4 5H6zM8 7h2V5H8zm7 2h2V7h-2z',
		water: 'M12 2C10 6 5 11 5 15a7 7 0 0 0 14 0c0-4-5-9-7-13',
		rock: 'M2 16l4-9 8-4 7 6 1 8-5 3H6z',
		plant: 'M11 21v-8C4 13 3 8 3 5q9 0 10 7Q14 4 22 3q0 10-9 11v7z',
		wood: 'M3 14L15 3q6 0 6 7L9 21q-6 0-6-7',
		fire: 'M11 2q6 4 4 10l4-4q6 13-7 14Q1 21 5 10l3 3q5-5 3-11',
		lava: 'M1 20l6-12h10l6 12h-6l-3-8-2 5-2-4-3 7zM9 6L6 2h4l1 4zm4 0 2-4h4l-4 4z',
		ice: 'M12 1l10 6v10l-10 6-10-6V7zm0 3L5 8l7 4 7-4zm-1 10-7-4v6l7 4z',
		oil: 'M5 7h13l3 4v10H3V10zM6 3h6v3H6zm7 8-3 5a3 3 0 0 0 6 0z',
		snow: 'M11 1h2v5l3-3 1 2-4 4v2h2l4-4 2 1-3 3h5v2h-5l3 3-2 1-4-4h-2v2l4 4-1 2-3-3v5h-2v-5l-3 3-1-2 4-4v-2H9l-4 4-2-1 3-3H1v-2h5L3 8l2-1 4 4h2V9L7 5l1-2 3 3z',
		salt: 'M2 17l6-7 6 7-6 5zm10-8 5-7 5 7-5 6zm3 10 3-3 3 3-3 3z',
		acid: 'M8 2h8v2h-1v5l7 11-1 2H3l-1-2L9 9V4H8zm3 2v6l-2 4h6l-2-4V4zm-3 12v2h2v-2zm5 2v2h2v-2z',
		glass: 'M3 2h18v20H3zm2 2v16h14V4zm2 6 5-5 1 1-5 5zm0 6 10-10 1 1L8 17z',
		powder:
			'M3 14a8 8 0 1 0 16 0 8 8 0 1 0-16 0M11 7V4h5l2-3 2 1-3 4h-3v2zM6 14h2q0-3 3-3V9q-5 0-5 5',
		spark: 'M13 1 4 14h7l-1 9 10-14h-7l2-8z',
		metal: 'M2 8l6-5h14v13l-6 5H2zm2 3v8h10v-8zm12 0v7l4-3V8zM5 8h9l4-3H9z',
		cloud:
			'M6 16a5 5 0 1 1 1-10 6 6 0 0 1 11 2 4 4 0 0 1 0 8zM6 18h2l-2 4H4zm6 0h2l-2 4h-2zm6 0h2l-2 4h-2z',
		steam:
			'M6 22C-3 14 13 11 5 3c13 8-3 12 1 19zm6 0C3 14 19 10 11 1c13 9-3 13 1 21zm6 0c-9-8 7-11-1-19 13 8-3 12 1 19z',
		erase: 'M2 14 14 2l8 8-11 11H9zm4-1 5 5 4-4-5-5z',
	};
	const actions = {
		pause: 'M8 5v14M16 5v14',
		play: 'M6 4l13 8-13 8z',
		undo: 'M9 4l-6 6 6 6M3 10h12a6 6 0 0 1 0 12',
		reset: 'M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6',
		clear: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
		rain: 'M6 14a4 4 0 1 1 1-8 6 6 0 0 1 11 2 3 3 0 1 1 0 6M9 12l-2 5m7-5-3 8m7-4-2 5',
		download: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
	};
	let canvas: HTMLCanvasElement;
	let columns = $state(width),
		isCollapsed = $state(false);
	let ring = $state<HTMLSpanElement>();
	let world: ReturnType<typeof garden>;
	const history: { scene: ReturnType<typeof world.save>; isRaining: boolean }[] = [];
	let count = $state(0),
		tool = $state<Brush>('sand'),
		radius = $state(4),
		paused = $state(false),
		isRaining = $state(false);
	let pointer: number | undefined, point: { x: number; y: number } | undefined;
	let draw = () => {};
	function checkpoint() {
		if (history.length >= 24) history.shift();
		history.push({ scene: world.save(), isRaining });
		count = history.length;
	}
	function action(name: keyof typeof actions) {
		if (name === 'pause' || name === 'play') {
			paused = !paused;
			return;
		}
		if (name === 'download') {
			const copy = document.createElement('canvas');
			copy.width = canvas.width * 5;
			copy.height = canvas.height * 5;
			const ctx = copy.getContext('2d')!;
			ctx.imageSmoothingEnabled = false;
			ctx.drawImage(canvas, 0, 0, copy.width, copy.height);
			const a = document.createElement('a');
			a.href = copy.toDataURL();
			a.download = locale === 'tr' ? 'elementler.png' : 'elements.png';
			a.click();
			return;
		}
		if (name === 'undo') {
			const last = history.pop();
			if (last) {
				world.restore(last.scene);
				isRaining = last.isRaining;
			}
			count = history.length;
		} else {
			checkpoint();
			if (name === 'rain') isRaining = !isRaining;
			else {
				isRaining = false;
				world.reset(name === 'clear');
			}
		}
		draw();
	}
	function move(e: PointerEvent) {
		if (autoplay) return;
		const box = canvas.getBoundingClientRect();
		const x = Math.floor(((e.clientX - box.left) * canvas.width) / box.width),
			y = Math.floor(((e.clientY - box.top) * canvas.height) / box.height);
		if (ring && e.pointerType === 'mouse') {
			ring.style.transform =
				'translate(' +
				(e.clientX - box.left) +
				'px,' +
				(e.clientY - box.top) +
				'px) translate(-50%,-50%)';
		}
		if (pointer !== e.pointerId) return;
		const from = point ?? { x, y };
		const steps = Math.max(1, Math.ceil(Math.hypot(x - from.x, y - from.y) / radius));
		for (let i = 1; i <= steps; i++)
			world.paint(
				Math.round(from.x + ((x - from.x) * i) / steps),
				Math.round(from.y + ((y - from.y) * i) / steps),
				radius,
				tool,
			);
		point = { x, y };
		if (paused) draw();
	}
	function start(e: PointerEvent) {
		if (autoplay || pointer !== undefined || e.button !== 0) return;
		checkpoint();
		canvas.setPointerCapture(e.pointerId);
		pointer = e.pointerId;
		move(e);
	}
	function end(e: PointerEvent) {
		if (pointer === e.pointerId) {
			pointer = undefined;
			point = undefined;
		}
	}
	onMount(() => {
		paused = prefersReducedMotion.current;
		const ctx = canvas.getContext('2d')!;
		function resize() {
			const w = canvas.clientWidth,
				h = canvas.clientHeight;
			if (!w || !h) return;
			const scale = Math.max(w / 480, h / 360, Math.min(4, w / 150, h / 180));
			const nextWidth = autoplay ? width : Math.round(w / scale);
			const rows = autoplay ? height : Math.round(h / scale);
			if (world && columns === nextWidth && canvas.height === rows) return;
			const saved = count ? world.save() : undefined;
			columns = nextWidth;
			canvas.width = columns;
			canvas.height = rows;
			world = garden(undefined, rows, columns);
			if (saved) world.restore(saved);
			point = undefined;
			const image = ctx.createImageData(columns, rows);
			draw = () => {
				world.render(image.data);
				ctx.putImageData(image, 0, 0);
			};
			draw();
		}
		resize();
		const sizing = new ResizeObserver(resize);
		if (!autoplay) sizing.observe(canvas);
		let frame = 0,
			last = 0,
			clock = 0;
		function animate(now: number) {
			frame = requestAnimationFrame(animate);
			if (paused || now - last < (autoplay ? 48 : 30)) return;
			last = now;
			if (point) world.paint(point.x, point.y, radius, tool);
			if (autoplay) {
				clock = (clock + 1) % 190;
				if (!clock) world.reset();
				if (clock < 100) world.paint(113 + Math.round(Math.sin(clock * 0.09) * 12), 12, 2, 'sand');
			}
			world.step(isRaining);
			world.step(isRaining);
			draw();
		}
		const observer = new IntersectionObserver(([entry]) => {
			cancelAnimationFrame(frame);
			if (entry.isIntersecting) frame = requestAnimationFrame(animate);
		});
		observer.observe(canvas);
		return () => {
			observer.disconnect();
			sizing.disconnect();
			cancelAnimationFrame(frame);
		};
	});
</script>

<div class="garden" class:preview={autoplay}>
	<div class="scene">
		<canvas
			class="cursor-crosshair"
			bind:this={canvas}
			{width}
			{height}
			aria-label={t('lab.garden.canvas')}
			onpointerdown={start}
			onpointermove={move}
			onlostpointercapture={end}
			onpointerup={end}
			onpointercancel={end}
		></canvas>{#if !autoplay}<span
				class="ring"
				aria-hidden="true"
				bind:this={ring}
				style:width={((2 * radius + 1) / columns) * 100 + '%'}
			></span>{/if}
	</div>
	{#if !autoplay}
		<div class="dock" class:collapsed={isCollapsed}>
			<button
				class="toggle"
				type="button"
				aria-label={t('lab.garden.tools')}
				aria-expanded={!isCollapsed}
				onclick={() => (isCollapsed = !isCollapsed)}
			>
				<svg
					width="18"
					height="18"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					aria-hidden="true"
					><path d={isCollapsed ? 'M4 6h16M4 12h16M4 18h16' : 'M5 15l7-7 7 7'} /></svg
				>
			</button>
			{#if !isCollapsed}
				<div class="groups">
					{#each ['nature', 'workshop'] as key (key)}
						{@const id = key as keyof typeof groups}
						<button type="button" aria-pressed={group === id} onclick={() => choose(id)}
							>{t(`lab.garden.${id}`)}</button
						>
					{/each}
				</div>
				<div class="palette" role="group" aria-label={t('lab.garden.tools')}>
					{#each groups[group] as name (name)}
						<button type="button" aria-pressed={tool === name} onclick={() => (tool = name)}>
							<svg
								aria-hidden="true"
								width="22"
								height="22"
								viewBox="0 0 24 24"
								style:color={name === 'erase' ? 'var(--muted)' : swatch(name)}
								fill="currentColor"
								fill-rule="evenodd"><path d={icons[name]} /></svg
							>
							{t(`lab.garden.${name}`)}
						</button>
					{/each}
				</div>
				<div class="tip" aria-live="polite">{t(`lab.garden.tip.${tool}`)}</div>
				<div class="bar">
					<div class="sizes" role="group" aria-label={t('lab.garden.size')}>
						{#each [1, 2, 4, 7] as r (r)}
							<button
								type="button"
								aria-label={t('lab.garden.size') + ' ' + r}
								aria-pressed={radius === r}
								onclick={() => (radius = r)}><span style:width={r * 2 + 3 + 'px'}></span></button
							>
						{/each}
					</div>
					<div class="actions">
						{#each [paused ? 'play' : 'pause', 'rain', 'undo', 'reset', 'clear', 'download'] as name (name)}
							{@const id = name as keyof typeof actions}
							<button
								type="button"
								aria-label={t(`lab.garden.${id}`)}
								title={t(`lab.garden.${id}`)}
								aria-pressed={id === 'rain' ? isRaining : undefined}
								disabled={id === 'undo' && !count}
								onclick={() => action(id)}
							>
								<svg
									aria-hidden="true"
									width="19"
									height="19"
									viewBox="0 0 24 24"
									fill="none"
									stroke="currentColor"
									stroke-width="1.8"
									stroke-linecap="round"
									stroke-linejoin="round"><path d={actions[id]} /></svg
								>
							</button>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	{/if}
</div>

<style>
	.scene {
		position: relative;
		overflow: hidden;
		border-radius: 20px;
	}
	.ring {
		display: none;
		position: absolute;
		top: 0;
		left: 0;
		aspect-ratio: 1;
		border-radius: 50%;
		border: 1px solid #fffd;
		box-shadow: 0 0 0 1px #0005;
		pointer-events: none;
	}
	@media (hover: hover) {
		canvas:hover + .ring {
			display: block;
		}
	}

	.garden:not(.preview) .scene {
		position: fixed;
		inset: 0;
		z-index: 1;
		border-radius: 0;
	}
	.garden:not(.preview) canvas {
		height: 100%;
		border-radius: 0;
	}
	.dock {
		position: fixed;
		top: var(--garden-top, max(14px, env(safe-area-inset-top)));
		right: max(14px, env(safe-area-inset-right));
		max-height: calc(100dvh - var(--garden-top, 14px) - 12px);
		overflow-y: auto;
		overscroll-behavior: contain;
		z-index: 3;
		width: min(var(--garden-width, 340px), calc(100vw - 28px));
		border-radius: 22px;
		padding: 8px;
		container-type: inline-size;
		background: color-mix(in srgb, var(--bg) 90%, transparent);
		backdrop-filter: blur(16px);
		border: 1px solid var(--border);
		box-shadow: 0 6px 28px #0002;
	}
	.dock.collapsed {
		width: 46px;
		padding: 4px;
	}
	.toggle {
		width: 36px;
		position: absolute;
		right: 8px;
		top: 8px;
	}
	.collapsed .toggle {
		position: static;
	}
	.dock .bar {
		margin: 0;
		border-top: 1px solid var(--border);
		padding-top: 6px;
	}
	.tip {
		font-size: 12px;
		color: var(--muted);
		line-height: 1.35;
		text-align: center;
		text-wrap: balance;
		min-height: 36px;
		display: grid;
		align-content: center;
		margin: 1px 3px 5px;
	}
	.garden {
		user-select: none;
	}
	canvas {
		display: block;
		width: 100%;
		height: auto;
		border-radius: 20px;
		image-rendering: pixelated;
		touch-action: none;
	}
	.preview,
	.preview .scene,
	.preview canvas {
		width: 100%;
		height: 100%;
		object-fit: cover;
		border-radius: 0;
	}
	.bar,
	.sizes,
	.actions {
		display: flex;
		align-items: center;
	}
	.bar {
		justify-content: space-between;
		margin: 10px 0;
	}
	button {
		display: grid;
		place-items: center;
		align-content: center;
		gap: 5px;
		color: var(--muted);
		border-radius: 12px;
		min-height: 36px;
		min-width: 0;
		touch-action: manipulation;
		transition:
			background 150ms,
			color 150ms;
	}
	.bar button {
		width: min(9.8cqw, 40px);
	}
	.sizes span {
		display: block;
		aspect-ratio: 1;
		border-radius: 50%;
		background: currentColor;
	}
	.groups {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 3px;
		margin: 0 42px 6px 0;
	}
	.groups button {
		font-size: 13px;
		font-weight: 600;
	}
	.palette {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 3px;
	}
	.palette button {
		height: 54px;
		font-weight: 500;
		font-size: 12px;
	}
	button:disabled {
		opacity: 0.32;
	}
	button:enabled:hover,
	button[aria-pressed='true'] {
		color: var(--fg);
		background: var(--surface);
	}
	button[aria-pressed='true'] {
		box-shadow: inset 0 0 0 1px var(--border);
	}
	button:focus-visible {
		outline: 2px solid var(--fg);
	}
	@container (max-width:290px) {
		.palette button {
			font-size: 11px;
		}
	}
</style>
