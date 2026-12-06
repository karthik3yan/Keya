// Builds the Keya Dark and Keya Light themes from the two palettes below.
//
//   node build-themes.mjs          write the theme files and sync the startup colors
//   node build-themes.mjs --check  fail if any generated file is out of date
//
// Outputs:
//   extensions/theme-keya/themes/keya-dark-color-theme.json
//   extensions/theme-keya/themes/keya-light-color-theme.json
//   src/vs/workbench/services/themes/common/workbenchThemeService.ts
//     (only the values inside the two *_INITIAL_COLORS tables: the colors the
//     window paints before the theme itself has loaded)
//
// The palettes are original to Keya. Change a palette value here, run the
// script, and every surface follows.

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const repoRoot = join(here, '..', '..');

export const palettes = {
	dark: {
		type: 'dark',
		// surfaces, back to front
		chrome: '#0B141A',      // title bar, activity bar, side bar, panel, status bar
		editor: '#0F1A21',      // editor and active tab
		raised: '#15232C',      // inputs, dropdowns, widgets, menus
		hover: '#1C2E39',
		selected: '#24404C',
		border: '#1F303B',
		borderStrong: '#2C4350',
		// text
		text: '#D5DEE2',
		textBright: '#F2F6F7',
		textMuted: '#9DB0B9',
		textSubtle: '#7B919C',
		// kewra green accent
		accent: '#3EC28F',
		accentHover: '#35AD7F',
		onAccent: '#06231A',
		link: '#5CCFA3',
		// status
		error: '#F2707A',
		warning: '#E5B454',
		info: '#5BB8E8',
		success: '#3EC28F',
		added: '#3FB97C',
		modified: '#5BB8E8',
		deleted: '#F2707A',
		// syntax
		synComment: '#7A929D',
		synKeyword: '#7FB6F0',
		synString: '#E3C987',
		synNumber: '#F0A07A',
		synFunction: '#5FD3B0',
		synType: '#B5A8F0',
		synProperty: '#C5D3D9',
		synOperator: '#9FB4BD',
		synRegexp: '#E58FB1',
		synInvalid: '#F2707A',
		// terminal
		ansi: {
			black: '#15232C', red: '#F2707A', green: '#3EC28F', yellow: '#E5B454',
			blue: '#7FB6F0', magenta: '#B5A8F0', cyan: '#5FD3D3', white: '#D5DEE2',
			brightBlack: '#6B818C', brightRed: '#FF8F97', brightGreen: '#6BDDAE', brightYellow: '#F2CB7E',
			brightBlue: '#A3CDF7', brightMagenta: '#CDC3F7', brightCyan: '#8BE6E6', brightWhite: '#F2F6F7',
		},
	},
	light: {
		type: 'light',
		chrome: '#F4F0E7',
		editor: '#FCFAF5',
		raised: '#FFFFFF',
		hover: '#EBE6DA',
		selected: '#DDE9E1',
		border: '#E0DACB',
		borderStrong: '#CFC8B6',
		text: '#1E2B33',
		textBright: '#0C161C',
		textMuted: '#46545C',
		textSubtle: '#5F6C74',
		accent: '#17795A',
		accentHover: '#126649',
		onAccent: '#FFFFFF',
		link: '#136A4E',
		error: '#C2333F',
		warning: '#8F5F00',
		info: '#1D6FA8',
		success: '#17795A',
		added: '#18754F',
		modified: '#1D6FA8',
		deleted: '#C2333F',
		synComment: '#5F6C74',
		synKeyword: '#2A62B8',
		synString: '#8A5A00',
		synNumber: '#B5471F',
		synFunction: '#0E7C66',
		synType: '#6B4FBB',
		synProperty: '#33434C',
		synOperator: '#52616A',
		synRegexp: '#B03A73',
		synInvalid: '#C2333F',
		ansi: {
			black: '#1E2B33', red: '#C2333F', green: '#17795A', yellow: '#8F5F00',
			blue: '#2A62B8', magenta: '#6B4FBB', cyan: '#0E7C8C', white: '#B9B3A4',
			brightBlack: '#6F7C84', brightRed: '#D94A56', brightGreen: '#1F8A5F', brightYellow: '#A87400',
			brightBlue: '#3D78D1', brightMagenta: '#8166D1', brightCyan: '#1593A6', brightWhite: '#52616A',
		},
	},
};

/** Adds an alpha channel (0..1) to a #RRGGBB color. */
function a(hex, alpha) {
	return hex + Math.round(alpha * 255).toString(16).padStart(2, '0').toUpperCase();
}

export function workbenchColors(p) {
	const dark = p.type === 'dark';
	return {
		// base
		'foreground': p.text,
		'disabledForeground': a(p.text, 0.45),
		'descriptionForeground': p.textMuted,
		'errorForeground': p.error,
		'focusBorder': p.accent,
		'icon.foreground': p.text,
		'selection.background': a(p.accent, 0.35),
		'widget.border': p.border,
		'widget.shadow': a('#000000', dark ? 0.45 : 0.16),
		'sash.hoverBorder': p.accent,

		// text
		'textLink.foreground': p.link,
		'textLink.activeForeground': p.link,
		'textBlockQuote.background': p.raised,
		'textBlockQuote.border': p.borderStrong,
		'textCodeBlock.background': p.raised,
		'textPreformat.background': p.hover,
		'textPreformat.foreground': p.text,
		'textSeparator.foreground': p.border,

		// buttons and controls
		'button.background': p.accent,
		'button.foreground': p.onAccent,
		'button.hoverBackground': p.accentHover,
		'button.border': a(p.text, 0.08),
		'button.secondaryBackground': p.hover,
		'button.secondaryForeground': p.text,
		'button.secondaryHoverBackground': p.selected,
		'checkbox.background': p.raised,
		'checkbox.border': p.borderStrong,
		'checkbox.foreground': p.text,
		'dropdown.background': p.raised,
		'dropdown.border': p.borderStrong,
		'dropdown.foreground': p.text,
		'dropdown.listBackground': p.raised,
		'input.background': p.raised,
		'input.border': p.borderStrong,
		'input.foreground': p.text,
		'input.placeholderForeground': p.textSubtle,
		'inputOption.activeBackground': a(p.accent, 0.28),
		'inputOption.activeBorder': p.accent,
		'inputOption.activeForeground': p.textBright,
		'inputValidation.errorBackground': dark ? '#3A1A20' : '#FBE6E8',
		'inputValidation.errorBorder': p.error,
		'inputValidation.warningBackground': dark ? '#3A2E14' : '#FBF1D9',
		'inputValidation.warningBorder': p.warning,
		'inputValidation.infoBackground': dark ? '#132C3B' : '#E2F0FA',
		'inputValidation.infoBorder': p.info,
		'keybindingLabel.foreground': p.text,
		'keybindingLabel.background': a(p.text, 0.08),
		'keybindingLabel.border': p.borderStrong,
		'keybindingLabel.bottomBorder': p.borderStrong,
		'badge.background': p.selected,
		'badge.foreground': p.textBright,
		'progressBar.background': p.accent,
		'scrollbar.shadow': a('#000000', dark ? 0.4 : 0.12),
		'scrollbarSlider.background': a(p.textSubtle, 0.3),
		'scrollbarSlider.hoverBackground': a(p.textSubtle, 0.5),
		'scrollbarSlider.activeBackground': a(p.textSubtle, 0.65),
		'actionBar.toggledBackground': p.selected,
		'toolbar.hoverBackground': a(p.text, 0.1),

		// lists and trees
		'list.activeSelectionBackground': p.selected,
		'list.activeSelectionForeground': p.textBright,
		'list.activeSelectionIconForeground': p.textBright,
		'list.inactiveSelectionBackground': p.hover,
		'list.inactiveSelectionForeground': p.text,
		'list.hoverBackground': p.hover,
		'list.focusOutline': p.accent,
		'list.focusAndSelectionOutline': p.accent,
		'list.dropBackground': a(p.accent, 0.2),
		'list.highlightForeground': p.link,
		'list.errorForeground': p.error,
		'list.warningForeground': p.warning,
		'tree.indentGuidesStroke': p.borderStrong,
		'pickerGroup.border': p.border,
		'pickerGroup.foreground': p.textMuted,
		'quickInput.background': p.raised,
		'quickInput.foreground': p.text,
		'quickInputList.focusBackground': p.selected,
		'quickInputList.focusForeground': p.textBright,

		// menus
		'menu.background': p.raised,
		'menu.foreground': p.text,
		'menu.border': p.borderStrong,
		'menu.selectionBackground': p.selected,
		'menu.selectionForeground': p.textBright,
		'menu.separatorBackground': p.border,
		'menubar.selectionBackground': p.hover,
		'menubar.selectionForeground': p.textBright,

		// window chrome
		'titleBar.activeBackground': p.chrome,
		'titleBar.activeForeground': p.text,
		'titleBar.inactiveBackground': p.chrome,
		'titleBar.inactiveForeground': p.textMuted,
		'titleBar.border': p.border,
		'activityBar.background': p.chrome,
		'activityBar.foreground': p.textBright,
		'activityBar.inactiveForeground': p.textMuted,
		'activityBar.border': p.border,
		'activityBar.activeBorder': p.accent,
		'activityBarBadge.background': p.accent,
		'activityBarBadge.foreground': p.onAccent,
		'activityBarTop.foreground': p.textBright,
		'activityBarTop.inactiveForeground': p.textMuted,
		'activityBarTop.activeBorder': p.accent,
		'sideBar.background': p.chrome,
		'sideBar.foreground': p.text,
		'sideBar.border': p.border,
		'sideBarTitle.foreground': p.text,
		'sideBarSectionHeader.background': p.chrome,
		'sideBarSectionHeader.foreground': p.text,
		'sideBarSectionHeader.border': p.border,
		'panel.background': p.chrome,
		'panel.border': p.border,
		'panelInput.border': p.borderStrong,
		'panelTitle.activeBorder': p.accent,
		'panelTitle.activeForeground': p.textBright,
		'panelTitle.inactiveForeground': p.textMuted,
		'statusBar.background': p.chrome,
		'statusBar.foreground': p.textMuted,
		'statusBar.border': p.border,
		'statusBar.focusBorder': p.accent,
		'statusBar.noFolderBackground': p.chrome,
		'statusBar.debuggingBackground': p.warning,
		'statusBar.debuggingForeground': dark ? '#201400' : '#FFFFFF',
		'statusBarItem.focusBorder': p.accent,
		'statusBarItem.hoverBackground': a(p.text, 0.1),
		'statusBarItem.compactHoverBackground': a(p.text, 0.16),
		'statusBarItem.prominentBackground': a(p.textSubtle, 0.35),
		'statusBarItem.remoteBackground': p.accent,
		'statusBarItem.remoteForeground': p.onAccent,
		'statusBarItem.errorBackground': dark ? '#B3323D' : '#C2333F',
		'statusBarItem.errorForeground': '#FFFFFF',
		'statusBarItem.warningBackground': dark ? '#8A6410' : '#8F5F00',
		'statusBarItem.warningForeground': '#FFFFFF',

		// editor groups and tabs
		'editorGroup.border': p.border,
		'editorGroupHeader.tabsBackground': p.chrome,
		'editorGroupHeader.tabsBorder': p.border,
		'tab.activeBackground': p.editor,
		'tab.activeForeground': p.textBright,
		'tab.activeBorder': p.editor,
		'tab.activeBorderTop': p.accent,
		'tab.inactiveBackground': p.chrome,
		'tab.inactiveForeground': p.textMuted,
		'tab.border': p.border,
		'tab.hoverBackground': p.editor,
		'tab.lastPinnedBorder': p.borderStrong,
		'tab.selectedBackground': p.hover,
		'tab.selectedForeground': p.textBright,
		'tab.selectedBorderTop': a(p.accent, 0.6),
		'tab.unfocusedActiveBorder': p.editor,
		'tab.unfocusedActiveBorderTop': p.border,
		'tab.unfocusedHoverBackground': p.editor,
		'breadcrumb.foreground': p.textMuted,
		'breadcrumb.focusForeground': p.textBright,
		'breadcrumb.activeSelectionForeground': p.textBright,

		// editor
		'editor.background': p.editor,
		'editor.foreground': p.text,
		'editorCursor.foreground': p.accent,
		'editor.selectionBackground': a(p.accent, dark ? 0.3 : 0.25),
		'editor.inactiveSelectionBackground': a(p.accent, 0.15),
		'editor.selectionHighlightBackground': a(p.accent, 0.15),
		'editor.wordHighlightBackground': a(p.info, 0.18),
		'editor.wordHighlightStrongBackground': a(p.info, 0.3),
		'editor.findMatchBackground': a(p.warning, 0.55),
		'editor.findMatchHighlightBackground': a(p.warning, 0.28),
		'editor.lineHighlightBackground': a(p.text, 0.04),
		'editor.lineHighlightBorder': '#00000000',
		'editorLineNumber.foreground': p.textSubtle,
		'editorLineNumber.activeForeground': p.text,
		'editorIndentGuide.background1': p.border,
		'editorIndentGuide.activeBackground1': p.borderStrong,
		'editorWhitespace.foreground': a(p.textSubtle, 0.5),
		'editorRuler.foreground': p.border,
		'editorBracketMatch.background': a(p.accent, 0.2),
		'editorBracketMatch.border': a(p.accent, 0.7),
		'editorBracketHighlight.foreground1': p.synKeyword,
		'editorBracketHighlight.foreground2': p.synString,
		'editorBracketHighlight.foreground3': p.synType,
		'editorError.foreground': p.error,
		'editorWarning.foreground': p.warning,
		'editorInfo.foreground': p.info,
		'editorGutter.addedBackground': p.added,
		'editorGutter.modifiedBackground': p.modified,
		'editorGutter.deletedBackground': p.deleted,
		'editorOverviewRuler.border': p.border,
		'editorWidget.background': p.raised,
		'editorWidget.border': p.borderStrong,
		'editorSuggestWidget.background': p.raised,
		'editorSuggestWidget.border': p.borderStrong,
		'editorSuggestWidget.selectedBackground': p.selected,
		'editorSuggestWidget.highlightForeground': p.link,
		'editorHoverWidget.background': p.raised,
		'editorHoverWidget.border': p.borderStrong,
		'editorStickyScroll.background': p.editor,
		'editorStickyScrollHover.background': p.hover,
		'minimap.background': p.editor,
		'peekView.border': p.accent,
		'peekViewEditor.background': p.raised,
		'peekViewEditor.matchHighlightBackground': a(p.warning, 0.4),
		'peekViewResult.background': p.chrome,
		'peekViewResult.matchHighlightBackground': a(p.warning, 0.4),
		'peekViewTitle.background': p.chrome,

		// diffs
		'diffEditor.insertedTextBackground': a(p.added, 0.22),
		'diffEditor.removedTextBackground': a(p.deleted, 0.22),
		'diffEditor.insertedLineBackground': a(p.added, 0.12),
		'diffEditor.removedLineBackground': a(p.deleted, 0.12),
		'diffEditor.unchangedRegionBackground': p.chrome,
		'gitDecoration.addedResourceForeground': p.added,
		'gitDecoration.modifiedResourceForeground': p.modified,
		'gitDecoration.deletedResourceForeground': p.deleted,
		'gitDecoration.untrackedResourceForeground': p.added,
		'gitDecoration.ignoredResourceForeground': p.textSubtle,
		'gitDecoration.conflictingResourceForeground': p.warning,

		// notifications
		'notificationCenterHeader.background': p.raised,
		'notificationCenterHeader.foreground': p.text,
		'notifications.background': p.raised,
		'notifications.foreground': p.text,
		'notifications.border': p.border,
		'notificationsErrorIcon.foreground': p.error,
		'notificationsWarningIcon.foreground': p.warning,
		'notificationsInfoIcon.foreground': p.info,

		// terminal
		'terminal.background': p.chrome,
		'terminal.foreground': p.text,
		'terminal.inactiveSelectionBackground': a(p.accent, 0.15),
		'terminal.selectionBackground': a(p.accent, 0.3),
		'terminal.tab.activeBorder': p.accent,
		'terminalCursor.foreground': p.accent,
		'terminal.ansiBlack': p.ansi.black,
		'terminal.ansiRed': p.ansi.red,
		'terminal.ansiGreen': p.ansi.green,
		'terminal.ansiYellow': p.ansi.yellow,
		'terminal.ansiBlue': p.ansi.blue,
		'terminal.ansiMagenta': p.ansi.magenta,
		'terminal.ansiCyan': p.ansi.cyan,
		'terminal.ansiWhite': p.ansi.white,
		'terminal.ansiBrightBlack': p.ansi.brightBlack,
		'terminal.ansiBrightRed': p.ansi.brightRed,
		'terminal.ansiBrightGreen': p.ansi.brightGreen,
		'terminal.ansiBrightYellow': p.ansi.brightYellow,
		'terminal.ansiBrightBlue': p.ansi.brightBlue,
		'terminal.ansiBrightMagenta': p.ansi.brightMagenta,
		'terminal.ansiBrightCyan': p.ansi.brightCyan,
		'terminal.ansiBrightWhite': p.ansi.brightWhite,

		// settings, welcome, misc
		'settings.headerForeground': p.textBright,
		'settings.modifiedItemIndicator': p.accent,
		'settings.dropdownBackground': p.raised,
		'settings.dropdownBorder': p.borderStrong,
		'settings.textInputBorder': p.borderStrong,
		'settings.numberInputBorder': p.borderStrong,
		'searchEditor.textInputBorder': p.borderStrong,
		'welcomePage.tileBackground': p.raised,
		'welcomePage.progress.foreground': p.accent,
		'debugToolBar.background': p.raised,
		'ports.iconRunningProcessForeground': p.success,
		'notebook.cellBorderColor': p.border,
		'notebook.selectedCellBackground': a(p.accent, 0.12),
		'chat.slashCommandBackground': a(p.accent, 0.22),
		'chat.slashCommandForeground': p.link,
		'chat.editedFileForeground': p.warning,
		'charts.foreground': p.text,
		'charts.lines': a(p.text, 0.5),
		'charts.red': p.error,
		'charts.blue': p.info,
		'charts.yellow': p.warning,
		'charts.orange': p.synNumber,
		'charts.green': p.success,
		'charts.purple': p.synType,
	};
}

export function tokenColors(p) {
	const rule = (name, scope, foreground, fontStyle) => ({
		name,
		scope,
		settings: fontStyle ? { foreground, fontStyle } : { foreground },
	});
	return [
		rule('Comments', ['comment', 'punctuation.definition.comment', 'string.comment'], p.synComment, 'italic'),
		rule('Keywords', ['keyword', 'storage', 'storage.type', 'storage.modifier', 'keyword.control', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.other'], p.synKeyword),
		rule('Operators and punctuation', ['keyword.operator', 'punctuation', 'meta.brace', 'punctuation.separator', 'punctuation.terminator'], p.synOperator),
		rule('Strings', ['string', 'string.quoted', 'string.template', 'punctuation.definition.string', 'markup.inline.raw'], p.synString),
		rule('String escapes and placeholders', ['constant.character.escape', 'constant.other.placeholder', 'punctuation.definition.template-expression'], p.synRegexp),
		rule('Regular expressions', ['string.regexp', 'constant.regexp'], p.synRegexp),
		rule('Numbers and constants', ['constant.numeric', 'constant.language', 'constant.character', 'constant.other', 'support.constant', 'variable.other.constant', 'variable.other.enummember'], p.synNumber),
		rule('Functions', ['entity.name.function', 'support.function', 'meta.function-call.generic', 'variable.function'], p.synFunction),
		rule('Types and classes', ['entity.name.type', 'entity.name.class', 'entity.name.namespace', 'entity.other.inherited-class', 'support.type', 'support.class', 'storage.type.primitive', 'keyword.type'], p.synType),
		rule('Variables', ['variable', 'variable.other.readwrite', 'meta.definition.variable'], p.text),
		rule('Parameters', ['variable.parameter'], p.synProperty, 'italic'),
		rule('Language variables', ['variable.language'], p.synKeyword, 'italic'),
		rule('Properties', ['variable.other.property', 'variable.other.object.property', 'meta.object-literal.key', 'support.type.property-name', 'entity.name.tag.yaml'], p.synProperty),
		rule('Tags', ['entity.name.tag', 'punctuation.definition.tag'], p.synKeyword),
		rule('Attributes', ['entity.other.attribute-name'], p.synFunction),
		rule('CSS selectors', ['entity.other.attribute-name.class.css', 'entity.other.attribute-name.id.css', 'entity.other.attribute-name.pseudo-class.css', 'entity.other.attribute-name.pseudo-element.css'], p.synType),
		rule('CSS values and units', ['support.constant.property-value', 'keyword.other.unit', 'constant.other.color'], p.synNumber),
		rule('Decorators and annotations', ['meta.decorator', 'punctuation.decorator', 'entity.name.function.decorator', 'storage.type.annotation'], p.synType, 'italic'),
		rule('Markdown headings', ['markup.heading', 'entity.name.section', 'punctuation.definition.heading'], p.synKeyword, 'bold'),
		rule('Markdown bold', ['markup.bold'], p.synNumber, 'bold'),
		rule('Markdown italic', ['markup.italic'], p.synType, 'italic'),
		rule('Markdown links', ['markup.underline.link', 'string.other.link', 'meta.link'], p.link),
		rule('Markdown quotes', ['markup.quote'], p.synComment, 'italic'),
		rule('Markdown lists', ['punctuation.definition.list.begin.markdown'], p.synFunction),
		rule('Inserted', ['markup.inserted', 'meta.diff.header.to-file', 'punctuation.definition.inserted'], p.added),
		rule('Deleted', ['markup.deleted', 'meta.diff.header.from-file', 'punctuation.definition.deleted'], p.deleted),
		rule('Changed', ['markup.changed', 'meta.diff.range', 'meta.diff.header'], p.modified),
		rule('Invalid', ['invalid', 'invalid.illegal'], p.synInvalid),
		rule('Deprecated', ['invalid.deprecated'], p.synComment, 'strikethrough'),
	];
}

export function buildTheme(name, p) {
	return {
		$schema: 'vscode://schemas/color-theme',
		name,
		type: p.type,
		semanticHighlighting: true,
		colors: workbenchColors(p),
		tokenColors: tokenColors(p),
		semanticTokenColors: {
			'namespace': p.synType,
			'type': p.synType,
			'class': p.synType,
			'interface': p.synType,
			'enum': p.synType,
			'typeParameter': p.synType,
			'function': p.synFunction,
			'method': p.synFunction,
			'macro': p.synFunction,
			'decorator': p.synType,
			'parameter': { foreground: p.synProperty, italic: true },
			'property': p.synProperty,
			'enumMember': p.synNumber,
			'variable.readonly': p.synNumber,
			'variable.defaultLibrary': p.synKeyword,
		},
	};
}

export const outputs = {
	dark: {
		name: 'Keya Dark',
		file: join(repoRoot, 'extensions', 'theme-keya', 'themes', 'keya-dark-color-theme.json'),
		table: 'COLOR_THEME_DARK_INITIAL_COLORS',
	},
	light: {
		name: 'Keya Light',
		file: join(repoRoot, 'extensions', 'theme-keya', 'themes', 'keya-light-color-theme.json'),
		table: 'COLOR_THEME_LIGHT_INITIAL_COLORS',
	},
};

export const startupColorsFile = join(repoRoot, 'src', 'vs', 'workbench', 'services', 'themes', 'common', 'workbenchThemeService.ts');

/**
 * Rewrites the values (never the keys) of one `export const NAME = { ... };`
 * color table so they match the theme. Throws if the theme lacks a key the
 * table has, so a new upstream key cannot be missed after a merge.
 */
export function syncStartupColors(source, tableName, colors) {
	const start = source.indexOf(`export const ${tableName} = {`);
	if (start === -1) {
		throw new Error(`Table ${tableName} not found`);
	}
	const end = source.indexOf('};', start);
	const body = source.slice(start, end);
	const missing = [];
	const next = body.replace(/^(\s*)'([^']+)': '([^']*)'(,?)(\r?)$/gm, (line, indent, key, _value, comma, cr) => {
		if (!(key in colors)) {
			missing.push(key);
			return line;
		}
		return `${indent}'${key}': '${colors[key]}'${comma}${cr}`;
	});
	if (missing.length) {
		throw new Error(`${tableName}: the theme does not define ${missing.join(', ')}`);
	}
	return source.slice(0, start) + next + source.slice(end);
}

export function generate() {
	const files = new Map();
	let startup = readFileSync(startupColorsFile, 'utf8');
	for (const key of Object.keys(outputs)) {
		const out = outputs[key];
		const theme = buildTheme(out.name, palettes[key]);
		files.set(out.file, JSON.stringify(theme, null, '\t') + '\n');
		startup = syncStartupColors(startup, out.table, theme.colors);
	}
	files.set(startupColorsFile, startup);
	return files;
}

function main() {
	const check = process.argv.includes('--check');
	const stale = [];
	for (const [file, text] of generate()) {
		let current = null;
		try {
			current = readFileSync(file, 'utf8');
		} catch {
			// not written yet
		}
		const same = current !== null && current.replace(/\r\n/g, '\n') === text.replace(/\r\n/g, '\n');
		if (same) {
			continue;
		}
		if (check) {
			stale.push(file);
		} else {
			mkdirSync(dirname(file), { recursive: true });
			// Keep the line endings of an existing file so the diff stays small.
			const crlf = current !== null && current.includes('\r\n');
			writeFileSync(file, crlf ? text.replace(/\r?\n/g, '\r\n') : text);
			console.log(`wrote ${file}`);
		}
	}
	if (stale.length) {
		console.error(`Out of date, run "node build-themes.mjs":\n  ${stale.join('\n  ')}`);
		process.exit(1);
	}
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
	main();
}
