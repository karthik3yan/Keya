# Keya and its upstream

Keya's desktop app is a fork of Code OSS. This page records which upstream
release Keya sits on, every upstream file Keya has changed, and what is
still upstream-branded.

## Pinned release

| | |
|---|---|
| Upstream repository | https://github.com/microsoft/vscode (git remote `upstream`) |
| Release | `1.149.0` (released 2 December 2026) |
| Upstream commit | `fd90a6de` |
| Fetched | 2026-12-06, one commit deep (no upstream history) |

## Branches

| Branch | Holds |
|--------|-------|
| `code-oss` | The untouched upstream source, one commit per upstream release Keya has used. Nothing else is ever committed here. |
| `keya` | Keya. It starts from `code-oss` and adds Keya's changes on top. This is the branch to work on and build. |

Keya's repository does not carry upstream's full history (well over a
hundred thousand commits). Each upstream release is stored as one
snapshot commit on `code-oss`, and `keya` merges from it. Git then sees
exactly what upstream changed between two releases and what Keya changed,
which is all a merge needs.

## Upstream files Keya changed

Keep this list short. Each entry is a place a future upstream merge can
conflict.

| File | Change | Redo after a merge |
|------|--------|--------------------|
| `product.json` | Name, ids, data folders, URL scheme, installer ids all say Keya. Added the Open VSX gallery. Removed the upstream issue-report link and voice service address. First-run theme choices are the Keya themes; first-run keymap list is the default only. | By hand. `keya/branding/test/product.test.mjs` says what is wrong. |
| `src/vs/workbench/services/themes/common/workbenchThemeService.ts` | Default themes are `Keya Dark` and `Keya Light` (two lines). The values in the two startup color tables match the Keya themes. | Take upstream's version, set the two default lines, run `node keya/branding/build-themes.mjs`. The script fails and names the key if upstream added a color Keya's themes do not define. |
| `resources/win32/code.ico`, `sessions.ico`, `code_70x70.png`, `code_150x150.png`, `inno-*.bmp` (14 files) | Keya icon and installer images. | `node keya/branding/build-icons.mjs` |
| `resources/darwin/code.icns` | Keya icon. | same |
| `resources/linux/code.png`, `resources/linux/rpm/code.xpm` | Keya icon. | same |
| `resources/server/code-192.png`, `code-512.png`, `favicon.ico` | Keya icon. | same |
| `src/vs/workbench/browser/media/code-icon.svg` | Keya icon (title bar, welcome page). | same |
| `src/vs/workbench/browser/parts/editor/media/letterpress-*.svg` (4 files) | Keya mark (empty-editor watermark). | same |
| `.github/workflows/*` (34 files), `.github/dependabot.yml` | Deleted. They are upstream's own CI and dependency-update jobs; in Keya's repository they would start on their own, fail, and use up build minutes. | Delete them again. `.github/actions/` is kept: Keya's build workflow uses `setup-pnpm` from it. |
| `.github/ISSUE_TEMPLATE/`, `.github/CODEOWNERS`, `.github/CODENOTIFY`, `.github/pull_request_template.md` | Deleted. They describe upstream's issue process and name upstream's maintainers. | Delete them again. |
| `SECURITY.md`, `CONTRIBUTING.md` | Replaced with Keya's. Upstream's sent security reports and contributions to upstream's owner. | Keep Keya's. |
| `README.md` | Replaced with Keya's. | Keep Keya's. |
| `AGENTS.md` | Replaced with Keya's project brief. Upstream's text is kept in `docs/upstream-agents.md`. | Keep Keya's; copy upstream's new text to `docs/upstream-agents.md`. |

Files Keya added (no conflict risk): `extensions/theme-keya/`, `keya/`,
`docs/`, `.github/workflows/keya-build.yml`.

`keya/branding/upstream-blobs.json` holds the ids of the 29 upstream icon
files. The icon tests fail if any of them comes back after a merge.

## Still upstream-branded

Known, and not yet done. None of it can be judged without running the
app, which this machine cannot build yet (see `building.md`).

| What | Where | Plan |
|------|-------|------|
| About 340 interface strings that spell out the upstream product's name (setting descriptions, some dialogs and welcome text), plus about 90 in built-in module descriptions | 149 files under `src/vs`, and `extensions/*/package.nls.json` | One scripted, repeatable rename pass, reviewed in the running app, so it can be re-run after every upstream merge. Not a hand edit of 149 files. |
| Upstream's own AI chat, agent sessions window and bundled assistant module | `extensions/copilot`, `src/vs/sessions`, `src/vs/workbench/contrib/chat`, `copilot_shim` | Off by default through the setting `chat.disableAIFeatures` (set in `extensions/theme-keya/package.json` for now; it moves to `extensions/keya` in step B1). Whether to remove them from the build entirely is an open decision. |
| The `defaultChatAgent` block in `product.json` | `product.json` | Upstream code requires the block to exist. It stays until the point above is decided. |
| File-type icons (a document with a language badge, 26 per platform) | `resources/win32/*.ico`, `resources/darwin/*.icns` | Check in the built app whether they carry the upstream look; redraw if so. Only used by the installer's file associations. |
| Fallback product name used when the web build runs from source | `src/vs/platform/product/common/product.ts` | The web client is out of scope for now. |
| Upstream's agent instructions, bot settings and rule definitions | the rest of `.github/` (`instructions/`, `skills/`, `rulesets/`, `copilot-instructions.md` and others) | Inert in Keya's repository: nothing reads them unless the matching service is installed. `copilot-instructions.md` is still the coding guide for upstream's source, so it stays. Review the rest when there is time. |
| Bundle identifier `app.keya.desktop` | `product.json` | A placeholder. Before the first macOS or Linux package, change it to a domain you own. |
| Built-in debugger modules fetched at build time from upstream's publisher | `product.json`, `builtInExtensions` | Kept: they are MIT-licensed and JavaScript debugging needs them. |

## Rules for forks that Keya follows

- The upstream source is MIT-licensed; `LICENSE.txt` and
  `ThirdPartyNotices.txt` stay in the repository and in every build.
- Upstream's product names and logos are trademarks and are not used for
  Keya.
- Keya's gallery is Open VSX. The upstream vendor's extension marketplace
  and its proprietary extensions are not used.
- No upstream telemetry, update, or crash-report address is configured.

## Moving to a newer upstream release

1. Read the release notes for anything that touches the files in the
   table above.
2. Fetch the new release, one commit deep:
   `git fetch --depth 1 --no-tags upstream refs/tags/<new>:refs/tags/<new>`
3. Add it to `code-oss` as one snapshot commit, without touching the
   working folder:

   ```powershell
   $snapshot = git commit-tree "<new>^{tree}" -p code-oss -m "Code OSS <new> (upstream snapshot)"
   git update-ref refs/heads/code-oss $snapshot
   ```

4. On `keya`: `git merge code-oss`. Resolve conflicts using the "Redo
   after a merge" column. Do not push the upstream tag itself; the hosting
   service rejects it because it has no history behind it.
5. `node keya/branding/build-themes.mjs` and
   `node keya/branding/build-icons.mjs`.
6. `cd keya/branding; node --test`
7. Check `.nvmrc` and the `packageManager` line in `package.json`; if they
   changed, `env.ps1` fetches the new Node by itself on next use.
8. `corepack pnpm install`, build, run, and walk the manual checklist of
   the latest phase.
9. Update "Pinned release" on this page.
