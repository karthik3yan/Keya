// Small, dependency-free writers and readers for the icon container formats
// the app build expects. Pixel input is always RGBA, 8 bits per channel, rows
// top to bottom.

/**
 * Windows .ico. Sizes below 256 are stored as classic 32-bit bitmaps (every
 * tool that embeds icons into an .exe understands them); 256 is stored as PNG.
 * @param {{ size: number, rgba: Buffer, png: Buffer }[]} images
 */
export function encodeIco(images) {
	const header = Buffer.alloc(6);
	header.writeUInt16LE(0, 0);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(images.length, 4);

	const payloads = images.map(image => image.size >= 256 ? image.png : icoBitmap(image.rgba, image.size));
	const entries = [];
	let offset = 6 + 16 * images.length;
	images.forEach((image, i) => {
		const entry = Buffer.alloc(16);
		entry.writeUInt8(image.size >= 256 ? 0 : image.size, 0);
		entry.writeUInt8(image.size >= 256 ? 0 : image.size, 1);
		entry.writeUInt8(0, 2);
		entry.writeUInt8(0, 3);
		entry.writeUInt16LE(1, 4);
		entry.writeUInt16LE(32, 6);
		entry.writeUInt32LE(payloads[i].length, 8);
		entry.writeUInt32LE(offset, 12);
		offset += payloads[i].length;
		entries.push(entry);
	});
	return Buffer.concat([header, ...entries, ...payloads]);
}

function icoBitmap(rgba, size) {
	const header = Buffer.alloc(40);
	header.writeUInt32LE(40, 0);
	header.writeInt32LE(size, 4);
	header.writeInt32LE(size * 2, 8); // color rows + mask rows
	header.writeUInt16LE(1, 12);
	header.writeUInt16LE(32, 14);
	header.writeUInt32LE(0, 16);
	const pixels = Buffer.alloc(size * size * 4);
	for (let y = 0; y < size; y++) {
		const src = (size - 1 - y) * size * 4; // bottom-up
		for (let x = 0; x < size; x++) {
			const s = src + x * 4;
			const d = (y * size + x) * 4;
			pixels[d] = rgba[s + 2];
			pixels[d + 1] = rgba[s + 1];
			pixels[d + 2] = rgba[s];
			pixels[d + 3] = rgba[s + 3];
		}
	}
	const maskRow = Math.ceil(size / 32) * 4;
	const mask = Buffer.alloc(maskRow * size); // all zero: the alpha channel decides
	header.writeUInt32LE(pixels.length + mask.length, 20);
	return Buffer.concat([header, pixels, mask]);
}

/** Reads the directory of an .ico file. */
export function readIco(buffer) {
	if (buffer.readUInt16LE(0) !== 0 || buffer.readUInt16LE(2) !== 1) {
		throw new Error('Not an .ico file');
	}
	const count = buffer.readUInt16LE(4);
	const images = [];
	for (let i = 0; i < count; i++) {
		const at = 6 + i * 16;
		const size = buffer.readUInt8(at) || 256;
		const length = buffer.readUInt32LE(at + 8);
		const offset = buffer.readUInt32LE(at + 12);
		const isPng = buffer.readUInt32BE(offset) === 0x89504E47;
		images.push({ size, bitsPerPixel: buffer.readUInt16LE(at + 6), length, offset, isPng });
	}
	return images;
}

/**
 * macOS .icns holding PNG images.
 * @param {{ type: string, png: Buffer }[]} images
 */
export function encodeIcns(images) {
	const chunks = images.map(image => {
		const head = Buffer.alloc(8);
		head.write(image.type, 0, 4, 'ascii');
		head.writeUInt32BE(image.png.length + 8, 4);
		return Buffer.concat([head, image.png]);
	});
	const body = Buffer.concat(chunks);
	const head = Buffer.alloc(8);
	head.write('icns', 0, 4, 'ascii');
	head.writeUInt32BE(body.length + 8, 4);
	return Buffer.concat([head, body]);
}

/** Reads the chunk list of an .icns file. */
export function readIcns(buffer) {
	if (buffer.toString('ascii', 0, 4) !== 'icns' || buffer.readUInt32BE(4) !== buffer.length) {
		throw new Error('Not an .icns file');
	}
	const chunks = [];
	let at = 8;
	while (at < buffer.length) {
		const type = buffer.toString('ascii', at, at + 4);
		const length = buffer.readUInt32BE(at + 4);
		chunks.push({ type, length, isPng: buffer.readUInt32BE(at + 8) === 0x89504E47 });
		at += length;
	}
	return chunks;
}

/** Uncompressed Windows .bmp, 24 or 32 bits per pixel, rows bottom-up. */
export function encodeBmp(rgba, width, height, bitsPerPixel = 24) {
	const bytes = bitsPerPixel / 8;
	const rowSize = Math.ceil((width * bytes) / 4) * 4;
	const pixels = Buffer.alloc(rowSize * height);
	for (let y = 0; y < height; y++) {
		const src = (height - 1 - y) * width * 4;
		for (let x = 0; x < width; x++) {
			const s = src + x * 4;
			const d = y * rowSize + x * bytes;
			pixels[d] = rgba[s + 2];
			pixels[d + 1] = rgba[s + 1];
			pixels[d + 2] = rgba[s];
			if (bytes === 4) {
				pixels[d + 3] = rgba[s + 3];
			}
		}
	}
	const header = Buffer.alloc(54);
	header.write('BM', 0, 2, 'ascii');
	header.writeUInt32LE(54 + pixels.length, 2);
	header.writeUInt32LE(54, 10);
	header.writeUInt32LE(40, 14);
	header.writeInt32LE(width, 18);
	header.writeInt32LE(height, 22);
	header.writeUInt16LE(1, 26);
	header.writeUInt16LE(bitsPerPixel, 28);
	header.writeUInt32LE(0, 30);
	header.writeUInt32LE(pixels.length, 34);
	header.writeInt32LE(2835, 38);
	header.writeInt32LE(2835, 42);
	return Buffer.concat([header, pixels]);
}

/** Reads the size of a .bmp file. */
export function readBmp(buffer) {
	if (buffer.toString('ascii', 0, 2) !== 'BM') {
		throw new Error('Not a .bmp file');
	}
	return { width: buffer.readInt32LE(18), height: Math.abs(buffer.readInt32LE(22)), bitsPerPixel: buffer.readUInt16LE(28) };
}

/** Reads the size of a .png file. */
export function readPng(buffer) {
	if (buffer.readUInt32BE(0) !== 0x89504E47) {
		throw new Error('Not a .png file');
	}
	return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

const XPM_CHARS = '.+@#$%&*=-;>,\')!~{]^/(_:<[}|1234567890abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ`';

/**
 * X PixMap text image. Colors are reduced to 4 bits per channel and pixels
 * that are less than half opaque become transparent, which keeps the color
 * table small. Semi-transparent edge pixels are blended onto the ink tile
 * color, the color they sit next to.
 */
export function encodeXpm(rgba, width, height, name) {
	const blend = [0x0B, 0x14, 0x1A];
	const table = new Map();
	const keys = new Array(width * height);
	for (let i = 0; i < width * height; i++) {
		const alpha = rgba[i * 4 + 3];
		if (alpha < 128) {
			keys[i] = 'None';
			continue;
		}
		let hex = '#';
		for (let c = 0; c < 3; c++) {
			const value = Math.round((rgba[i * 4 + c] * alpha + blend[c] * (255 - alpha)) / 255);
			const reduced = Math.round(value / 17) * 17;
			hex += reduced.toString(16).padStart(2, '0').toUpperCase();
		}
		keys[i] = hex;
		table.set(hex, 0);
	}
	const colors = ['None', ...table.keys()];
	const codeLength = colors.length <= XPM_CHARS.length ? 1 : 2;
	const codes = new Map();
	colors.forEach((color, index) => {
		if (color === 'None') {
			codes.set(color, ' '.repeat(codeLength));
		} else if (codeLength === 1) {
			codes.set(color, XPM_CHARS[index - 1]);
		} else {
			const n = index - 1;
			codes.set(color, XPM_CHARS[Math.floor(n / XPM_CHARS.length)] + XPM_CHARS[n % XPM_CHARS.length]);
		}
	});
	if (colors.length - 1 > XPM_CHARS.length * XPM_CHARS.length) {
		throw new Error('Too many colors for the XPM writer');
	}
	const lines = ['/* XPM */', `static char * ${name}[] = {`, `"${width} ${height} ${colors.length} ${codeLength}",`];
	for (const color of colors) {
		lines.push(`"${codes.get(color)}\tc ${color}",`);
	}
	for (let y = 0; y < height; y++) {
		let row = '';
		for (let x = 0; x < width; x++) {
			row += codes.get(keys[y * width + x]);
		}
		lines.push(`"${row}"${y === height - 1 ? '};' : ','}`);
	}
	return Buffer.from(lines.join('\n') + '\n', 'ascii');
}

/** Reads the header of an .xpm file. */
export function readXpm(buffer) {
	const text = buffer.toString('ascii');
	const match = /"(\d+) (\d+) (\d+) (\d+)"/.exec(text);
	if (!text.startsWith('/* XPM */') || !match) {
		throw new Error('Not an .xpm file');
	}
	const [width, height, colors, codeLength] = match.slice(1).map(Number);
	const rows = text.split('\n').filter(line => line.startsWith('"')).length - 1 - colors;
	return { width, height, colors, codeLength, rows };
}
