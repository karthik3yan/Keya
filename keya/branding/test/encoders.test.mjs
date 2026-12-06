import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeIco, readIco, encodeIcns, readIcns, encodeBmp, readBmp, encodeXpm, readXpm, readPng } from '../lib/encoders.mjs';

/** A size x size RGBA image: opaque red, with the top-left pixel opaque blue. */
function image(size) {
	const rgba = Buffer.alloc(size * size * 4);
	for (let i = 0; i < size * size; i++) {
		rgba.set([255, 0, 0, 255], i * 4);
	}
	rgba.set([0, 0, 255, 255], 0);
	return rgba;
}

const fakePng = Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), Buffer.alloc(8), Buffer.from([0, 0, 1, 0, 0, 0, 1, 0])]);

test('ico: directory lists each image with the right size, depth and kind', () => {
	const ico = encodeIco([
		{ size: 16, rgba: image(16), png: fakePng },
		{ size: 256, rgba: image(256), png: fakePng },
	]);
	const images = readIco(ico);
	assert.deepEqual(images.map(i => [i.size, i.bitsPerPixel, i.isPng]), [[16, 32, false], [256, 32, true]]);
	assert.equal(images[1].offset + images[1].length, ico.length);
});

test('ico: bitmap rows are stored bottom-up in blue-green-red-alpha order', () => {
	const ico = encodeIco([{ size: 16, rgba: image(16), png: fakePng }]);
	const { offset } = readIco(ico)[0];
	assert.equal(ico.readUInt32LE(offset), 40, 'bitmap header size');
	assert.equal(ico.readInt32LE(offset + 8), 32, 'height counts color rows and mask rows');
	const pixels = offset + 40;
	assert.deepEqual([...ico.subarray(pixels, pixels + 4)], [0, 0, 255, 255], 'first stored pixel is bottom-left: red');
	const topLeft = pixels + 15 * 16 * 4;
	assert.deepEqual([...ico.subarray(topLeft, topLeft + 4)], [255, 0, 0, 255], 'last stored row starts with the blue pixel');
});

test('ico: rejects a file that is not an icon', () => {
	assert.throws(() => readIco(Buffer.from('BM000000')), /Not an \.ico/);
});

test('icns: chunks and total length round-trip', () => {
	const icns = encodeIcns([{ type: 'ic07', png: fakePng }, { type: 'ic10', png: fakePng }]);
	assert.equal(icns.readUInt32BE(4), icns.length);
	assert.deepEqual(readIcns(icns), [
		{ type: 'ic07', length: fakePng.length + 8, isPng: true },
		{ type: 'ic10', length: fakePng.length + 8, isPng: true },
	]);
	assert.throws(() => readIcns(Buffer.from('nope0000')), /Not an \.icns/);
});

test('bmp: 24-bit rows are padded to four bytes and stored bottom-up', () => {
	const bmp = encodeBmp(image(3), 3, 3, 24);
	assert.deepEqual(readBmp(bmp), { width: 3, height: 3, bitsPerPixel: 24 });
	assert.equal(bmp.length, 54 + 12 * 3, 'three 9-byte rows padded to 12');
	assert.equal(bmp.readUInt32LE(2), bmp.length);
	assert.deepEqual([...bmp.subarray(54, 57)], [0, 0, 255], 'bottom-left pixel: red as blue-green-red');
	const topLeft = 54 + 12 * 2;
	assert.deepEqual([...bmp.subarray(topLeft, topLeft + 3)], [255, 0, 0], 'top-left pixel: blue');
});

test('bmp: 32-bit keeps alpha', () => {
	const bmp = encodeBmp(image(2), 2, 2, 32);
	assert.deepEqual(readBmp(bmp), { width: 2, height: 2, bitsPerPixel: 32 });
	assert.equal(bmp.length, 54 + 16);
	assert.equal(bmp[54 + 3], 255);
});

test('xpm: transparent pixels become None and colors get a table entry each', () => {
	const rgba = image(2);
	rgba.set([0, 0, 0, 0], 4); // top-right fully transparent
	const text = encodeXpm(rgba, 2, 2, 'icon').toString('ascii');
	const info = readXpm(Buffer.from(text));
	assert.deepEqual(info, { width: 2, height: 2, colors: 3, codeLength: 1, rows: 2 });
	assert.match(text, /static char \* icon\[\] = \{/);
	assert.match(text, /c None/);
	assert.match(text, /c #0000FF/);
	assert.match(text, /c #FF0000/);
	assert.ok(text.trimEnd().endsWith('};'));
});

test('xpm: switches to two characters per pixel when there are many colors', () => {
	const size = 16;
	const rgba = Buffer.alloc(size * size * 4);
	for (let i = 0; i < size * size; i++) {
		rgba.set([(i % 16) * 17, Math.floor(i / 16) * 17, 0, 255], i * 4);
	}
	const info = readXpm(encodeXpm(rgba, size, size, 'many'));
	assert.equal(info.colors, 257);
	assert.equal(info.codeLength, 2);
	assert.equal(info.rows, size);
});

test('png: reads width and height, rejects other files', () => {
	assert.deepEqual(readPng(fakePng), { width: 256, height: 256 });
	assert.throws(() => readPng(Buffer.from('GIF89a0000000000000000000000')), /Not a \.png/);
});
