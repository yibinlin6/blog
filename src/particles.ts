// Project a rippling torus onto the hero. Each sample keeps its own displacement
// so a swept cursor leaves a wake even after the pointer has moved on.
const tau = 2 * Math.PI;
const rows = 48;
const light = ['#1044ff', '#3235ff', '#653aff', '#9045ff', '#078efa', '#00a1ff'];
const dark = ['#578fff', '#7782ff', '#9872ff', '#ba82ff', '#5fc1ff', '#44dbff'];

function makeField(columns: number) {
	const samples = [];
	for (let i = 0; i < columns; i++) {
		const u = tau * i / columns;
		const row = [];
		for (let j = 0; j < rows; j++) {
			const v = (j + Math.random() * .35) / rows * tau;
			const dust = Math.random() < .13;
			const noise = dust ? Math.random() ** 2 * .74 : .006;
			const color = 1 + 1.85 * Math.cos(u - 1.4) + .3 * Math.sin(v + 2 * u) + Math.random() * .55;
			row.push({
				w: Math.cos(v),
				fold: .04 * Math.sin(Math.cos(v) * 6 + .5) + Math.sin(v) * .072,
				streak: dust ? 3.1 : (Math.random() < .15 ? 2.45 : 0),
				jitter: (Math.random() - .5) * .008,
				dx: (Math.random() - .5) * noise * 2,
				dy: (Math.random() - .5) * noise * 2,
				ox: 0, oy: 0,
				size: .52 + Math.random() ** 3 * (dust ? 1.28 : 1.04),
				alpha: (.55 + .45 * Math.random()) * (dust ? .68 : 1),
				color: Math.round(color + 6) % 6,
			});
		}
		samples.push({ u, row });
	}
	return samples;
}

export function animateParticles(canvas: HTMLCanvasElement, button: HTMLButtonElement) {
	const ctx = canvas.getContext('2d', { alpha: true });
	if (!ctx) return;
	const hero = canvas.closest('section')!;
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');
	let paused = reduced.matches;
	let visible = false;
	let frame = 0;
	let lastTime = 0;
	let time = 0;
	let width = 0, height = 0;
	let field: ReturnType<typeof makeField> = [];
	const pointer = { x: 0, y: 0, strength: 0, active: false };
	const search = document.querySelector<HTMLDialogElement>('#search');
	let wave = { x: 0, y: 0, start: -10 };
	const trail: { x: number; y: number; vx: number; vy: number; life: number }[] = [];

	function draw(dt: number) {
		if (!ctx) return;
		const palette = document.documentElement.dataset.theme === 'dark' ? dark : light;
		const mobile = width <= 760;
		const centerX = width / 2 + (mobile ? 0 : Math.min(width * .207, 286));
		const centerY = height * .48;
		const scale = Math.min(width * (mobile ? .305 : .157), height * .397);
		const radius = Math.min(64, scale * .3);
		const dotScale = Math.min(1.25, Math.max(.72, scale / 200));
		const ripple = (time - wave.start) / .42;
		const strength = 1 - Math.exp(-dt * 8);
		pointer.strength += (Number(pointer.active) - pointer.strength) * strength;
		const drift = Math.sin(time * .43);
		const tilt = -.4 + .05 * drift;
		const cos = Math.cos(tilt), sin = Math.sin(tilt);
		const phase = time * .28;
		ctx.clearRect(0, 0, width, height);

		for (const { u, row } of field) {
			const a = u + phase * .49;
			const cu = Math.cos(a), su = Math.sin(a);
			const twist = a + 2.1 + .38 * Math.sin(phase);
			const cv = Math.cos(twist), sv = Math.sin(twist);
			const base = .93 + .055 * Math.sin(3 * a + phase);
			const bend = .065 * Math.sin(2 * a + .6 + .45 * drift);
			const span = .45 + .05 * Math.sin(3 * a - phase);
			for (const p of row) {
				const r = base + p.w * cv * span;
				const x = r * (cu - su * p.jitter) + p.dx;
				const y = r * (su + cu * p.jitter) * .48 + bend + p.w * sv * .42 + p.fold + p.dy;
				const px = centerX + (cos * x - sin * y) * scale * 1.09;
				const py = centerY + (sin * x + cos * y) * scale * .93;
				let ox = 0, oy = 0;
				if (pointer.strength > .005) {
					const dx = px - pointer.x, dy = py - pointer.y;
					const d2 = dx * dx + dy * dy;
					if (d2 < radius * radius) {
						const force = pointer.strength * (1 - Math.sqrt(d2) / radius) ** 2 * (1.1 + p.size);
						ox = (dx - dy * .85) * force;
						oy = (dy + dx * .85) * force;
					}
				}
				if (ripple < 1) {
					const dx = px - wave.x, dy = py - wave.y;
					const d = Math.sqrt(dx * dx + dy * dy);
					// Keep the click wave local to the same patch as the pointer.
					const ring = Math.max(0, 1 - Math.abs(d / radius - ripple * 1.25) / .45);
					const push = ring * (1 - ripple) * radius * .42 / (d + 1);
					ox += dx * push;
					oy += dy * push;
				}
				p.ox += (ox - p.ox) * strength;
				p.oy += (oy - p.oy) * strength;
				const size = p.size * dotScale;
				const fade = Math.min(1, Math.max(0, Math.min(py, height - py) / (height * .1)));
				ctx.globalAlpha = p.alpha * fade;
				if (p.streak) {
					ctx.beginPath();
					ctx.strokeStyle = palette[p.color];
					ctx.lineWidth = size * 1.7;
					const length = size * p.streak;
					ctx.moveTo(px + p.ox, py + p.oy);
					ctx.lineTo(px + p.ox - length * (su * cos + .5 * cu * sin),
						py + p.oy + length * (.5 * cu * cos - su * sin));
					ctx.stroke();
				} else {
					ctx.fillStyle = palette[p.color];
					// Tiny samples only need pixel coverage, not a tessellated circle.
					if (size < 1.1) {
						ctx.fillRect(px + p.ox - size * .9, py + p.oy - size * .9, 1.8 * size, 1.8 * size);
					} else {
						ctx.beginPath();
						ctx.arc(px + p.ox, py + p.oy, size, 0, tau);
						ctx.fill();
					}
				}
			}
		}
		for (let i = trail.length - 1; i >= 0; i--) {
			const p = trail[i];
			p.x += p.vx * dt;
			p.y += p.vy * dt;
			p.life -= dt * 1.35;
			if (p.life <= 0) {
				trail.splice(i, 1);
				continue;
			}
			ctx.strokeStyle = palette[i % palette.length];
			ctx.globalAlpha = p.life;
			ctx.lineWidth = 1 + p.life * 1.5;
			ctx.beginPath();
			ctx.moveTo(p.x, p.y);
			ctx.lineTo(p.x + p.vx * .05, p.y + p.vy * .05);
			ctx.stroke();
		}
	}

	function tick(now: number) {
		frame = 0;
		const dt = Math.min(.05, (now - lastTime) / 1000);
		if (dt >= 1 / 65) {
			lastTime = now;
			time += dt;
			draw(dt);
		}
		schedule();
	}

	function schedule() {
		const running = visible && !paused && !document.hidden && !search?.open;
		if (running && !frame) frame = requestAnimationFrame(tick);
		if (!running && frame) {
			cancelAnimationFrame(frame);
			frame = 0;
		}
	}

	function setPaused(value: boolean) {
		paused = value;
		button.classList.toggle('paused', paused);
		button.title = paused ? '播放粒子动画' : '暂停粒子动画';
		button.setAttribute('aria-label', button.title);
		if (paused) {
			trail.length = 0;
			pointer.active = false;
			draw(0);
		}
		schedule();
	}

	function track(event: PointerEvent) {
		if (paused || !visible || (event.target as Element).closest('button, a')) {
			pointer.active = false;
			return;
		}
		const rect = canvas.getBoundingClientRect();
		const x = event.clientX - rect.left, y = event.clientY - rect.top;
		const burst = event.type === 'pointerdown';
		const dx = pointer.active && !burst ? x - pointer.x : 0;
		const dy = pointer.active && !burst ? y - pointer.y : 0;
		// Interpolate between pointer samples so a fast sweep stays continuous.
		const count = burst ? 28 : Math.min(36, Math.ceil(Math.hypot(dx, dy) * .45));
		if (trail.length + count > 240) trail.splice(0, trail.length + count - 240);
		for (let i = 0; i < count; i++) {
			const t = i / count;
			const angle = Math.random() * tau;
			const speed = (burst ? 90 : 48) * Math.random();
			trail.push({
				x: x - dx * t, y: y - dy * t,
				vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
				life: Math.random() * .55 + .45,
			});
		}
		if (burst) wave = { x, y, start: time };
		Object.assign(pointer, { x, y, active: true });
	}

	new ResizeObserver(() => {
		width = canvas.clientWidth;
		height = canvas.clientHeight;
		const dpr = Math.min(devicePixelRatio, 2);
		canvas.width = Math.round(width * dpr);
		canvas.height = Math.round(height * dpr);
		ctx.scale(dpr, dpr);
		ctx.lineCap = 'round';
		const columns = width <= 760 ? 110 : width <= 1024 ? 144 : 200;
		if (columns !== field.length) field = makeField(columns);
		draw(0);
	}).observe(canvas);
	new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		schedule();
	}).observe(canvas);
	new MutationObserver(() => draw(0)).observe(document.documentElement, { attributeFilter: ['data-theme'] });
	if (search) new MutationObserver(schedule).observe(search, { attributeFilter: ['open'] });
	document.addEventListener('visibilitychange', schedule);
	hero.addEventListener('pointermove', track);
	hero.addEventListener('pointerdown', track);
	hero.addEventListener('pointerleave', () => { pointer.active = false; });
	hero.addEventListener('pointercancel', () => { pointer.active = false; });
	hero.addEventListener('pointerup', event => { if (event.pointerType !== 'mouse') pointer.active = false; });
	reduced.addEventListener('change', () => setPaused(reduced.matches));
	button.addEventListener('click', () => setPaused(!paused));
	button.hidden = false;
	setPaused(paused);
}
