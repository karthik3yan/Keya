import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot, palettes, outputs, generate, syncStartupColors, startupColorsFile, workbenchColors } from '../build-themes.mjs';

function luminance(hex) {
	const channel = i => {
		const v = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255;
		return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
	};
	return 0.2126 * channel(0) + 0.7152 * channel(1) + 0.0722 * channel(2);
}

/** WCAG contrast ratio of two opaque #RRGGBB colors. */
export function contrast(a, b) {
	const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
	return (hi + 0.05) / (lo + 0.05);
}

const normalize = text => text.replace(/\r\n/g, '\n');

test('contrast helper: black on white is 21, same color is 1', () => {
	assert.equal(Math.round(contrast('#000000', '#FFFFFF')), 21);
	assert.equal(contrast('#3EC28F', '#3EC28F'), 1);
});

test('theme files and startup colors on disk match the palettes', () => {
	for (const [file, text] of generate()) {
		assert.equal(normalize(readFileSync(file, 'utf8')), normalize(text), `${file} is out of date: run "node build-themes.mjs"`);
	}
});

for (const [key, out] of Object.entries(outputs)) {
	const p = palettes[key];
	const theme = JSON.parse(readFileSync(out.file, 'utf8'));

	test(`${out.name}: file is a well-formed ${p.type} theme`, () => {
		assert.equal(theme.name, out.name);
		assert.equal(theme.type, p.type);
		assert.ok(Object.keys(theme.colors).length > 200);
		for (const [name, value] of Object.entries(theme.colors)) {
			assert.match(value, /^#[0-9A-F]{6}([0-9A-F]{2})?$/, `${name} = ${value}`);
		}
		assert.ok(theme.tokenColors.length >= 25);
		for (const rule of theme.tokenColors) {
			assert.ok(rule.name && rule.scope.length > 0, 'each syntax rule has a name and scopes');
			assert.match(rule.settings.foreground, /^#[0-9A-F]{6}$/);
		}
	});

	test(`${out.name}: text meets 4.5:1 on every surface it sits on`, () => {
		const surfaces = { chrome: p.chrome, editor: p.editor, raised: p.raised };
		for (const [surfaceName, surface] of Object.entries(surfaces)) {
			for (const role of ['text', 'textBright', 'textMuted', 'textSubtle', 'link', 'error', 'warning', 'info', 'success']) {
				const ratio = contrast(p[role], surface);
				assert.ok(ratio >= 4.5, `${role} ${p[role]} on ${surfaceName} ${surface} is ${ratio.toFixed(2)}:1`);
			}
		}
		for (const role of ['text', 'textBright', 'textMuted']) {
			for (const surfaceName of ['hover', 'selected']) {
				const ratio = contrast(p[role], p[surfaceName]);
				assert.ok(ratio >= 4.5, `${role} on ${surfaceName} is ${ratio.toFixed(2)}:1`);
			}
		}
	});

	test(`${out.name}: button text meets 4.5:1 on the accent, in rest and hover`, () => {
		assert.ok(contrast(p.onAccent, p.accent) >= 4.5, `rest ${contrast(p.onAccent, p.accent).toFixed(2)}:1`);
		assert.ok(contrast(p.onAccent, p.accentHover) >= 4.5, `hover ${contrast(p.onAccent, p.accentHover).toFixed(2)}:1`);
	});

	test(`${out.name}: the accent is visible against every surface (3:1 for focus rings)`, () => {
		for (const surfaceName of ['chrome', 'editor', 'raised']) {
			const ratio = contrast(p.accent, p[surfaceName]);
			assert.ok(ratio >= 3, `accent on ${surfaceName} is ${ratio.toFixed(2)}:1`);
		}
	});

	test(`${out.name}: every syntax color meets 4.5:1 on the editor`, () => {
		for (const rule of theme.tokenColors) {
			const ratio = contrast(rule.settings.foreground, p.editor);
			assert.ok(ratio >= 4.5, `${rule.name} ${rule.settings.foreground} is ${ratio.toFixed(2)}:1`);
		}
	});

	test(`${out.name}: status-bar warning and error states keep white text readable`, () => {
		for (const state of ['error', 'warning']) {
			const background = theme.colors[`statusBarItem.${state}Background`];
			const ratio = contrast(theme.colors[`statusBarItem.${state}Foreground`], background);
			assert.ok(ratio >= 4.5, `${state} is ${ratio.toFixed(2)}:1`);
		}
	});

	test(`${out.name}: terminal colors are readable on the terminal background`, () => {
		for (const [name, color] of Object.entries(p.ansi)) {
			if (name === 'black' || (p.type === 'light' && name === 'white')) {
				continue; // meant to match the background end of the scale
			}
			const ratio = contrast(color, p.chrome);
			assert.ok(ratio >= 3, `${name} ${color} is ${ratio.toFixed(2)}:1`);
		}
	});
}

test('dark and light are different palettes, not one inverted by accident', () => {
	assert.ok(luminance(palettes.dark.editor) < 0.05);
	assert.ok(luminance(palettes.light.editor) > 0.85);
	assert.deepEqual(Object.keys(workbenchColors(palettes.dark)), Object.keys(workbenchColors(palettes.light)), 'both themes define the same color keys');
});

test('the app defaults to the Keya themes and the module contributes exactly those ids', () => {
	const source = readFileSync(startupColorsFile, 'utf8');
	assert.match(source, /COLOR_THEME_DARK = 'Keya Dark';/);
	assert.match(source, /COLOR_THEME_LIGHT = 'Keya Light';/);
	const manifest = JSON.parse(readFileSync(join(repoRoot, 'extensions', 'theme-keya', 'package.json'), 'utf8'));
	assert.deepEqual(manifest.contributes.themes.map(t => [t.id, t.uiTheme]), [['Keya Dark', 'vs-dark'], ['Keya Light', 'vs']]);
	for (const theme of manifest.contributes.themes) {
		assert.doesNotThrow(() => readFileSync(join(repoRoot, 'extensions', 'theme-keya', theme.path)), theme.path);
	}
	const strings = JSON.parse(readFileSync(join(repoRoot, 'extensions', 'theme-keya', 'package.nls.json'), 'utf8'));
	for (const value of JSON.stringify(manifest).match(/%[^%"]+%/g)) {
		assert.ok(strings[value.slice(1, -1)], `${value} has no text`);
	}
});

test('upstream AI features are off by default', () => {
	const manifest = JSON.parse(readFileSync(join(repoRoot, 'extensions', 'theme-keya', 'package.json'), 'utf8'));
	assert.equal(manifest.contributes.configurationDefaults['chat.disableAIFeatures'], true);
});

test('syncStartupColors: replaces values, keeps keys, order, commas and other code', () => {
	const source = [
		'const before = 1;',
		'export const TABLE = {',
		'\t\'a.b\': \'#111111\',',
		'\t\'c\': \'#222\'',
		'};',
		'export const OTHER = {',
		'\t\'a.b\': \'#333333\'',
		'};',
	].join('\n');
	const result = syncStartupColors(source, 'TABLE', { 'a.b': '#AAAAAA', 'c': '#BBBBBB', 'unused': '#CCCCCC' });
	assert.equal(result, source.replace('#111111', '#AAAAAA').replace('#222', '#BBBBBB'));
});

test('syncStartupColors: keeps Windows line endings', () => {
	const source = 'export const TABLE = {\r\n\t\'a\': \'#111111\',\r\n\t\'b\': \'#222222\'\r\n};\r\n';
	const result = syncStartupColors(source, 'TABLE', { a: '#AAAAAA', b: '#BBBBBB' });
	assert.equal(result, 'export const TABLE = {\r\n\t\'a\': \'#AAAAAA\',\r\n\t\'b\': \'#BBBBBB\'\r\n};\r\n');
});

test('syncStartupColors: names the keys a theme is missing, so a new upstream key cannot slip through', () => {
	const source = 'export const TABLE = {\n\t\'a\': \'#111111\',\n\t\'new.key\': \'#222222\'\n};\n';
	assert.throws(() => syncStartupColors(source, 'TABLE', { a: '#AAAAAA' }), /TABLE: the theme does not define new\.key/);
	assert.throws(() => syncStartupColors(source, 'MISSING', {}), /Table MISSING not found/);
});
