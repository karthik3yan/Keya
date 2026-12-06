/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { refineServiceDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { Event } from '../../../../base/common/event.js';
import { Color } from '../../../../base/common/color.js';
import { IColorTheme, IThemeService, IFileIconTheme, IProductIconTheme } from '../../../../platform/theme/common/themeService.js';
import { ConfigurationTarget } from '../../../../platform/configuration/common/configuration.js';
import { isBoolean, isString } from '../../../../base/common/types.js';
import { IconContribution, IconDefinition } from '../../../../platform/theme/common/iconRegistry.js';
import { ColorScheme, ThemeTypeSelector } from '../../../../platform/theme/common/theme.js';
import { IDisposable } from '../../../../base/common/lifecycle.js';

export const IWorkbenchThemeService = refineServiceDecorator<IThemeService, IWorkbenchThemeService>(IThemeService);

export const THEME_SCOPE_OPEN_PAREN = '[';
export const THEME_SCOPE_CLOSE_PAREN = ']';
export const THEME_SCOPE_WILDCARD = '*';

export const themeScopeRegex = /\[(.+?)\]/g;

export enum ThemeSettings {
	COLOR_THEME = 'workbench.colorTheme',
	FILE_ICON_THEME = 'workbench.iconTheme',
	PRODUCT_ICON_THEME = 'workbench.productIconTheme',
	COLOR_CUSTOMIZATIONS = 'workbench.colorCustomizations',
	TOKEN_COLOR_CUSTOMIZATIONS = 'editor.tokenColorCustomizations',
	SEMANTIC_TOKEN_COLOR_CUSTOMIZATIONS = 'editor.semanticTokenColorCustomizations',

	PREFERRED_DARK_THEME = 'workbench.preferredDarkColorTheme',
	PREFERRED_LIGHT_THEME = 'workbench.preferredLightColorTheme',
	PREFERRED_HC_DARK_THEME = 'workbench.preferredHighContrastColorTheme', /* id kept for compatibility reasons */
	PREFERRED_HC_LIGHT_THEME = 'workbench.preferredHighContrastLightColorTheme',
	DETECT_COLOR_SCHEME = 'window.autoDetectColorScheme',
	DETECT_HC = 'window.autoDetectHighContrast',

	SYSTEM_COLOR_THEME = 'window.systemColorTheme'
}

export namespace ThemeSettingDefaults {
	export const COLOR_THEME_DARK = 'Keya Dark';
	export const COLOR_THEME_LIGHT = 'Keya Light';
	export const COLOR_THEME_HC_DARK = 'Default High Contrast';
	export const COLOR_THEME_HC_LIGHT = 'Default High Contrast Light';

	export const FILE_ICON_THEME = 'vs-seti';
	export const PRODUCT_ICON_THEME = 'Default';
}

/**
 * Migrates legacy theme settings IDs to their current equivalents.
 * Theme IDs were simplified: "Default" prefix was removed from built-in themes,
 * and "Experimental" prefix was replaced when VS Code themes became GA.
 */
export function migrateThemeSettingsId(settingsId: string): string {
	switch (settingsId) {
		case 'Default Dark Modern': return 'Dark Modern';
		case 'Default Light Modern': return 'Light Modern';
		case 'Default Dark+': return 'Dark+';
		case 'Default Light+': return 'Light+';
		case 'Experimental Dark':
		case 'VS Code Dark':
			return ThemeSettingDefaults.COLOR_THEME_DARK;
		case 'Experimental Light':
		case 'VS Code Light':
			return ThemeSettingDefaults.COLOR_THEME_LIGHT;
	}
	return settingsId;
}

export const COLOR_THEME_DARK_INITIAL_COLORS = {
	'actionBar.toggledBackground': '#24404C',
	'activityBar.activeBorder': '#3EC28F',
	'activityBar.background': '#0B141A',
	'activityBar.border': '#1F303B',
	'activityBar.foreground': '#F2F6F7',
	'activityBar.inactiveForeground': '#9DB0B9',
	'activityBarBadge.background': '#3EC28F',
	'activityBarBadge.foreground': '#06231A',
	'badge.background': '#24404C',
	'badge.foreground': '#F2F6F7',
	'button.background': '#3EC28F',
	'button.border': '#D5DEE214',
	'button.foreground': '#06231A',
	'button.hoverBackground': '#35AD7F',
	'button.secondaryBackground': '#1C2E39',
	'button.secondaryForeground': '#D5DEE2',
	'button.secondaryHoverBackground': '#24404C',
	'chat.slashCommandBackground': '#3EC28F38',
	'chat.slashCommandForeground': '#5CCFA3',
	'chat.editedFileForeground': '#E5B454',
	'checkbox.background': '#15232C',
	'checkbox.border': '#2C4350',
	'debugToolBar.background': '#15232C',
	'descriptionForeground': '#9DB0B9',
	'dropdown.background': '#15232C',
	'dropdown.border': '#2C4350',
	'dropdown.foreground': '#D5DEE2',
	'dropdown.listBackground': '#15232C',
	'editor.background': '#0F1A21',
	'editor.findMatchBackground': '#E5B4548C',
	'editor.foreground': '#D5DEE2',
	'editor.inactiveSelectionBackground': '#3EC28F26',
	'editor.selectionHighlightBackground': '#3EC28F26',
	'editorGroup.border': '#1F303B',
	'editorGroupHeader.tabsBackground': '#0B141A',
	'editorGroupHeader.tabsBorder': '#1F303B',
	'editorGutter.addedBackground': '#3FB97C',
	'editorGutter.deletedBackground': '#F2707A',
	'editorGutter.modifiedBackground': '#5BB8E8',
	'editorIndentGuide.activeBackground1': '#2C4350',
	'editorIndentGuide.background1': '#1F303B',
	'editorLineNumber.activeForeground': '#D5DEE2',
	'editorLineNumber.foreground': '#7B919C',
	'editorOverviewRuler.border': '#1F303B',
	'editorWidget.background': '#15232C',
	'errorForeground': '#F2707A',
	'focusBorder': '#3EC28F',
	'foreground': '#D5DEE2',
	'icon.foreground': '#D5DEE2',
	'input.background': '#15232C',
	'input.border': '#2C4350',
	'input.foreground': '#D5DEE2',
	'input.placeholderForeground': '#7B919C',
	'inputOption.activeBackground': '#3EC28F47',
	'inputOption.activeBorder': '#3EC28F',
	'keybindingLabel.foreground': '#D5DEE2',
	'list.activeSelectionIconForeground': '#F2F6F7',
	'list.dropBackground': '#3EC28F33',
	'menu.background': '#15232C',
	'menu.border': '#2C4350',
	'menu.foreground': '#D5DEE2',
	'menu.selectionBackground': '#24404C',
	'menu.separatorBackground': '#1F303B',
	'notificationCenterHeader.background': '#15232C',
	'notificationCenterHeader.foreground': '#D5DEE2',
	'notifications.background': '#15232C',
	'notifications.border': '#1F303B',
	'notifications.foreground': '#D5DEE2',
	'panel.background': '#0B141A',
	'panel.border': '#1F303B',
	'panelInput.border': '#2C4350',
	'panelTitle.activeBorder': '#3EC28F',
	'panelTitle.activeForeground': '#F2F6F7',
	'panelTitle.inactiveForeground': '#9DB0B9',
	'peekViewEditor.background': '#15232C',
	'peekViewEditor.matchHighlightBackground': '#E5B45466',
	'peekViewResult.background': '#0B141A',
	'peekViewResult.matchHighlightBackground': '#E5B45466',
	'pickerGroup.border': '#1F303B',
	'ports.iconRunningProcessForeground': '#3EC28F',
	'progressBar.background': '#3EC28F',
	'quickInput.background': '#15232C',
	'quickInput.foreground': '#D5DEE2',
	'settings.dropdownBackground': '#15232C',
	'settings.dropdownBorder': '#2C4350',
	'settings.headerForeground': '#F2F6F7',
	'settings.modifiedItemIndicator': '#3EC28F',
	'sideBar.background': '#0B141A',
	'sideBar.border': '#1F303B',
	'sideBar.foreground': '#D5DEE2',
	'sideBarSectionHeader.background': '#0B141A',
	'sideBarSectionHeader.border': '#1F303B',
	'sideBarSectionHeader.foreground': '#D5DEE2',
	'sideBarTitle.foreground': '#D5DEE2',
	'statusBar.background': '#0B141A',
	'statusBar.border': '#1F303B',
	'statusBar.debuggingBackground': '#E5B454',
	'statusBar.debuggingForeground': '#201400',
	'statusBar.focusBorder': '#3EC28F',
	'statusBar.foreground': '#9DB0B9',
	'statusBar.noFolderBackground': '#0B141A',
	'statusBarItem.focusBorder': '#3EC28F',
	'statusBarItem.prominentBackground': '#7B919C59',
	'statusBarItem.remoteBackground': '#3EC28F',
	'statusBarItem.remoteForeground': '#06231A',
	'tab.activeBackground': '#0F1A21',
	'tab.activeBorder': '#0F1A21',
	'tab.activeBorderTop': '#3EC28F',
	'tab.activeForeground': '#F2F6F7',
	'tab.border': '#1F303B',
	'tab.hoverBackground': '#0F1A21',
	'tab.inactiveBackground': '#0B141A',
	'tab.inactiveForeground': '#9DB0B9',
	'tab.lastPinnedBorder': '#2C4350',
	'tab.selectedBackground': '#1C2E39',
	'tab.selectedBorderTop': '#3EC28F99',
	'tab.selectedForeground': '#F2F6F7',
	'tab.unfocusedActiveBorder': '#0F1A21',
	'tab.unfocusedActiveBorderTop': '#1F303B',
	'tab.unfocusedHoverBackground': '#0F1A21',
	'terminal.foreground': '#D5DEE2',
	'terminal.inactiveSelectionBackground': '#3EC28F26',
	'terminal.tab.activeBorder': '#3EC28F',
	'textBlockQuote.background': '#15232C',
	'textBlockQuote.border': '#2C4350',
	'textCodeBlock.background': '#15232C',
	'textLink.activeForeground': '#5CCFA3',
	'textLink.foreground': '#5CCFA3',
	'textPreformat.background': '#1C2E39',
	'textPreformat.foreground': '#D5DEE2',
	'textSeparator.foreground': '#1F303B',
	'titleBar.activeBackground': '#0B141A',
	'titleBar.activeForeground': '#D5DEE2',
	'titleBar.border': '#1F303B',
	'titleBar.inactiveBackground': '#0B141A',
	'titleBar.inactiveForeground': '#9DB0B9',
	'welcomePage.progress.foreground': '#3EC28F',
	'welcomePage.tileBackground': '#15232C',
	'widget.border': '#1F303B'
};

export const COLOR_THEME_LIGHT_INITIAL_COLORS = {
	'actionBar.toggledBackground': '#DDE9E1',
	'activityBar.activeBorder': '#17795A',
	'activityBar.background': '#F4F0E7',
	'activityBar.border': '#E0DACB',
	'activityBar.foreground': '#0C161C',
	'activityBar.inactiveForeground': '#46545C',
	'activityBarBadge.background': '#17795A',
	'activityBarBadge.foreground': '#FFFFFF',
	'badge.background': '#DDE9E1',
	'badge.foreground': '#0C161C',
	'button.background': '#17795A',
	'button.border': '#1E2B3314',
	'button.foreground': '#FFFFFF',
	'button.hoverBackground': '#126649',
	'button.secondaryBackground': '#EBE6DA',
	'button.secondaryForeground': '#1E2B33',
	'button.secondaryHoverBackground': '#DDE9E1',
	'chat.slashCommandBackground': '#17795A38',
	'chat.slashCommandForeground': '#136A4E',
	'chat.editedFileForeground': '#8F5F00',
	'checkbox.background': '#FFFFFF',
	'checkbox.border': '#CFC8B6',
	'descriptionForeground': '#46545C',
	'diffEditor.unchangedRegionBackground': '#F4F0E7',
	'dropdown.background': '#FFFFFF',
	'dropdown.border': '#CFC8B6',
	'dropdown.foreground': '#1E2B33',
	'dropdown.listBackground': '#FFFFFF',
	'editor.background': '#FCFAF5',
	'editor.foreground': '#1E2B33',
	'editor.inactiveSelectionBackground': '#17795A26',
	'editor.selectionHighlightBackground': '#17795A26',
	'editorGroup.border': '#E0DACB',
	'editorGroupHeader.tabsBackground': '#F4F0E7',
	'editorGroupHeader.tabsBorder': '#E0DACB',
	'editorGutter.addedBackground': '#18754F',
	'editorGutter.deletedBackground': '#C2333F',
	'editorGutter.modifiedBackground': '#1D6FA8',
	'editorIndentGuide.activeBackground1': '#CFC8B6',
	'editorIndentGuide.background1': '#E0DACB',
	'editorLineNumber.activeForeground': '#1E2B33',
	'editorLineNumber.foreground': '#5F6C74',
	'editorOverviewRuler.border': '#E0DACB',
	'editorSuggestWidget.background': '#FFFFFF',
	'editorWidget.background': '#FFFFFF',
	'errorForeground': '#C2333F',
	'focusBorder': '#17795A',
	'foreground': '#1E2B33',
	'icon.foreground': '#1E2B33',
	'input.background': '#FFFFFF',
	'input.border': '#CFC8B6',
	'input.foreground': '#1E2B33',
	'input.placeholderForeground': '#5F6C74',
	'inputOption.activeBackground': '#17795A47',
	'inputOption.activeBorder': '#17795A',
	'inputOption.activeForeground': '#0C161C',
	'keybindingLabel.foreground': '#1E2B33',
	'list.activeSelectionBackground': '#DDE9E1',
	'list.activeSelectionForeground': '#0C161C',
	'list.activeSelectionIconForeground': '#0C161C',
	'list.focusAndSelectionOutline': '#17795A',
	'list.hoverBackground': '#EBE6DA',
	'menu.border': '#CFC8B6',
	'menu.selectionBackground': '#DDE9E1',
	'menu.selectionForeground': '#0C161C',
	'notebook.cellBorderColor': '#E0DACB',
	'notebook.selectedCellBackground': '#17795A1F',
	'notificationCenterHeader.background': '#FFFFFF',
	'notificationCenterHeader.foreground': '#1E2B33',
	'notifications.background': '#FFFFFF',
	'notifications.border': '#E0DACB',
	'notifications.foreground': '#1E2B33',
	'panel.background': '#F4F0E7',
	'panel.border': '#E0DACB',
	'panelInput.border': '#CFC8B6',
	'panelTitle.activeBorder': '#17795A',
	'panelTitle.activeForeground': '#0C161C',
	'panelTitle.inactiveForeground': '#46545C',
	'peekViewEditor.matchHighlightBackground': '#8F5F0066',
	'peekViewResult.background': '#F4F0E7',
	'peekViewResult.matchHighlightBackground': '#8F5F0066',
	'pickerGroup.border': '#E0DACB',
	'pickerGroup.foreground': '#46545C',
	'ports.iconRunningProcessForeground': '#17795A',
	'progressBar.background': '#17795A',
	'quickInput.background': '#FFFFFF',
	'quickInput.foreground': '#1E2B33',
	'searchEditor.textInputBorder': '#CFC8B6',
	'settings.dropdownBackground': '#FFFFFF',
	'settings.dropdownBorder': '#CFC8B6',
	'settings.headerForeground': '#0C161C',
	'settings.modifiedItemIndicator': '#17795A',
	'settings.numberInputBorder': '#CFC8B6',
	'settings.textInputBorder': '#CFC8B6',
	'sideBar.background': '#F4F0E7',
	'sideBar.border': '#E0DACB',
	'sideBar.foreground': '#1E2B33',
	'sideBarSectionHeader.background': '#F4F0E7',
	'sideBarSectionHeader.border': '#E0DACB',
	'sideBarSectionHeader.foreground': '#1E2B33',
	'sideBarTitle.foreground': '#1E2B33',
	'statusBar.background': '#F4F0E7',
	'statusBar.border': '#E0DACB',
	'statusBar.debuggingBackground': '#8F5F00',
	'statusBar.debuggingForeground': '#FFFFFF',
	'statusBar.focusBorder': '#17795A',
	'statusBar.foreground': '#46545C',
	'statusBar.noFolderBackground': '#F4F0E7',
	'statusBarItem.compactHoverBackground': '#1E2B3329',
	'statusBarItem.errorBackground': '#C2333F',
	'statusBarItem.focusBorder': '#17795A',
	'statusBarItem.hoverBackground': '#1E2B331A',
	'statusBarItem.prominentBackground': '#5F6C7459',
	'statusBarItem.remoteBackground': '#17795A',
	'statusBarItem.remoteForeground': '#FFFFFF',
	'tab.activeBackground': '#FCFAF5',
	'tab.activeBorder': '#FCFAF5',
	'tab.activeBorderTop': '#17795A',
	'tab.activeForeground': '#0C161C',
	'tab.border': '#E0DACB',
	'tab.hoverBackground': '#FCFAF5',
	'tab.inactiveBackground': '#F4F0E7',
	'tab.inactiveForeground': '#46545C',
	'tab.lastPinnedBorder': '#CFC8B6',
	'tab.selectedBackground': '#EBE6DA',
	'tab.selectedBorderTop': '#17795A99',
	'tab.selectedForeground': '#0C161C',
	'tab.unfocusedActiveBorder': '#FCFAF5',
	'tab.unfocusedActiveBorderTop': '#E0DACB',
	'tab.unfocusedHoverBackground': '#FCFAF5',
	'terminal.foreground': '#1E2B33',
	'terminal.inactiveSelectionBackground': '#17795A26',
	'terminal.tab.activeBorder': '#17795A',
	'terminalCursor.foreground': '#17795A',
	'textBlockQuote.background': '#FFFFFF',
	'textBlockQuote.border': '#CFC8B6',
	'textCodeBlock.background': '#FFFFFF',
	'textLink.activeForeground': '#136A4E',
	'textLink.foreground': '#136A4E',
	'textPreformat.background': '#EBE6DA',
	'textPreformat.foreground': '#1E2B33',
	'textSeparator.foreground': '#E0DACB',
	'titleBar.activeBackground': '#F4F0E7',
	'titleBar.activeForeground': '#1E2B33',
	'titleBar.border': '#E0DACB',
	'titleBar.inactiveBackground': '#F4F0E7',
	'titleBar.inactiveForeground': '#46545C',
	'welcomePage.tileBackground': '#FFFFFF',
	'widget.border': '#E0DACB'
};

export interface IWorkbenchTheme {
	readonly id: string;
	readonly label: string;
	readonly extensionData?: ExtensionData;
	readonly description?: string;
	readonly settingsId: string | null;
}

export interface IWorkbenchColorTheme extends IWorkbenchTheme, IColorTheme {
	readonly settingsId: string;
	readonly tokenColors: ITextMateThemingRule[];
}

export interface IColorMap {
	[id: string]: Color;
}

export interface IWorkbenchFileIconTheme extends IWorkbenchTheme, IFileIconTheme {
}

export interface IWorkbenchProductIconTheme extends IWorkbenchTheme, IProductIconTheme {
	readonly settingsId: string;

	getIcon(icon: IconContribution): IconDefinition | undefined;
}

export type ThemeSettingTarget = ConfigurationTarget | undefined | 'auto' | 'preview';


export interface IWorkbenchThemeService extends IThemeService {
	readonly _serviceBrand: undefined;
	setColorTheme(themeId: string | undefined | IWorkbenchColorTheme, settingsTarget: ThemeSettingTarget): Promise<IWorkbenchColorTheme | null>;
	getColorTheme(): IWorkbenchColorTheme;
	/** Returns the selected theme and user customizations without window-local overlays. */
	getBaseColorTheme(): IWorkbenchColorTheme;
	getColorThemes(): Promise<IWorkbenchColorTheme[]>;
	getMarketplaceColorThemes(publisher: string, name: string, version: string): Promise<IWorkbenchColorTheme[]>;
	readonly onDidColorThemeChange: Event<IWorkbenchColorTheme>;

	/** Applies window-local colors computed from the base theme, without persisting them or changing the selected theme. */
	registerColorThemeOverlay(getColors: (theme: IWorkbenchColorTheme) => IColorMap): IDisposable;

	getPreferredColorScheme(): ColorScheme | undefined;

	setFileIconTheme(iconThemeId: string | undefined | IWorkbenchFileIconTheme, settingsTarget: ThemeSettingTarget): Promise<IWorkbenchFileIconTheme>;
	getFileIconTheme(): IWorkbenchFileIconTheme;
	getFileIconThemes(): Promise<IWorkbenchFileIconTheme[]>;
	getMarketplaceFileIconThemes(publisher: string, name: string, version: string): Promise<IWorkbenchFileIconTheme[]>;
	readonly onDidFileIconThemeChange: Event<IWorkbenchFileIconTheme>;

	setProductIconTheme(iconThemeId: string | undefined | IWorkbenchProductIconTheme, settingsTarget: ThemeSettingTarget): Promise<IWorkbenchProductIconTheme>;
	getProductIconTheme(): IWorkbenchProductIconTheme;
	getProductIconThemes(): Promise<IWorkbenchProductIconTheme[]>;
	getMarketplaceProductIconThemes(publisher: string, name: string, version: string): Promise<IWorkbenchProductIconTheme[]>;
	readonly onDidProductIconThemeChange: Event<IWorkbenchProductIconTheme>;
}

export interface IThemeScopedColorCustomizations {
	[colorId: string]: string;
}

export interface IColorCustomizations {
	[colorIdOrThemeScope: string]: IThemeScopedColorCustomizations | string;
}

export interface IThemeScopedTokenColorCustomizations {
	[groupId: string]: ITextMateThemingRule[] | ITokenColorizationSetting | boolean | string | undefined;
	comments?: string | ITokenColorizationSetting;
	strings?: string | ITokenColorizationSetting;
	numbers?: string | ITokenColorizationSetting;
	keywords?: string | ITokenColorizationSetting;
	types?: string | ITokenColorizationSetting;
	functions?: string | ITokenColorizationSetting;
	variables?: string | ITokenColorizationSetting;
	textMateRules?: ITextMateThemingRule[];
	semanticHighlighting?: boolean; // deprecated, use ISemanticTokenColorCustomizations.enabled instead
}

export interface ITokenColorCustomizations {
	[groupIdOrThemeScope: string]: IThemeScopedTokenColorCustomizations | ITextMateThemingRule[] | ITokenColorizationSetting | boolean | string | undefined;
	comments?: string | ITokenColorizationSetting;
	strings?: string | ITokenColorizationSetting;
	numbers?: string | ITokenColorizationSetting;
	keywords?: string | ITokenColorizationSetting;
	types?: string | ITokenColorizationSetting;
	functions?: string | ITokenColorizationSetting;
	variables?: string | ITokenColorizationSetting;
	textMateRules?: ITextMateThemingRule[];
	semanticHighlighting?: boolean; // deprecated, use ISemanticTokenColorCustomizations.enabled instead
}

export interface IThemeScopedSemanticTokenColorCustomizations {
	[styleRule: string]: ISemanticTokenRules | boolean | undefined;
	enabled?: boolean;
	rules?: ISemanticTokenRules;
}

export interface ISemanticTokenColorCustomizations {
	[styleRuleOrThemeScope: string]: IThemeScopedSemanticTokenColorCustomizations | ISemanticTokenRules | boolean | undefined;
	enabled?: boolean;
	rules?: ISemanticTokenRules;
}

export interface IThemeScopedExperimentalSemanticTokenColorCustomizations {
	[themeScope: string]: ISemanticTokenRules | undefined;
}

export interface IExperimentalSemanticTokenColorCustomizations {
	[styleRuleOrThemeScope: string]: IThemeScopedExperimentalSemanticTokenColorCustomizations | ISemanticTokenRules | undefined;
}

export type IThemeScopedCustomizations =
	IThemeScopedColorCustomizations
	| IThemeScopedTokenColorCustomizations
	| IThemeScopedExperimentalSemanticTokenColorCustomizations
	| IThemeScopedSemanticTokenColorCustomizations;

export type IThemeScopableCustomizations =
	IColorCustomizations
	| ITokenColorCustomizations
	| IExperimentalSemanticTokenColorCustomizations
	| ISemanticTokenColorCustomizations;

export interface ISemanticTokenRules {
	[selector: string]: string | ISemanticTokenColorizationSetting | undefined;
}

export interface ITextMateThemingRule {
	name?: string;
	scope?: string | string[];
	settings: ITokenColorizationSetting;
}

export interface ITokenColorizationSetting {
	foreground?: string;
	background?: string;
	fontStyle?: string; /* [italic|bold|underline|strikethrough] */
	fontFamily?: string;
	fontSize?: number;
	lineHeight?: number;
}

export interface ISemanticTokenColorizationSetting {
	foreground?: string;
	fontStyle?: string; /* [italic|bold|underline|strikethrough] */
	bold?: boolean;
	underline?: boolean;
	strikethrough?: boolean;
	italic?: boolean;
}

export interface ExtensionData {
	extensionId: string;
	extensionPublisher: string;
	extensionName: string;
	extensionIsBuiltin: boolean;
}

export namespace ExtensionData {
	export function toJSONObject(d: ExtensionData | undefined): any {
		return d && { _extensionId: d.extensionId, _extensionIsBuiltin: d.extensionIsBuiltin, _extensionName: d.extensionName, _extensionPublisher: d.extensionPublisher };
	}
	export function fromJSONObject(o: any): ExtensionData | undefined {
		if (o && isString(o._extensionId) && isBoolean(o._extensionIsBuiltin) && isString(o._extensionName) && isString(o._extensionPublisher)) {
			return { extensionId: o._extensionId, extensionIsBuiltin: o._extensionIsBuiltin, extensionName: o._extensionName, extensionPublisher: o._extensionPublisher };
		}
		return undefined;
	}
	export function fromName(publisher: string, name: string, isBuiltin = false): ExtensionData {
		return { extensionPublisher: publisher, extensionId: `${publisher}.${name}`, extensionName: name, extensionIsBuiltin: isBuiltin };
	}
}

export interface IThemeExtensionPoint {
	id: string;
	label?: string;
	description?: string;
	path: string;
	uiTheme?: ThemeTypeSelector;
	_watch: boolean; // unsupported options to watch location
}
