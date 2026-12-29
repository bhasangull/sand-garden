export const width = 240,
	height = 150;
const size = width * height;
const [air, sand, water, rock, plant, wood, fire, lava, ice, steam, flower, oil] = Array.from(
	{ length: 12 },
	(_, i) => i,
);
export const brushes = { sand, water, rock, plant, wood, fire, lava, ice, oil, erase: air };
export type Brush = keyof typeof brushes;
const colors = [
	'000000',
	'edba72',
	'409ad4',
	'655974',
	'79c76f',
	'925a4b',
	'ff763d',
	'fa4934',
	'a4eafb',
	'cec6df',
	'ff90ac',
	'9970ba',
];
export const swatch = (name: Brush) => '#' + colors[brushes[name]];
const rgb = (s: string) => Number.parseInt(s, 16);
const shade = (c: number, n: number) => {
	const clip = (x: number) => Math.trunc(Math.min(255, Math.max(0, x + n)));
	return (clip(c >> 16) << 16) | (clip((c >> 8) & 255) << 8) | clip(c & 255);
};
const palette = colors.map((c) => rgb(c));
const neighbors = [-width, 1, width, -1];
const index = (x: number, y: number) => y * width + x;
const isInside = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height;
function isFlammable(m: number) {
	return [wood, plant, flower, oil].includes(m);
}
export function garden(seed = 415) {
	const cells = new Uint8Array(size),
		life = new Uint8Array(size);
	let tick = 0,
		state = seed;
	const sky = new Uint32Array(size),
		grain = new Int8Array(size),
		moved = new Uint8Array(size);
	const random = () => {
		state = (Math.imul(state, 1_664_525) + 1_013_904_223) >>> 0;
		return state / 4_294_967_296;
	};
	const put = (i: number, m: number, duration = 0) => {
		cells[i] = m;
		life[i] = duration;
		moved[i] = 1;
	};
	// A permanent sky behind the editable foreground.
	for (let y = 0; y < height; y++)
		for (let x = 0; x < width; x++) {
			const i = index(x, y),
				t = Math.min(1, y / 100),
				d = Math.hypot(x - 158, y - 46);
			grain[i] = random() * 32 - 16;
			let c = ((32 + 190 * t * t) << 16) | ((28 + 89 * t) << 8) | (64 + 74 * t);
			c = shade(c, Math.max(0, 48 - d) * 1.45);
			if (random() < 0.004 && y < 60) c = 0xff_e6_ca;
			if (d < 15) c = 0xff_e3_aa;
			for (let j = 0; j < 3; j++) {
				const a = x + 51 * j;
				const ridge =
					69 +
					j * 13 +
					9 * Math.sin(a * 0.046) +
					5 * Math.cos(a * 0.098) +
					2 * Math.sin(a * 0.31) +
					grain[i] / 14;
				if (y > ridge) c = [0x96_61_82, 0x60_4d_79, 0x39_37_5c][j];
			}
			sky[i] = c;
		}
	function paint(x: number, y: number, r: number, name: Brush, canReplace = false) {
		const m = brushes[name];
		for (let dy = -r; dy <= r; dy++)
			for (let dx = -r; dx <= r; dx++) {
				if (dx * dx + dy * dy > r * r || !isInside(x + dx, y + dy)) continue;
				const i = index(x + dx, y + dy);
				if (
					m &&
					!canReplace &&
					cells[i] !== air &&
					!(m === fire && isFlammable(cells[i])) &&
					!(m === ice && cells[i] === water) &&
					!(m === plant && cells[i] === water)
				)
					continue;
				put(i, m, m === fire ? 20 + random() * 30 : m === plant ? 8 : 0);
			}
	}
	function branch(x: number, y: number, length: number, angle: number, depth: number) {
		const dx = Math.cos(angle),
			dy = Math.sin(angle);
		for (let j = 0; j < length; j++) {
			paint(Math.round(x), Math.round(y), Math.floor(depth * 0.62), 'wood', true);
			x += dx;
			y += dy;
		}
		if (depth) {
			branch(x, y, length * 0.74, angle - 0.25 - random() * 0.55, depth - 1);
			branch(x, y, length * 0.79, angle + 0.22 + random() * 0.61, depth - 1);
		} else {
			for (let j = 0; j < 215; j++) {
				const a = random() * Math.PI * 2,
					r = Math.sqrt(random());
				const px = Math.round(x + Math.cos(a) * r * 11),
					py = Math.round(y + Math.sin(a) * r * 6);
				if (isInside(px, py)) put(index(px, py), random() < 0.95 ? flower : plant);
			}
		}
	}
	function reset(isEmpty = false) {
		cells.fill(air);
		life.fill(0);
		tick = 0;
		state = seed;
		if (isEmpty) return;
		for (let x = 0; x < width; x++) {
			const floor = Math.floor(
				132 +
					4 * Math.sin(x * 0.1) -
					Math.max(0, 87 - x) * 0.61 -
					Math.max(0, x - 175) * 0.48 +
					random() * 2,
			);
			for (let y = floor; y < height; y++)
				put(index(x, y), y - floor < 3 ? plant : y - floor < 9 ? wood : rock);
			for (let y = 116; y < floor; y++) put(index(x, y), water);
			if (floor < 112) for (let j = 1; j < random() * 6; j++) put(index(x, floor - j), plant);
		}
		branch(54, 116, 24, -1.45, 4);
		for (let x = 178; x < 236; x++) {
			for (let y = 92 + Math.abs(x - 211); y < height && cells[index(x, y)] === air; y++)
				put(index(x, y), sand);
		}
	}
	function react(i: number, x: number, m: number) {
		for (const delta of neighbors) {
			if ((delta === -1 && !x) || (delta === 1 && x === width - 1)) continue;
			const j = i + delta,
				n = cells[j];
			if (m === plant && n === water && random() < 0.55) {
				put(j, air);
				life[i] = 18;
				return;
			}
			if (m === water && n === ice && random() < 0.01) {
				put(i, ice);
				return;
			}
			if (m === fire || m === lava) {
				if (n === water) {
					put(j, steam, 50 + random() * 55);
					put(i, m === lava ? rock : air);
					return;
				}
				if (n === ice) {
					put(j, water);
					continue;
				}
				if (isFlammable(n) && random() < (n === oil ? 0.7 : 0.14)) put(j, fire, 20 + random() * 40);
			}
		}
	}
	function spreadWater(target: number, dx: number, x: number, y: number) {
		for (let offset = 2; offset <= 4; offset++) {
			if (
				cells[target + width] === air ||
				!isInside(x + dx * offset, y) ||
				cells[target + dx] !== air
			)
				return target;
			target += dx;
		}
		return target;
	}
	// Scan from the bottom so a grain falls at most one row per tick.
	// Mark both ends of swaps so rising steam cannot move twice.
	function step(isRaining = false) {
		tick++;
		moved.fill(0);
		if (isRaining) {
			const x = Math.floor(random() * width);
			if (cells[x] === air) put(x, water);
		}
		for (let y = height - 1; y >= 0; y--) {
			const isReverse = random() < 0.5;
			for (let k = 0; k < width; k++) {
				const x = isReverse ? width - 1 - k : k,
					i = index(x, y),
					m = cells[i];
				if (
					!m ||
					m === rock ||
					m === wood ||
					m === flower ||
					m === ice ||
					moved[i] === 1 ||
					(m === plant && life[i] === 0)
				)
					continue;
				const dir = random() < 0.5 ? 1 : -1;
				if (m === plant && life[i] > 8) {
					if (!y || random() > 0.1) continue;
					const bud = i - width + (isInside(x + dir, y - 1) ? dir : 0);
					if (cells[bud] === air) {
						put(bud, life[i] === 9 ? flower : plant, life[i] - 1);
						life[i] = 0;
					}
					continue;
				}
				if ([plant, fire, lava, water].includes(m)) {
					react(i, x, m);
					if (m === plant || cells[i] !== m) continue;
				}
				if (m === fire || m === steam) {
					if (y === 0 || life[i] <= 1) {
						put(i, m === steam && y > 0 ? water : air);
						continue;
					}
					life[i]--;
					if (m === fire && random() < 0.45) continue;
				}
				if (m === lava && random() < 0.52) continue;
				const isUp = m === fire || m === steam;
				const row = isUp ? -width : width;
				const isLiquid = [water, oil, lava].includes(m);
				const canEnter = (j: number) =>
					cells[j] === air ||
					(!isUp &&
						(cells[j] === steam ||
							cells[j] === fire ||
							(m === sand && (cells[j] === water || cells[j] === oil)) ||
							(m === water && cells[j] === oil)));
				let target = i;
				const isLeft = x > 0,
					isRight = x < width - 1;
				const canGoForward = dir > 0 ? isRight : isLeft,
					canGoBack = dir > 0 ? isLeft : isRight;
				if (isUp && canGoForward && canEnter(i + row + dir) && random() < 0.55)
					target = i + row + dir;
				else if (canEnter(i + row)) target = i + row;
				else if (canGoForward && canEnter(i + row + dir)) target = i + row + dir;
				else if (canGoBack && canEnter(i + row - dir)) target = i + row - dir;
				else if (isLiquid || isUp) {
					// Spread thin puddles towards a free edge without jumping through solids.

					if (canGoForward && canEnter(i + dir)) target = i + dir;
					else if (canGoBack && canEnter(i - dir)) target = i - dir;
				}
				if (m === water && Math.abs(target - i) === 1 && cells[target] === air) {
					target = spreadWater(target, target - i, x, y);
				}
				if (target !== i) {
					const l = life[i];
					put(i, cells[target], life[target]);
					put(target, m, l);
				}
			}
		}
	}
	function render(pixels: Uint8ClampedArray) {
		for (let i = 0; i < size; i++) {
			const m = cells[i],
				x = i % width,
				y = Math.floor(i / width),
				isEdge = cells[i - width] !== m;
			let c = sky[i];
			if (!m && c === 0xff_e6_ca) c = shade(c, Math.sin(tick * 0.045 + i) * 44 - 44);
			if (!m && cells[i + width] === water && cells[i + width * 2] === air) c = shade(c, 50);
			if (!m && [fire, lava].includes(cells[i + width])) c = 0xff_9c_47;
			if (m) {
				let v = grain[i] + (isEdge ? 17 : 0);
				if (m === rock) v += Math.sin(y * 0.65 + x * 0.13) * 7 - 20;
				if (m === wood) v -= 18;
				if (m === flower) v += Math.sin(x * 0.36 + y * 0.52) * 22;
				if (m === water) {
					c = isEdge ? 0x99_e6_ef : 0x30_63_9c;
					if (isEdge && cells[i + width] === air) c = 0x91_c4_ef;
					v = grain[i] * 0.22 + Math.sin(y * 4 + x * 0.12 + tick * 0.06) * 6;
					if (
						y > 92 &&
						Math.abs(x - 158 + Math.sin(y * 4 + tick * 0.07) * 7) < 13 &&
						Math.sin(y * 5 + tick * 0.06) > 0.35
					)
						c = 0xd7_94_ad;
				} else if (m === lava || m === fire)
					c = Math.sin(tick * 0.4 + i * 13) > 0.35 ? 0xff_bd_46 : palette[m];
				else c = palette[m];
				c = shade(c, v);
			}
			pixels[i * 4] = c >> 16;
			pixels[i * 4 + 1] = (c >> 8) & 255;
			pixels[i * 4 + 2] = c & 255;
			pixels[i * 4 + 3] = 255;
		}
	}
	reset();
	return {
		step,
		paint,
		render,
		reset,
		at: (x: number, y: number) => cells[index(x, y)],
		save: () => ({ cells: new Uint8Array(cells), life: new Uint8Array(life), tick, state }),
		restore: (s: { cells: Uint8Array; life: Uint8Array; tick: number; state: number }) => {
			cells.set(s.cells);
			life.set(s.life);
			tick = s.tick;
			state = s.state;
		},
	};
}
