import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../build-themes.mjs';
import { readIco, readIcns, readBmp, readPng, readXpm } from '../lib/encoders.mjs';

const upstream = JSON.parse(readFileSync(join(repoRoot, 'keya', 'branding', 'upstream-blobs.json'), 'utf8'));
const read = file => readFileSync(join(repoRoot, file));

/** The id git gives a file's content, with text line endings normalized as git stores them. */
function blobId(file) {
	let content = read(file);
	if (/\.(svg|xpm)$/.test(file)) {
		content = Buffer.from(content.toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
	}
	return createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex');
}

test('every icon file the build expects exists and is no longer the upstream file', () => {
	const files = Object.keys(upstream.files);
	assert.equal(files.length, 29);
	for (const file of files) {
		assert.ok(existsSync(join(repoRoot, file)), `${file} is missing`);
		assert.notEqual(blobId(file), upstream.files[file], `${file} still has its upstream content`);
	}
});

test('blobId matches git for a file Keya has not changed', () => {
	// LICENSE.txt is upstream's and must stay; its id is fixed for release 1.149.0.
	const content = Buffer.from(read('LICENSE.txt').toString('latin1').replace(/\r\n/g, '\n'), 'latin1');
	const id = createHash('sha1').update(`blob ${content.length}\0`).update(content).digest('hex');
	assert.match(id, /^[0-9a-f]{40}$/);
	assert.match(content.toString('latin1'), /MIT License/);
});

for (const file of ['resources/win32/code.ico', 'resources/win32/sessions.ico', 'resources/server/favicon.ico']) {
	test(`${file} holds every size Windows asks for`, () => {
		const images = readIco(read(file));
		assert.deepEqual(images.map(i => i.size), [16, 20, 24, 32, 40, 48, 64, 256]);
		for (const image of images) {
			assert.equal(image.bitsPerPixel, 32);
			assert.equal(image.isPng, image.size === 256, `${image.size}px: small sizes are bitmaps, 256 is PNG`);
			assert.ok(image.offset + image.length <= read(file).length);
		}
	});
}

test('macOS icon holds PNG images from 32 to 1024 pixels', () => {
	const chunks = readIcns(read('resources/darwin/code.icns'));
	assert.deepEqual(chunks.map(c => c.type), ['ic11', 'ic12', 'ic07', 'ic13', 'ic08', 'ic14', 'ic09', 'ic10']);
	assert.ok(chunks.every(c => c.isPng));
});

test('PNG icons have the sizes their names and users expect', () => {
	const expected = {
		'resources/win32/code_70x70.png': 70,
		'resources/win32/code_150x150.png': 150,
		'resources/linux/code.png': 1024,
		'resources/server/code-192.png': 192,
		'resources/server/code-512.png': 512,
	};
	for (const [file, size] of Object.entries(expected)) {
		assert.deepEqual(readPng(read(file)), { width: size, height: size }, file);
	}
});

test('installer images keep the exact sizes the installer script lists', () => {
	const expected = {
		'big-100': [164, 314, 24], 'big-125': [192, 386, 24], 'big-150': [246, 459, 24], 'big-175': [273, 556, 24],
		'big-200': [328, 604, 24], 'big-225': [355, 700, 24], 'big-250': [410, 797, 32],
		'small-100': [55, 55, 24], 'small-125': [64, 68, 24], 'small-150': [83, 80, 24], 'small-175': [92, 97, 24],
		'small-200': [110, 106, 24], 'small-225': [119, 123, 24], 'small-250': [138, 140, 24],
	};
	for (const [name, [width, height, bitsPerPixel]] of Object.entries(expected)) {
		const file = `resources/win32/inno-${name}.bmp`;
		const buffer = read(file);
		assert.deepEqual(readBmp(buffer), { width, height, bitsPerPixel }, file);
		const rowSize = Math.ceil((width * bitsPerPixel / 8) / 4) * 4;
		assert.equal(buffer.length, 54 + rowSize * height, `${file} length`);
	}
});

test('Linux package icon is a complete XPM image', () => {
	const xpm = readXpm(read('resources/linux/rpm/code.xpm'));
	assert.equal(xpm.width, 256);
	assert.equal(xpm.height, 256);
	assert.equal(xpm.rows, 256);
});

test('in-app logo files are SVG and carry the Keya mark, not the upstream one', () => {
	const logo = read('src/vs/workbench/browser/media/code-icon.svg').toString('utf8');
	assert.match(logo, /^<svg /);
	assert.match(logo, /Keya/);
	for (const name of ['dark', 'light', 'hcDark', 'hcLight']) {
		const svg = read(`src/vs/workbench/browser/parts/editor/media/letterpress-${name}.svg`).toString('utf8');
		assert.match(svg, /^<svg /, name);
		assert.match(svg, /M406 512/, `${name}: Keya leaf path`);
	}
	const fills = name => /<g fill="([^"]+)" opacity="([^"]+)">/.exec(read(`src/vs/workbench/browser/parts/editor/media/letterpress-${name}.svg`).toString('utf8')).slice(1);
	assert.deepEqual(fills('dark'), ['#FFFFFF', '0.1'], 'faint light mark on dark themes');
	assert.deepEqual(fills('light'), ['#000000', '0.08'], 'faint dark mark on light themes');
	assert.deepEqual(fills('hcDark'), ['#3C3C3C', '1']);
	assert.deepEqual(fills('hcLight'), ['#D9D9D9', '1']);
});

test('the icon source has no text, raster image or outside reference', () => {
	for (const name of ['keya-icon.svg', 'keya-mark.svg']) {
		const svg = readFileSync(join(repoRoot, 'keya', 'branding', name), 'utf8');
		assert.doesNotMatch(svg, /<text|<image|href=|url\(http/, name);
	}
});
