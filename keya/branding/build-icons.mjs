// Generates every Keya icon file from keya-icon.svg and keya-mark.svg.
//
//   node build-icons.mjs
//
// It overwrites the icon files the app build already expects, in place, so no
// build script has to change. The list is in `targets()` below.

import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { encodeIco, encodeIcns, encodeBmp, encodeXpm } from './lib/encoders.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(here, '..', '..');
const iconSvg = readFileSync(join(here, 'keya-icon.svg'), 'utf8');
const markSvg = readFileSync(join(here, 'keya-mark.svg'), 'utf8');

const INK = '#0B141A';

/** The mark in one flat color. */
function mark(fill, opacity = 1) {
	const group = '<g fill="#000000" opacity="1">';
	if (!markSvg.includes(group)) {
		throw new Error('keya-mark.svg: the group that carries color and opacity was not found');
	}
	return markSvg
		.replace(/<!--[\s\S]*?-->\s*/g, '')
		.replace(group, `<g fill="${fill}" opacity="${opacity}">`);
}

/** The app icon scaled down inside a transparent square (macOS wants a margin). */
function padded(scale) {
	const size = 1024 * scale;
	const offset = (1024 - size) / 2;
	const inner = iconSvg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
	return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024"><g transform="translate(${offset} ${offset}) scale(${scale})">${inner}</g></svg>`;
}

async function png(svg, width, height = width) {
	return sharp(Buffer.from(svg), { density: 384 })
		.resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
		.png({ compressionLevel: 9 })
		.toBuffer();
}

async function rgba(svg, width, height = width) {
	const { data } = await sharp(Buffer.from(svg), { density: 384 })
		.resize(width, height, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
		.ensureAlpha()
		.raw()
		.toBuffer({ resolveWithObject: true });
	return data;
}

/** An ink panel with the app icon centered on it, for the installer pages. */
async function panel(width, height, iconShare) {
	const iconSize = Math.round(Math.min(width, height) * iconShare);
	const icon = await png(iconSvg, iconSize);
	const { data } = await sharp({ create: { width, height, channels: 4, background: INK } })
		.composite([{ input: icon, gravity: 'centre' }])
		.raw()
		.toBuffer({ resolveWithObject: true });
	return data;
}

function bmpSize(file) {
	const b = readFileSync(file);
	return { width: b.readInt32LE(18), height: Math.abs(b.readInt32LE(22)), bitsPerPixel: b.readUInt16LE(28) };
}

async function ico(svg) {
	const sizes = [16, 20, 24, 32, 40, 48, 64, 256];
	const images = [];
	for (const size of sizes) {
		images.push({ size, rgba: await rgba(svg, size), png: await png(svg, size) });
	}
	return encodeIco(images);
}

export async function targets() {
	const r = (...parts) => join(repoRoot, ...parts);
	const out = [];

	// Windows: app icon, Start-menu tiles
	out.push([r('resources', 'win32', 'code.ico'), await ico(iconSvg)]);
	out.push([r('resources', 'win32', 'sessions.ico'), await ico(iconSvg)]);
	out.push([r('resources', 'win32', 'code_70x70.png'), await png(iconSvg, 70)]);
	out.push([r('resources', 'win32', 'code_150x150.png'), await png(iconSvg, 150)]);

	// Windows installer pages: keep each file's existing size and depth
	for (const scale of [100, 125, 150, 175, 200, 225, 250]) {
		for (const [kind, share] of [['big', 0.62], ['small', 0.86]]) {
			const file = r('resources', 'win32', `inno-${kind}-${scale}.bmp`);
			const { width, height, bitsPerPixel } = bmpSize(file);
			out.push([file, encodeBmp(await panel(width, height, share), width, height, bitsPerPixel)]);
		}
	}

	// macOS
	const macSvg = padded(0.82);
	const icnsImages = [];
	for (const [type, size] of [['ic11', 32], ['ic12', 64], ['ic07', 128], ['ic13', 256], ['ic08', 256], ['ic14', 512], ['ic09', 512], ['ic10', 1024]]) {
		icnsImages.push({ type, png: await png(macSvg, size) });
	}
	out.push([r('resources', 'darwin', 'code.icns'), encodeIcns(icnsImages)]);

	// Linux
	out.push([r('resources', 'linux', 'code.png'), await png(iconSvg, 1024)]);
	out.push([r('resources', 'linux', 'rpm', 'code.xpm'), encodeXpm(await rgba(iconSvg, 256), 256, 256, 'code_xpm')]);

	// Server and web
	out.push([r('resources', 'server', 'code-192.png'), await png(iconSvg, 192)]);
	out.push([r('resources', 'server', 'code-512.png'), await png(iconSvg, 512)]);
	out.push([r('resources', 'server', 'favicon.ico'), await ico(iconSvg)]);

	// Inside the app: title bar and welcome logo, empty-editor watermark
	const media = ['src', 'vs', 'workbench', 'browser'];
	out.push([r(...media, 'media', 'code-icon.svg'), Buffer.from(iconSvg)]);
	const watermark = ['parts', 'editor', 'media'];
	out.push([r(...media, ...watermark, 'letterpress-dark.svg'), Buffer.from(mark('#FFFFFF', 0.1))]);
	out.push([r(...media, ...watermark, 'letterpress-light.svg'), Buffer.from(mark('#000000', 0.08))]);
	out.push([r(...media, ...watermark, 'letterpress-hcDark.svg'), Buffer.from(mark('#3C3C3C'))]);
	out.push([r(...media, ...watermark, 'letterpress-hcLight.svg'), Buffer.from(mark('#D9D9D9'))]);

	// Kept beside the source for docs and previews
	out.push([join(here, 'preview', 'keya-icon-512.png'), await png(iconSvg, 512)]);
	out.push([join(here, 'preview', 'keya-icon-32.png'), await png(iconSvg, 32)]);
	out.push([join(here, 'preview', 'keya-icon-16.png'), await png(iconSvg, 16)]);

	return out;
}

async function main() {
	const { mkdirSync } = await import('node:fs');
	for (const [file, data] of await targets()) {
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, data);
		console.log(`${String(data.length).padStart(8)}  ${file.slice(repoRoot.length + 1)}`);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	await main();
}
