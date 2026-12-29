import assert from 'node:assert/strict';
import test from 'node:test';
import { brushes, garden, height, width } from '../src/components/lab/sand-garden.ts';

function emptyGarden() {
	const world = garden();
	world.reset(true);
	return world;
}

test('a grain sinks through a pool without losing water', () => {
	const world = emptyGarden();
	for (let x = 0; x < width; x++) world.paint(x, height - 1, 0, 'water');
	world.paint(10, height - 2, 0, 'sand');
	world.step();
	assert.equal(world.at(10, height - 1), brushes.sand);
	assert.equal(world.at(10, height - 2), brushes.water);
});

test('water cools lava to stone and produces steam', () => {
	const world = emptyGarden();
	world.paint(10, 50, 0, 'water');
	world.paint(10, 51, 0, 'lava');
	world.step();
	assert.equal(world.at(10, 51), brushes.rock);
	assert.notEqual(world.at(10, 50), brushes.water);
	assert.notEqual(world.at(10, 50), brushes.erase);
});

test('fire cannot travel across a row boundary', () => {
	const world = emptyGarden();
	world.paint(0, 50, 0, 'lava');
	world.paint(width - 1, 49, 0, 'wood');
	world.paint(0, 51, 1, 'rock');
	world.paint(1, 50, 0, 'rock');
	for (let i = 0; i < 100; i++) world.step();
	assert.equal(world.at(width - 1, 49), brushes.wood);
});

test('undo restores both the garden and its random sequence', () => {
	const world = garden();
	const start = world.save();
	for (let i = 0; i < 30; i++) world.step(true);
	const rainy = world.save();
	world.reset(true);
	world.restore(start);
	for (let i = 0; i < 30; i++) world.step(true);
	assert.deepEqual(world.save(), rainy);
	world.reset();
	assert.deepEqual(world.save(), start);
});

test('clearing the taller mobile garden leaves every row transparent', () => {
	const rows = 210;
	const world = garden(415, rows);
	const pixels = new Uint8ClampedArray(width * rows * 4);
	world.render(pixels);
	assert.equal(pixels[3], 0);
	assert.equal(pixels.at(-1), 255);
	world.reset(true);
	world.render(pixels);
	assert.ok(pixels.every((value, i) => i % 4 !== 3 || value === 0));
});

test('full-screen corners and undo snapshots map to a resized grid', () => {
	const landscape = garden(415, 180, 320);
	landscape.reset(true);
	for (const x of [0, 319]) for (const y of [0, 179]) landscape.paint(x, y, 4, 'rock');
	const portrait = garden(415, 330, 150);
	portrait.restore(landscape.save());
	for (const x of [0, 149]) for (const y of [0, 329]) assert.equal(portrait.at(x, y), brushes.rock);
});
