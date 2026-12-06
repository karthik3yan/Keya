import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../build-themes.mjs';

const raw = readFileSync(join(repoRoot, 'product.json'), 'utf8');
const product = JSON.parse(raw);

// Every field that names the app somewhere a person or the OS can see it.
const identityFields = [
	'nameShort', 'nameLong', 'applicationName', 'dataFolderName', 'sharedDataFolderName',
	'win32MutexName', 'serverApplicationName', 'serverDataFolderName', 'tunnelApplicationName',
	'win32DirName', 'win32NameVersion', 'win32RegValueName', 'win32AppUserModelId',
	'win32ShellNameShort', 'win32TunnelServiceMutex', 'win32TunnelMutex',
	'darwinBundleIdentifier', 'linuxDesktopName', 'linuxIconName', 'urlProtocol',
];

const idFields = [
	'win32x64AppId', 'win32arm64AppId', 'win32x64UserAppId', 'win32arm64UserAppId',
	'darwinProfileUUID', 'darwinProfilePayloadUUID',
];

const upstreamIds = [
	'D77B7E06-80BA-4137-BCF4-654B95CCEBC5', 'D1ACE434-89C5-48D1-88D3-E2991DF85475',
	'CC6B787D-37A0-49E8-AE24-8559A032BE0C', '3AEBF0C8-F733-4AD4-BADE-FDB816D53D7B',
	'47827DD9-4734-49A0-AF80-7E19B11495CC', 'CF808BE7-53F3-46C6-A7E2-7EDB98A5E959',
];

test('the app is called Keya', () => {
	assert.equal(product.nameShort, 'Keya');
	assert.equal(product.nameLong, 'Keya');
	assert.equal(product.applicationName, 'keya');
	assert.equal(product.urlProtocol, 'keya');
	assert.equal(product.win32DirName, 'Keya');
});

test('every identity field is set and says Keya', () => {
	for (const field of identityFields) {
		assert.equal(typeof product[field], 'string', `${field} is missing`);
		assert.match(product[field], /keya/i, `${field} = "${product[field]}" does not say Keya`);
	}
});

test('no identity field keeps an upstream name', () => {
	for (const field of identityFields) {
		assert.doesNotMatch(product[field], /code|oss|visual|studio|microsoft/i, `${field} = "${product[field]}"`);
	}
});

test('installer and profile ids are new, valid and all different', () => {
	const seen = new Set();
	for (const field of idFields) {
		const id = String(product[field]).replace(/^\{\{/, '').replace(/\}$/, '');
		assert.match(id, /^[0-9A-F]{8}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{4}-[0-9A-F]{12}$/, `${field} is not a GUID`);
		assert.ok(!upstreamIds.includes(id), `${field} still has the upstream id`);
		assert.ok(!seen.has(id), `${field} repeats another id`);
		seen.add(id);
	}
	for (const field of idFields.filter(f => f.startsWith('win32'))) {
		assert.match(product[field], /^\{\{.*\}$/, `${field} must keep the installer's {{...} form`);
	}
});

test('app data folders do not collide with ~/.keya, which the spec reserves for Keya config', () => {
	for (const field of ['dataFolderName', 'sharedDataFolderName', 'serverDataFolderName']) {
		assert.notEqual(product[field], '.keya', field);
		assert.match(product[field], /^\.keya-app/, field);
	}
	const folders = ['dataFolderName', 'sharedDataFolderName', 'serverDataFolderName'].map(f => product[f]);
	assert.equal(new Set(folders).size, folders.length, 'data folders must differ from each other');
});

test('the extension gallery is Open VSX and nothing else', () => {
	const gallery = product.extensionsGallery;
	assert.ok(gallery, 'extensionsGallery is missing');
	for (const key of ['serviceUrl', 'itemUrl', 'extensionUrlTemplate', 'resourceUrlTemplate']) {
		assert.equal(new URL(gallery[key].replace(/\{[^}]+\}/g, 'x')).hostname, 'open-vsx.org', key);
	}
	assert.deepEqual(product.linkProtectionTrustedDomains, ['https://open-vsx.org']);
	assert.doesNotMatch(raw, /marketplace\.visualstudio\.com/);
});

test('no link sends Keya users or data to upstream services', () => {
	assert.equal(product.reportIssueUrl, undefined, 'bug reports about Keya must not go to the upstream tracker');
	assert.equal(product.voiceWsUrl, undefined);
	assert.equal(product.updateUrl, undefined);
});

test('first-run choices offer the Keya themes and no other product names', () => {
	const themeIds = product.onboardingThemes.map(t => t.themeId);
	assert.ok(themeIds.includes('Keya Dark'));
	assert.ok(themeIds.includes('Keya Light'));
	assert.equal(product.onboardingThemes.find(t => t.type === 'dark').themeId, 'Keya Dark', 'Keya Dark is the first dark choice');
	assert.equal(product.onboardingThemes.find(t => t.type === 'light').themeId, 'Keya Light', 'Keya Light is the first light choice');
	assert.deepEqual(product.onboardingKeymaps.map(k => k.label), ['Keya']);
});

test('the file is still valid for the build: required upstream fields are present', () => {
	for (const field of ['licenseName', 'licenseUrl', 'licenseFileName', 'builtInExtensions', 'defaultChatAgent', 'builtInExtensionsEnabledWithAutoUpdates']) {
		assert.notEqual(product[field], undefined, field);
	}
	assert.equal(product.licenseName, 'MIT');
});
