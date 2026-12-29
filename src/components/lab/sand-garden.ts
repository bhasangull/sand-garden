export const width = 240,
	height = 150;

const materials = {
	air: '000000',
	sand: 'edba72',
	water: '409ad4',
	rock: '756984',
	plant: '79c76f',
	wood: 'ac715d',
	fire: 'ff763d',
	lava: 'fa4934',
	ice: 'a4eafb',
	steam: 'cec6df',
	flower: 'ff90ac',
	oil: '9970ba',
	snow: 'e7f4ff',
	salt: 'efdace',
	acid: 'b3e95c',
	glass: '68d8c1',
	powder: 'a79c93',
	spark: 'ffe05b',
	metal: '91a9cd',
	cloud: 'adbcda',
};
const {
	air,
	sand,
	water,
	rock,
	plant,
	wood,
	fire,
	lava,
	ice,
	steam,
	flower,
	oil,
	snow,
	salt,
	acid,
	glass,
	powder,
	spark,
	metal,
	cloud,
} = Object.fromEntries(Object.keys(materials).map((key, i) => [key, i])) as Record<
	keyof typeof materials,
	number
>;
export const brushes = {
	sand,
	water,
	rock,
	plant,
	wood,
	fire,
	lava,
	ice,
	oil,
	snow,
	salt,
	acid,
	glass,
	powder,
	spark,
	metal,
	cloud,
	steam,
	erase: air,
};
export type Brush = keyof typeof brushes;
const colors = Object.values(materials);
export const swatch = (name: Brush) => '#' + colors[brushes[name]];
const rgb = (s: string) => Number.parseInt(s, 16);
const shade = (c: number, n: number) => {
	const clip = (x: number) => Math.trunc(Math.min(255, Math.max(0, x + n)));
	return (clip(c >> 16) << 16) | (clip((c >> 8) & 255) << 8) | clip(c & 255);
};
const palette = colors.map((c) => rgb(c));
function isFlammable(m: number) {
	return [wood, plant, flower, oil].includes(m);
}
export function garden(seed = 415, rows = height, columns = width, groundInset = 0) {
	const neighbors = [-columns, 1, columns, -1];
	const index = (x: number, y: number) => y * columns + x;

	const offsetY = Math.max(-30, rows - height - groundInset);
	const size = columns * rows;
	const isInside = (x: number, y: number) => x >= 0 && y >= 0 && x < columns && y < rows;
	const cells = new Uint8Array(size),
		life = new Uint8Array(size);
	let tick = 0,
		state = seed;
	const grain = new Int8Array(size),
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
	for (let i = 0; i < size; i++) grain[i] = random() * 32 - 16;
	function paint(x: number, y: number, r: number, name: Brush, canReplace = false) {
		const m = brushes[name];
		for (let dy = -r; dy <= r; dy++)
			for (let dx = -r; dx <= r; dx++) {
				if (dx * dx + dy * dy > r * r || !isInside(x + dx, y + dy)) continue;
				const i = index(x + dx, y + dy);
				if (m === spark && cells[i] === metal) {
					put(i, metal, 30);
					continue;
				}
				if ((m === spark || m === fire) && cells[i] === powder) {
					put(i, powder, 1);
					continue;
				}
				if (
					m &&
					!canReplace &&
					cells[i] !== air &&
					!(m === fire && isFlammable(cells[i])) &&
					!(m === ice && cells[i] === water) &&
					!(m === plant && cells[i] === water)
				)
					continue;
				let duration = m === fire ? 20 + random() * 30 : 0;
				if (m === plant) duration = 8;
				if (m === steam) duration = 35 + random() * 35;
				if (m === acid) duration = 5;
				if (m === spark) duration = 12 + random() * 14;
				put(i, m, duration);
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
		for (let x = 0; x < columns; x++) {
			const u = (x * width) / columns;
			const floor = Math.floor(
				offsetY +
					132 +
					4 * Math.sin(x * 0.1) -
					Math.max(0, 87 - u) * 0.61 -
					Math.max(0, u - 175) * 0.48 +
					random() * 2,
			);
			for (let y = floor; y < rows; y++)
				put(index(x, y), y - floor < 3 ? plant : y - floor < 9 ? wood : rock);
			for (let y = offsetY + 116; y < floor; y++) put(index(x, y), water);
			if (floor < offsetY + 112)
				for (let j = 1; j < random() * 6; j++) put(index(x, floor - j), plant);
		}
		branch(Math.round(columns * 0.225), offsetY + 116, Math.min(24, columns * 0.1), -1.45, 4);
		for (let x = Math.ceil((columns * 178) / width); x < (columns * 236) / width; x++) {
			for (
				let y = offsetY + 92 + Math.abs(x - Math.round((columns * 211) / width));
				y < rows && cells[index(x, y)] === air;
				y++
			)
				put(index(x, y), sand);
		}
	}
	// Ignited grains trigger neighbours on the next tick instead of recursing through a pile.
	function burst(i: number, x: number) {
		const y = Math.floor(i / columns);
		put(i, fire, 28);
		for (let dy = -5; dy <= 5; dy++)
			for (let dx = -5; dx <= 5; dx++) {
				if (dx * dx + dy * dy > 25 || !isInside(x + dx, y + dy)) continue;
				const j = i + dy * columns + dx;
				if (cells[j] === powder) {
					if (life[j] === 0) put(j, powder, 1);
					continue;
				}
				if (cells[j] === water) {
					put(j, steam, 45);
					continue;
				}
				if (cells[j] === air || cells[j] === glass || isFlammable(cells[j]))
					put(j, random() < 0.3 ? spark : fire, 12 + random() * 20);
			}
	}
	function conduct(i: number, x: number) {
		// The leading edge lights adjacent metal. The dim tail blocks reflected pulses.
		if (life[i] === 30) {
			for (const delta of neighbors) {
				if ((delta === -1 && x === 0) || (delta === 1 && x === columns - 1)) continue;
				const j = i + delta,
					n = cells[j];
				if (n === metal && life[j] === 0) put(j, metal, 30);
				if (n === powder && life[j] === 0) put(j, powder, 1);
				if (n === oil) put(j, fire, 32);
			}
		}
		life[i]--;
	}
	function react(i: number, x: number, m: number) {
		for (const delta of neighbors) {
			if ((delta === -1 && !x) || (delta === 1 && x === columns - 1)) continue;
			const j = i + delta,
				n = cells[j];
			if (m === salt && (n === ice || n === snow)) {
				put(j, water);
				put(i, water);
				return;
			}
			if (m === acid) {
				if (n === water || n === salt) {
					put(i, water);
					return;
				}
				if ([rock, metal, wood, plant, flower, sand, powder].includes(n) && random() < 0.28) {
					put(j, air);
					life[i]--;
					if (life[i] === 0) put(i, air);
					return;
				}
			}
			if (m === steam && (n === ice || n === snow)) {
				put(i, water);
				return;
			}
			if (m === snow && n === water) {
				put(i, water);
				return;
			}
			if (m === lava && n === sand) {
				put(j, glass);
				put(i, glass);
				return;
			}
			if (m === spark && n === metal && life[j] === 0) put(j, metal, 30);
			if (n === powder && [fire, lava, spark].includes(m) && life[j] === 0) put(j, powder, 1);
			if (m === plant && n === water && random() < 0.55) {
				put(j, air);
				life[i] = 18;
				return;
			}
			if (m === water && n === ice && random() < 0.01) {
				put(i, ice);
				return;
			}
			if ([fire, lava, spark].includes(m)) {
				if (n === water) {
					put(j, steam, 50 + random() * 55);
					put(i, m === lava ? rock : air);
					return;
				}
				if (n === ice || n === snow) {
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
				cells[target + columns] === air ||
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
			const x = Math.floor(random() * columns);
			if (cells[x] === air) put(x, water);
		}
		for (let y = rows - 1; y >= 0; y--) {
			const isReverse = random() < 0.5;
			for (let k = 0; k < columns; k++) {
				const x = isReverse ? columns - 1 - k : k,
					i = index(x, y),
					m = cells[i];
				if (
					!m ||
					m === glass ||
					m === rock ||
					m === wood ||
					m === flower ||
					m === ice ||
					moved[i] === 1 ||
					(m === plant && life[i] === 0)
				)
					continue;
				if (m === cloud) {
					if (y + 1 < rows && cells[i + columns] === air && random() < 0.035)
						put(i + columns, water);
					continue;
				}
				if (m === metal) {
					if (life[i] > 0) conduct(i, x);
					continue;
				}
				if (m === powder && life[i] === 1) {
					burst(i, x);
					continue;
				}
				if (m === snow && random() < 0.78) continue;
				const dir = random() < 0.5 ? 1 : -1;
				if (m === plant && life[i] > 8) {
					if (!y || random() > 0.1) continue;
					const bud = i - columns + (isInside(x + dir, y - 1) ? dir : 0);
					if (cells[bud] === air) {
						put(bud, life[i] === 9 ? flower : plant, life[i] - 1);
						life[i] = 0;
					}
					continue;
				}
				if ([plant, fire, lava, water, steam, snow, salt, acid, spark].includes(m)) {
					react(i, x, m);
					if (m === plant || cells[i] !== m) continue;
				}
				if ([fire, steam, spark].includes(m)) {
					if (y === 0 || life[i] <= 1) {
						put(i, m === steam && y > 0 ? water : air);
						continue;
					}
					life[i]--;
					if (m === fire && random() < 0.45) continue;
				}
				if (m === acid && random() < 0.23) continue;
				if (m === lava && random() < 0.52) continue;
				const isUp = [fire, steam, spark].includes(m);
				const row = isUp ? -columns : columns;
				const isLiquid = [water, oil, lava, acid].includes(m);
				const canEnter = (j: number) =>
					cells[j] === air ||
					(!isUp &&
						(cells[j] === steam ||
							cells[j] === fire ||
							([sand, powder, salt].includes(m) && (cells[j] === water || cells[j] === oil)) ||
							(m === water && cells[j] === oil)));
				let target = i;
				const isLeft = x > 0,
					isRight = x < columns - 1;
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
			const m = cells[i];
			if (m === air) {
				pixels[i * 4 + 3] = 0;
				continue;
			}
			const x = i % columns,
				y = Math.floor(i / columns),
				isEdge = cells[i - columns] !== m;
			let c = palette[m];
			let v = grain[i] + (isEdge ? 17 : 0);
			if (m === metal) {
				if (life[i] > 23) c = 0xff_eb_74;
				else v += Math.sin((x + y) * 0.7) * 14;
			}
			if (m === glass) v += Math.cos((x + y) * 0.48) * 22;
			if (m === acid || m === spark) v += Math.sin(tick * 0.36 + i) * 27;
			if (m === cloud) v += Math.cos(x * 0.18 + y * 0.4) * 8;
			if (m === rock) v += Math.sin(y * 0.65 + x * 0.13) * 7 - 20;
			if (m === wood) v -= 18;
			if (m === flower) v += Math.sin(x * 0.36 + y * 0.52) * 22;
			if (m === water) {
				c = isEdge ? 0x99_e6_ef : 0x30_63_9c;
				if (isEdge && cells[i + columns] === air) c = 0x91_c4_ef;
				v = grain[i] * 0.22 + Math.sin(y * 4 + x * 0.12 + tick * 0.06) * 6;
			} else if (m === lava || m === fire)
				c = Math.sin(tick * 0.4 + i * 13) > 0.35 ? 0xff_bd_46 : palette[m];

			c = shade(c, v);
			pixels[i * 4] = c >> 16;
			pixels[i * 4 + 1] = (c >> 8) & 255;
			pixels[i * 4 + 2] = c & 255;
			pixels[i * 4 + 3] = m === glass && !isEdge ? 110 : 255;
		}
	}
	reset();
	return {
		step,
		paint,
		render,
		reset,
		at: (x: number, y: number) => cells[index(x, y)],
		save: () => ({
			columns,
			rows,
			cells: new Uint8Array(cells),
			life: new Uint8Array(life),
			tick,
			state,
		}),
		restore: (s: {
			columns: number;
			rows: number;
			cells: Uint8Array;
			life: Uint8Array;
			tick: number;
			state: number;
		}) => {
			// Remap saved edits and undo snapshots when the viewport changes shape.
			if (s.columns === columns && s.rows === rows) {
				cells.set(s.cells);
				life.set(s.life);
			} else {
				for (let y = 0; y < rows; y++) {
					const sourceRow = Math.floor((y * s.rows) / rows) * s.columns;
					for (let x = 0; x < columns; x++) {
						const src = sourceRow + Math.floor((x * s.columns) / columns);
						cells[index(x, y)] = s.cells[src];
						life[index(x, y)] = s.life[src];
					}
				}
			}
			tick = s.tick;
			state = s.state;
		},
	};
}
