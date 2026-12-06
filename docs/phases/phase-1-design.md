# Phase 1 design note: GUI shell on mock data

Status: **revised 2026-12-06**. Keya is now its own desktop app, built
from a fork of Code OSS, instead of an add-on for another editor. Sections
1, 2, 3, 4.0, 11 and 12 changed; the screens, CoreClient, events and data
shapes did not.

Scope: the Keya desktop app (fork, name, icon, theme) and the Keya UI
inside it, driven entirely by MockCore. No model call, no file change, no
command is run by the agent in this phase.

Order of work in Step B:

- B0. Fork and rebrand: Code OSS source at a pinned release, Keya name,
  icon, light and dark themes, Open VSX gallery, default layout. Ends when
  Keya starts from source and shows no upstream branding.
- B1. The Keya UI on MockCore: everything in section 4.

Where B0 stands (2026-12-06):

| Part | State |
|------|-------|
| Upstream source at release 1.149.0, branch `keya` | Done |
| `product.json`: name, ids, data folders, Open VSX | Done, tested |
| Keya icon in every size and format, in-app logo and watermark | Done, tested for format and size. Not yet seen in the running app. |
| Keya Dark and Keya Light themes, set as defaults | Done, tested for contrast. Not yet seen in the running app. |
| Upstream's own AI features off by default | Setting is in place. Not yet seen in the running app. |
| Build shell with the pinned Node and pnpm | Done, verified |
| Keya builds | Done in the cloud (docs/building.md, way A). Build `keya-build-2` compiled and packaged Keya for Windows x64 in about 12 minutes; the packaged app reported its version and carries the Keya name and theme module. This machine cannot compile: no C++ build tools, and no administrator rights to install them. |
| Keya starts | Not yet. The zip from that build has not been downloaded and started on this machine, and the launcher `run-keya.ps1` has not run against a real build. |
| Default layout (Chat on the side opposite the explorer) | Part of B1, with the Chat view itself |
| Interface strings that still spell out the upstream name | Not started. See docs/upstream.md. |

"Done" above means the files are in place and the file-level tests pass.
Keya has been compiled, but its window has not been opened yet, so B0 is
not finished until Keya has been started once and looked at.

Contents

1. Decisions that need your OK
2. Package layout and stack
3. Visual design
4. Wireframes
5. CoreClient interface
6. Event types
7. Data shapes
8. Demo scenarios
9. Mock badge rule
10. Keyboard use
11. Tests
12. Docs checked, and what is still unverified

---

## 1. Decisions that need your OK

| # | Question | My recommendation |
|---|----------|-------------------|
| 1 | How the Keya UI sits inside the app | As a built-in module in `extensions/keya/`: it ships inside Keya, cannot be removed, and needs no install. It is written against the editor's extension API, which stays stable across upstream releases, so merging a new upstream release rarely touches it. The other way, writing the UI into the editor's own workbench source, gives a little more layout freedom but every upstream release can break it. |
| 2 | Where the chat lives | **Chat** opens by default in the side bar opposite the file explorer, so files and chat are both visible. **Library** (the six sections) has its own Keya icon in the activity bar. "Keya: Open chat in editor" opens the same chat as an editor tab. |
| 3 | Where diffs show | Both: a diff card inside the chat (per file and per hunk buttons), and "Open in editor", which opens the editor's diff view on two read-only virtual documents with Accept / Reject above each hunk. No real file is touched. |
| 4 | UI stack | Preact, esbuild, markdown-it (raw HTML off), highlight.js. Unit tests with Vitest, Testing Library and jsdom; one in-app smoke test with the fork's own integration test runner. All free and open source. |
| 5 | Typed prompts in mock mode | A prompt you type plays the "plain answer" script. The other scripts start only from "Keya: Run demo scenario". |
| 6 | Mock model names | `mock-large`, `mock-fast`. No real model or provider name appears until you choose a provider. |
| 7 | Upstream release | Pin to the latest stable upstream release (1.149.0, 2 Dec 2026) and move to newer ones only on purpose, one at a time. |
| 8 | Built-in AI features of the upstream editor | Turn them off by default in Keya, so there is one chat and one agent: Keya's. |

CoreClient stays a client-side interface inside `extensions/keya/`. A
later phase adds an ACP-backed implementation next to MockCore. keya-core
and keya-cli are not created in this phase.

---

## 2. Package layout and stack

The repository root is the Code OSS fork. Keya's own files:

```
product.json                    Keya name, ids, Open VSX gallery, defaults
resources/                      Keya app icons (replacing upstream's)
extensions/theme-keya/          Keya Light and Keya Dark themes
extensions/keya/                the Keya UI, a built-in module
  package.json                  manifest: views, commands, settings
  src/core-client/
    types.ts                    CoreClient, events, data shapes (sections 5-7)
    mock/MockCore.ts            scripted implementation
    mock/scenarios/*.ts         one file per demo scenario
    mock/fixtures.ts            sample sessions, library items, settings
  src/host/
    activate.ts                 views, commands, status bar
    bridge.ts                   CoreClient <-> UI messages
    diffDocuments.ts            virtual documents for the editor diff
  src/ui/
    shared/                     MockBadge, Menu, Popover, Markdown, icons, theme.css
    chat/                       chat app: state reducer + components
    library/                    library app
    settings/                   settings page app
  test/
keya/branding/                  icon source (SVG), color palettes, the scripts
                                that generate every icon and theme file from
                                them, and the branding tests
keya/scripts/                   build helpers: prerequisites check, build shell
docs/                           Keya docs
  building.md                   how to build and run Keya
  upstream.md                   pinned upstream release; every upstream
                                file Keya changed, and why
```

Everything else in the repository is upstream source. The rule is to
leave it alone; section 2.1 lists the few places B0 has to touch.

Process model. MockCore runs in the app's extension host process, as the
real client will. Each UI surface (chat view, chat editor tab, library,
settings) is a web view that talks to it through one bridge:

```
webview  -- { kind:"call", id, method, args } -->  extension host -> CoreClient
webview  <-- { kind:"result", id, value | error } --
webview  <-- { kind:"event", event: CoreEvent } --
```

The UI side wraps this in an object with the same CoreClient interface, so
UI code never knows whether a bridge is in between. View state (open tabs,
drafts, scroll position) is saved, so a hidden view comes back as it was.

### 2.1 What B0 changes in upstream files

| What | Where | Why |
|------|-------|-----|
| Name, ids, data folders, URL scheme, installer ids | `product.json` | The app is called Keya everywhere and keeps its settings apart from any other editor on the machine. |
| Extension gallery | `product.json` | Open VSX. The upstream source build has no gallery at all. |
| Default theme and default settings | `product.json` | Keya Light / Keya Dark on first start; upstream's own AI features off. |
| App icons | `resources/win32`, `resources/darwin`, `resources/linux`, `resources/server`, the in-app logo SVG | Keya icon in the taskbar, window, installer and title bar. |
| List of built-in modules to install and compile | upstream build lists | So `extensions/keya` and `extensions/theme-keya` are built with the rest. |
| Root `AGENTS.md` | moved to `docs/upstream-agents.md` | The root file is Keya's project brief. |

Each one is recorded in docs/upstream.md when it is made. User data goes
in a folder named `.keya-app`, not `.keya`, because `~/.keya/` is reserved
by the spec for Keya's own config (steering, hooks, memories).

---

## 3. Visual design

Original to Keya. Three ideas carry it:

- **Thread rail.** A thin vertical line runs down the left of every chat.
  Each prompt, each agent reply and each checkpoint is a node on it
  (filled dot, hollow dot, diamond). Checkpoint actions sit on the rail, so
  Restore and Fork are always at the point in time they act on.
- **Quiet agent, framed user.** Your prompts sit in a ruled block. Agent
  text is unboxed and reads like a document. Tool calls are one-line rows
  that open in place.
- **Theme colors only.** The Keya UI takes every color from the active
  theme's variables. Nothing is hard-coded in the UI, so Keya Light, Keya
  Dark, high contrast and any theme you install all work. Corners are
  3 px, borders 1 px, no shadows except popovers.
- **Keya themes.** Two new themes, Keya Dark and Keya Light, are the
  defaults. Dark: deep ink-blue surfaces, soft off-white text. Light: warm
  paper surfaces, ink text. One accent in both, a kewra green (keya is the
  kewra flower), used for focus, primary buttons, the active tab and the
  status bar while the agent works. Syntax colors are a small, calm set
  built for these surfaces. The palette is written from scratch and
  checked for contrast (4.5:1 for text).

Type: the editor's UI font for text, the editor font for code and tool
input/output. Motion: streaming text and a spinner only; both stop when the
editor's reduced-motion class is set.

The Keya mark is a new glyph (a folded leaf forming a K). One SVG is the
source for the app icon in every size and format (window, taskbar,
installer, file icons), the activity bar icon and the start screen.

Legend for the wireframes below:

```
[Button]   [Picker ▾]   (mock) = mock badge   ●/○/◆ = rail nodes
▸ closed   ▾ open       × close               ⋯ more menu
```

---

## 4. Wireframes

### 4.0 The Keya window

```
┌ ❖  File  Edit  Selection  View  Go  Run  …        shop-api — Keya   ─ □ × ┐
├──┬──────────────┬───────────────────────────────┬─────────────────────────┤
│▤ │ EXPLORER     │ server.ts ×  limiter.ts       │ KEYA: CHAT   (mock) ◷＋⋯│
│⌕ │ ▾ shop-api   │                               │ New chat × │ ＋         │
│⑂ │   ▸ api      │  1  import { router } …       ├─────────────────────────┤
│▷ │   ▸ docs     │  2  const app = create()      │                         │
│▦ │   package…   │  3                            │  ❖ What are we working  │
│❖ │              │                               │    on?                  │
│  │              │                               │  [start cards, 4.1]     │
│  │              │                               │                         │
│⚙ │              │                               │ [input bar, 4.3]        │
├──┴──────────────┴───────────────────────────────┴─────────────────────────┤
│ ⑂ main   ⊘ 0 ⚠ 0   ❖ Keya (mock)                          Ln 3, Col 1  …  │
└───────────────────────────────────────────────────────────────────────────┘
```

- Title bar, taskbar, About box, installer and settings folder all say
  Keya and show the Keya icon. No upstream name or logo is visible.
- Left: the usual activity bar and side bar. The ❖ icon near the bottom
  of the activity bar opens **Library** (4.7).
- Right: **Chat**, open on first start. It can be hidden, resized, moved,
  or opened as an editor tab like any other view.
- Bottom: the Keya status item (4.9).
- First start uses Keya Dark or Keya Light, following the system setting.
- The Extensions view lists and installs from Open VSX.

### 4.1 Chat: start screen

```
┌ KEYA: CHAT ─────────────────── (mock)  ◷  ＋  ⋯ ┐
│ New chat ×  │ ＋                                │  session tabs
├─────────────────────────────────────────────────┤
│                                                 │
│   ❖  What are we working on?                    │
│                                                 │
│   ┌─────────────────────────────────────────┐   │
│   │ Free chat                               │   │
│   │ Ask, explore or edit. No set flow.      │   │
│   └─────────────────────────────────────────┘   │
│   ┌───────────────────┐ ┌───────────────────┐   │
│   │ Spec              │ │ Quick Spec        │   │
│   │ Requirements,     │ │ Questions first,  │   │
│   │ design, tasks     │ │ then all files    │   │
│   └───────────────────┘ └───────────────────┘   │
│   ┌───────────────────┐ ┌───────────────────┐   │
│   │ Bugfix            │ │ Plan              │   │
│   │ Describe, find    │ │ Research and plan,│   │
│   │ cause, fix        │ │ no edits          │   │
│   └───────────────────┘ └───────────────────┘   │
│                                                 │
│   Recent                                        │
│   Add rate limiter                    2 h ago   │
│   Fix flaky date test               yesterday   │
│   All history                                   │
│                                                 │
│ [input bar, see 4.3]                            │
└─────────────────────────────────────────────────┘
```

- Header: ◷ History, ＋ New chat, ⋯ menu (Export to Markdown, Open chat in
  editor, Run demo scenario, Settings).
- Picking a card sets the agent for the new session and focuses the input.
  Free chat = the Default agent.
- Typing in the input without picking a card starts a free chat.

### 4.2 Chat: conversation

```
┌ KEYA: CHAT ─────────────────── (mock)  ◷  ＋  ⋯ ┐
│ Rate limiter × │ Flaky test ◌ × │ ＋            │  ◌ = turn running
├─────────────────────────────────────────────────┤
│ ◆ Checkpoint 1 · 10:42      [Restore] [Fork]    │
│ │                                               │
│ ● You                                           │
│ │ ┌───────────────────────────────────────────┐ │
│ │ │ Add a token-bucket limiter to the server. │ │
│ │ │ [# api/server.ts]                         │ │
│ │ └───────────────────────────────────────────┘ │
│ │                                               │
│ ○ Keya · Default                                │
│ │ I'll read the server first, then add the      │
│ │ limiter as middleware.                        │
│ │                                               │
│ │ ▸ read_file     api/server.ts       ✓ allowed │
│ │ ▾ replace_text  api/server.ts       ✓ allowed │
│ │   ┌─────────────────────────────────────────┐ │
│ │   │ Input       { "path": "api/server.ts" … │ │
│ │   │ Output      1 file changed, +12 −3      │ │
│ │   │ Permission  Allowed: Auto-edit mode     │ │
│ │   └─────────────────────────────────────────┘ │
│ │                                               │
│ │ [diff card, see 4.5]                          │
│ │                                               │
│ │ The limiter is in place:                      │
│ │ ┌ ts ──────────────────────────── [Copy] ┐    │
│ │ │ const bucket = new TokenBucket(10, 1)  │    │
│ │ └────────────────────────────────────────┘    │
│ │ 1,204 in · 356 out · $0.00                    │
│ │                                               │
│ ◆ Checkpoint 2 · 10:44      [Restore] [Fork]    │
├─────────────────────────────────────────────────┤
│ ↶ Last turn changed 1 file.  [Revert] [Dismiss] │  revert bar
├─────────────────────────────────────────────────┤
│ [input bar]                                     │
└─────────────────────────────────────────────────┘
```

- Tabs: one per open session. Middle-click or × closes a tab (the session
  stays in history). A running session shows ◌; one waiting for approval
  shows a "!" mark.
- Tool row: tool name, short target, permission outcome on the right
  (✓ allowed, ✕ denied, ? waiting, – not needed). Status at the left edge:
  spinner while running, ✓ done, ✕ failed. Opens to Input / Output /
  Permission.
- Markdown: headings, lists, tables, links, inline code, fenced code with
  a language label and Copy.
- Usage line under each agent reply: tokens in, tokens out, cost.
- Checkpoint row, Restore: asks "Restore files and conversation to this
  point? Shell commands, MCP calls and your own edits are not tracked."
  [Restore] [Cancel]. In this phase it trims the mock conversation only.
- Fork: opens a new tab "Fork of <title>" holding the turns up to that
  marker.
- Revert bar: shows after any turn that changed files. Revert marks that
  turn's edits as undone and the bar becomes "Reverted 1 file."
- States. While streaming, a caret follows the text and Send becomes Stop.
  After Stop, the reply ends with "Stopped by you." On error, a block on
  the rail reads "Something went wrong: <message>" with [Retry] and
  [Copy details].

### 4.3 Input bar and its menus

```
┌─────────────────────────────────────────────────┐
│ [▣ screen.png ×] [# api/server.ts ×]            │  attachments
│ Ask Keya…   # adds context, / runs a command    │
│                                                 │
├─────────────────────────────────────────────────┤
│ [Default ▾] [mock-large ▾] [Review ▾]   ◔ 38% [➤]│
└─────────────────────────────────────────────────┘
```

Left to right: agent picker, model picker, mode menu, context meter, Send.
Send becomes [■ Stop] while a turn runs. Enter sends, Shift+Enter adds a
line.

Agent picker (disabled while a turn runs; a note says the change applies
from the next message):

```
┌ Agent ─────────────── (mock) ┐
│ Built-in                     │
│ ✓ Default                    │
│   Spec                       │
│   Quick Spec                 │
│   Bugfix                     │
│   Plan                       │
│ User                         │
│   reviewer                   │
│ Workspace                    │
│   api/migrator               │
└──────────────────────────────┘
```

Model picker:

```
┌ Model ─────────────── (mock) ┐
│ ✓ mock-large     200k ctx    │
│   mock-fast      100k ctx    │
│ ──────────────────────────── │
│ Reasoning effort             │
│ ( ) Low  (•) Medium  ( ) High│
└──────────────────────────────┘
```

Mode menu:

```
┌ Mode ──────────────── (mock) ┐
│ ✓ Review                     │
│   Pause after each editing   │
│   turn so you accept or      │
│   reject.                    │
│   Auto-edit                  │
│   File edits apply. Commands │
│   still ask.                 │
└──────────────────────────────┘
```

Context meter popover (opens on click or Enter):

```
┌ Context ───────────── (mock) ┐
│ 76,200 of 200,000 tokens 38% │
│ ▓▓▓▓▓▓▓░░░░░░░░░░░░░         │
│ System and tools     9,100   │
│ Steering             4,300   │
│ History             48,800   │
│ Attachments         12,400   │
│ Memory               1,600   │
│ Free               123,800   │
└──────────────────────────────┘
```

`#` menu. Typing `#` opens the kinds; choosing one that needs a target
shows a second, filterable list. The pick becomes a chip.

```
┌ Add context ───────── (mock) ┐      ┌ # file ──────────── (mock) ┐
│ codebase                     │      │ serv|                      │
│ file                      ▸  │  →   │ api/server.ts              │
│ folder                    ▸  │      │ api/server.test.ts         │
│ git diff                     │      │ docs/server.md             │
│ terminal                     │      └────────────────────────────┘
│ problems                     │
│ url                       ▸  │
│ code snippet                 │
│ repo map                     │
│ current file                 │
│ steering                  ▸  │
│ spec                      ▸  │
│ MCP prompt or resource    ▸  │
└──────────────────────────────┘
```

`/` menu. Typing `/` at the start of the input opens it; typing filters.

```
┌ Commands ──────────── (mock) ┐
│ Built-in                     │
│ /new       Start a new chat  │
│ /export    Save as Markdown  │
│ /compact   Summarize history │
│ /clear     Clear this chat   │
│ Steering                     │
│ /api-style  manual           │
│ /testing    auto             │
│ Skills                       │
│ /release-notes               │
└──────────────────────────────┘
```

In this phase /new and /export work; the rest insert the command and the
mock replies that it is not built yet.

Image drop. Dragging a file over the panel shows a dashed overlay "Drop
images to attach". PNG, JPEG, GIF and WebP become thumbnail chips; other
files show "Only images can be dropped here." Paste from the clipboard
works the same way.

Export. ⋯ > Export to Markdown, or /export. Opens a save dialog with
`<session title>.md`. This writes one file you choose; it is the only disk
write in the phase.

### 4.4 History list

```
┌ KEYA: CHAT ─────────────────── (mock)  ◷  ＋  ⋯ ┐
│ ← History                                       │
│ ┌─────────────────────────────────────────────┐ │
│ │ Search sessions                             │ │
│ └─────────────────────────────────────────────┘ │
│ Today                                           │
│  Add rate limiter                 Default  2 h  │
│  12 messages                     [Open] [⋯]     │
│ Yesterday                                       │
│  Fix flaky date test              Bugfix   1 d  │
│  7 messages                      [Open] [⋯]     │
│ Earlier                                         │
│  Checkout flow spec               Spec     6 d  │
│  31 messages                     [Open] [⋯]     │
└─────────────────────────────────────────────────┘
```

Row ⋯ menu: Open, Export to Markdown, Delete (asks to confirm). Search
filters by title as you type. An empty result shows "No sessions match."

### 4.5 Diff view

In chat (shown after an editing tool call):

```
┌ Changes ─────── 2 files  +14 −3 ─ [Accept all] [Reject all] ┐
│ ▾ api/server.ts          +12 −3   [Accept] [Reject] [Open]  │
│   @@ 18,6 → 18,9 ───────────────────── [Accept] [Reject]    │
│     18   import { router } from "./router"                  │
│   + 19   import { TokenBucket } from "./limiter"            │
│     20   const app = create()                               │
│   @@ 41,5 → 44,11 ──────────────────── ✓ Accepted  [Undo]   │
│   - 41   app.use(router)                                    │
│   + 44   app.use(limit(bucket))                             │
│   + 45   app.use(router)                                    │
│ ▸ api/limiter.ts  new     +2 −0    ✕ Rejected   [Undo]      │
└─────────────────────────────────────────────────────────────┘
```

- File state follows its hunks: all accepted, all rejected, or "2 of 3
  decided".
- In Review mode the turn ends with "Review 2 files to continue" pinned
  above the input until every hunk is decided. In Auto-edit mode hunks
  arrive already accepted and Undo stays available.
- Added lines, removed lines and their gutters use the theme's diff
  colors.

In the editor ([Open]):

```
 api/server.ts (before) ↔ api/server.ts (proposed) · Keya (mock)
┌──────────────────────────────┬──────────────────────────────┐
│ Accept hunk | Reject hunk                                   │
│ 18 import { router } …       │ 18 import { router } …       │
│                              │ 19 import { TokenBucket } …  │
└──────────────────────────────┴──────────────────────────────┘
 Editor title buttons: [✓ Accept file] [✕ Reject file]
```

Both sides are read-only virtual documents. Choices made here and in the
chat card stay in step, because both go through `resolveEdit` and listen
for `edit.changed`.

### 4.6 Approval prompt

Pinned above the input bar, and it takes focus. The matching tool row
shows "? waiting".

```
┌ Approval needed ───────────────────────── (mock) ┐
│ Keya wants to run a command                      │
│ ┌──────────────────────────────────────────────┐ │
│ │ npm install express-rate-limit               │ │
│ └──────────────────────────────────────────────┘ │
│ shell · in D:\work\shop-api                      │
│                                                  │
│ [Allow once] [Always allow ▾]                    │
│ [Deny once]  [Always deny ▾]                     │
└──────────────────────────────────────────────────┘
```

"Always allow" and "Always deny" open the pattern-and-scope picker in
place:

```
┌ Always allow ──────────────────────────── (mock) ┐
│ What to match                                    │
│ ( ) This exact command                           │
│     npm install express-rate-limit               │
│ (•) First two words                              │
│     npm install *                                │
│ ( ) Base command                                 │
│     npm *                                        │
│ Where it applies                                 │
│ ( ) All workspaces                               │
│ (•) This workspace                               │
│ ( ) This session only                            │
│                                                  │
│ Rule: allow shell "npm install *" in this        │
│ workspace                                        │
│                          [Back] [Save and allow] │
└──────────────────────────────────────────────────┘
```

- The pattern tiers come from the request. For a command that starts with
  sudo, env or a variable assignment, the request carries only "This exact
  command", and the picker says why.
- For file and web requests the same picker shows path or host patterns.
- After an answer the prompt closes, the tool row shows the outcome
  ("✓ allowed, always: npm install *, this workspace") and the turn goes
  on, or on Deny the agent says the call was refused.
- If several requests wait, the prompt shows "1 of 2" with the next one
  queued.

### 4.7 Library (sidebar view)

```
┌ KEYA: LIBRARY ──────────────────────── (mock) ┐
│ ▾ SPECS                            (mock)  ＋  │
│   ▾ checkout-flow            feature  3 of 7  │
│       requirements.md                         │
│       design.md                               │
│     ▾ tasks.md                    [Run all]   │
│       ✓ 1  Cart model                         │
│       ◌ 2  Price rules             running    │
│       ○ 3  Checkout endpoint        [Run]     │
│       ✕ 4  Tax lookup    failed    [Retry]    │
│       ○ 5* Property tests           [Run]     │
│   ▸ login-timeout            bugfix   0 of 3  │
│ ▾ HOOKS                            (mock)  ＋  │
│   [on ] format-on-save        FileSave        │
│   [off] guard-migrations      PreToolUse      │
│ ▾ STEERING AND SKILLS              (mock)  ＋  │
│   Steering                                    │
│     product.md                always          │
│     api-style.md              manual          │
│     testing.md                auto            │
│   Skills                                      │
│     release-notes                             │
│ ▾ MCP SERVERS                      (mock)  ＋  │
│   ● docs-search        connected   4 tools    │
│   ○ issue-tracker      disabled               │
│   ✕ db-inspector       error       [Retry]    │
│ ▾ WORKFLOWS                        (mock)  ＋  │
│   investigate          done        2 m        │
│   feature-pipeline     step 3 of 6            │
│ ▾ MEMORIES                         (mock)  ＋  │
│   ┌ Search memories ───────────────────────┐  │
│   Prefers pnpm          preference · global   │
│   API uses UTC dates    fact · repository  ×  │
└───────────────────────────────────────────────┘
```

- Sections fold. Each header has its own mock badge and a ＋ button.
- ＋ in this phase: Hooks opens the hook form (4.8). The others ask for a
  name and add a sample item to the list. Nothing is written to disk.
- Spec tasks: Run sets the task to running, then done after a short
  scripted delay; task 4 is scripted to fail so Retry can be tried. Run
  all plays the open tasks in order. `*` marks an optional task.
- Hook toggle flips enabled. Clicking a hook opens it in the form.
- MCP Retry plays connecting, then connected.
- Memory row: click opens a read-only detail (title, summary, content,
  type, scope); × deletes after a confirm. Search filters the list.
- Clicking a spec file, steering file, skill or workflow run shows a
  read-only mock preview tab.

### 4.8 Hook form (editor tab)

```
 Hook: guard-migrations · Keya (mock)
┌───────────────────────────────────────────────────┐
│ Name         [guard-migrations                 ]  │
│ Description  [Ask before touching migrations   ]  │
│ Trigger      [PreToolUse ▾]                       │
│ Matcher      [write                            ]  │
│              Tool id, category, selector or regex │
│ Action       (•) Run a command  ( ) Ask the agent │
│ Command      [node scripts/check-migration.js  ]  │
│ Timeout      [60] seconds   0 = none              │
│ Enabled      [x]                                  │
│ Save to      (•) Project  ( ) User                │
│                                [Cancel] [Save]    │
└───────────────────────────────────────────────────┘
```

- Trigger lists all 15 triggers from the spec. The matcher hint changes
  with the trigger (path regex for file triggers; hidden for triggers with
  no matcher).
- "Ask the agent" swaps Command for a Prompt box and shows "Uses model
  tokens each time it runs."
- Checks: name required and unique, timeout a whole number of 0 or more,
  matcher a valid regex when it is one. Errors show under the field.
- Save updates the mock list only.

### 4.9 Status bar

```
 … │ ❖ Keya (mock) │ …            idle
 … │ ◌ Keya: working (mock) │ …   a turn is running
 … │ ! Keya: needs approval │ …   warning background
 … │ ✕ Keya: error │ …            error background
```

Left side (it describes the whole workspace). Click focuses the chat, on
the session that needs attention first. The tooltip lists running sessions
and repeats "mock data". With several sessions the worst state wins:
error, then needs approval, then working, then idle.

### 4.10 Settings page (editor tab)

```
 Keya settings (mock)
┌───────────────────────────────────────────────────┐
│ All values on this page are mock data and reset   │
│ when the window reloads.                  (mock)  │
│                                                   │
│ General                                           │
│   Default mode          [Review ▾]                │
│   Default agent         [Default ▾]               │
│   Spec flow             [Requirements first ▾]    │
│ Model                                             │
│   Provider              Not chosen yet            │
│   Default model         [mock-large ▾]            │
│   Reasoning effort      [Medium ▾]                │
│   Show tokens and cost  [x]                       │
│ Notifications                                     │
│   When a turn ends      [x]                       │
│   When approval needed  [x]                       │
│ Context                                           │
│   Compact at            [80] % of the limit       │
│   Ignore files          [.keyaignore] [＋]        │
│ Memory                                            │
│   Level                 [Off ▾]                   │
│ Workflows                                         │
│   Enable workflows      [ ]                       │
│   Start one             [Only when asked ▾]       │
└───────────────────────────────────────────────────┘
```

Changes apply at once (no Save button) and go through `updateSettings`.
"Default mode" and "Default model" change what a new chat starts with, so
you can see a setting take effect.

### 4.11 Demo scenario command

"Keya: Run demo scenario" opens a quick pick:

```
┌ Run demo scenario ─────────────────────────────┐
│ Plain answer          Streams Markdown text    │
│ Answer with tools     Two read calls, then text│
│ File edit with diff   Proposes a 2-file change │
│ Permission request    Asks before a command    │
│ Long task with stop   Runs until you stop it   │
│ Error                 Fails part-way           │
└────────────────────────────────────────────────┘
```

The scenario plays in a new chat tab named after it, so runs never mix.

### 4.12 Narrow panel (about 240 px)

```
┌ KEYA: CHAT ─ (mock) ◷ ＋ ⋯ ┐
│ Rate limi… × │ ‹ 2 more ›  │  tabs scroll, then fold
├────────────────────────────┤
│ ◆ 10:42              [⋯]   │  Restore, Fork in a menu
│ ● You                      │
│ │ Add a token-bucket       │
│ │ limiter to the server.   │
│ ○ Keya                     │
│ │ ▸ read_file         ✓    │  target and outcome text
│ │   api/server.ts          │  wrap under the name
│ │ ▸ Changes 2 files +14 −3 │
├────────────────────────────┤
│ Ask Keya…                  │
├────────────────────────────┤
│ [⚙ ▾]        ◔ 38%   [➤]   │  the three pickers fold
└────────────────────────────┘     into one menu
```

- Start-screen cards stack in one column.
- Diff lines scroll sideways inside the card; the card never widens the
  panel.
- Approval buttons stack two by two, then one per row.
- Popovers are capped to the panel width and scroll inside.

---

## 5. CoreClient interface

The only door between UI and agent. Shaped so each call maps onto ACP
later (see the table in section 6). Names are Keya's own.

```ts
export interface Disposable { dispose(): void }

export interface CoreClient extends Disposable {
  /** Must be called first. Describes what the core offers. */
  initialize(): Promise<CoreInfo>;

  /** One stream for everything the core reports. */
  onEvent(listener: (event: CoreEvent) => void): Disposable;

  // Sessions
  listSessions(query?: { search?: string }): Promise<SessionSummary[]>;
  newSession(init?: { agentId?: string }): Promise<SessionSnapshot>;
  loadSession(sessionId: string): Promise<SessionSnapshot>;
  deleteSession(sessionId: string): Promise<void>;
  exportSession(sessionId: string): Promise<{ fileName: string; markdown: string }>;
  forkSession(sessionId: string, checkpointId: string): Promise<SessionSnapshot>;

  // Turns
  /** Resolves when the turn ends. Progress arrives as events. */
  prompt(sessionId: string, blocks: PromptBlock[]): Promise<{ stopReason: StopReason }>;
  cancel(sessionId: string): Promise<void>;
  setSessionOption(
    sessionId: string, option: SessionOptionId, value: string,
  ): Promise<SessionOptions>;

  // Approvals
  answerPermission(requestId: string, answer: PermissionAnswer): Promise<void>;

  // Edits
  resolveEdit(
    sessionId: string, target: EditTarget, decision: "accept" | "reject" | "undo",
  ): Promise<void>;

  // Checkpoints
  restoreCheckpoint(sessionId: string, checkpointId: string): Promise<SessionSnapshot>;
  revertLastTurn(sessionId: string): Promise<void>;

  // Input helpers
  listMentionKinds(sessionId: string): Promise<MentionKind[]>;
  searchMentions(sessionId: string, kind: MentionKindId, query: string): Promise<MentionItem[]>;
  listCommands(sessionId: string): Promise<SlashCommand[]>;

  // Library
  getLibrary(): Promise<Library>;
  addLibraryItem(section: LibrarySection, name: string): Promise<void>;
  runSpecTask(specId: string, taskId: string | "all"): Promise<void>;
  saveHook(hook: HookDraft): Promise<Hook>;
  setHookEnabled(hookId: string, enabled: boolean): Promise<void>;
  reconnectMcpServer(serverId: string): Promise<void>;
  deleteMemory(memoryId: string): Promise<void>;

  // Settings
  getSettings(): Promise<Settings>;
  updateSettings(patch: Partial<Settings>): Promise<Settings>;
}
```

Not part of CoreClient: `MockCore.runScenario(name)`. Only the demo
command calls it, on the MockCore class directly, so no mock-only method
leaks into the interface the real core must meet.

Errors. A rejected call carries `CoreError { code, message, retryable }`.
A failure inside a turn is not a rejection: it arrives as an `error` event
followed by `turn.ended` with stop reason `error`.

---

## 6. Event types

```ts
export type CoreEvent =
  // Turn lifecycle
  | { type: "turn.started"; sessionId: string; turnId: string; prompt: PromptBlock[] }
  | { type: "turn.ended";   sessionId: string; turnId: string; stopReason: StopReason }

  // Agent text
  | { type: "text.delta"; sessionId: string; turnId: string; messageId: string; text: string }

  // Tools
  | { type: "tool.started"; sessionId: string; turnId: string; call: ToolCall }
  | { type: "tool.updated"; sessionId: string; toolCallId: string;
      status?: ToolStatus; outputDelta?: string }
  | { type: "tool.result";  sessionId: string; toolCallId: string;
      status: "completed" | "failed"; output: ToolOutput[];
      permission: PermissionOutcome }

  // Approvals
  | { type: "permission.requested"; sessionId: string; request: PermissionRequest }
  | { type: "permission.resolved";  sessionId: string; requestId: string;
      outcome: PermissionOutcome }

  // Edits
  | { type: "edit.proposed"; sessionId: string; turnId: string; edit: EditSet }
  | { type: "edit.changed";  sessionId: string; edit: EditSet }

  // Checkpoints and usage
  | { type: "checkpoint.created"; sessionId: string; checkpoint: Checkpoint }
  | { type: "usage"; sessionId: string; usage: Usage }

  // Errors
  | { type: "error"; sessionId?: string; turnId?: string; error: CoreError }

  // Lists the UI mirrors
  | { type: "session.changed"; session: SessionSummary }
  | { type: "sessions.changed" }
  | { type: "library.changed"; section: LibrarySection }
  | { type: "settings.changed"; settings: Settings };
```

Order rules the UI may rely on, and tests check:

1. `turn.started` comes first and `turn.ended` last for a turn; exactly
   one of each.
2. `checkpoint.created` for the prompt marker comes right after
   `turn.started`.
3. A tool call is `tool.started`, any number of `tool.updated`, then one
   `tool.result`.
4. `permission.requested` comes after its `tool.started` and before its
   `tool.result`. The turn does not move on until `answerPermission` or
   `cancel`.
5. After `cancel`, open tool calls get a failed `tool.result`, open
   requests get `permission.resolved` (cancelled), then `turn.ended` with
   `cancelled`.
6. `usage` arrives at least once per turn, before `turn.ended`.

How this maps to ACP when the real core arrives:

| CoreClient | ACP |
|------------|-----|
| initialize | `initialize` |
| newSession / loadSession / listSessions / deleteSession | `session/new`, `session/load`, `session/list`, `session/delete` |
| prompt, its `stopReason` | `session/prompt`; same five stop reasons, plus Keya's `error` |
| cancel | `session/cancel` |
| setSessionOption | `session/set_config_option` (categories mode, model, thought level) |
| text.delta | `session/update` `agent_message_chunk` |
| tool.started / tool.updated / tool.result | `tool_call`, `tool_call_update` |
| edit.proposed | tool call content of type `diff` (path, oldText, newText); hunk ids in `_meta` |
| permission.requested, answerPermission | `session/request_permission` and its reply; the four option kinds match one to one |
| usage | `usage_update` (used, size, cost); the per-source breakdown in `_meta` |
| session.changed | `session_info_update`, `config_option_update` |
| checkpoints, fork, edits, library, settings, mentions, commands | Keya methods under `_keya/` |

---

## 7. Data shapes

```ts
export interface CoreInfo {
  version: string;
  /** Which areas are mock. Drives every mock badge. */
  mocked: Record<MockArea, boolean>;
  agents: AgentInfo[];
  models: ModelInfo[];
  modes: ModeInfo[];
  promptCapabilities: { image: boolean };
}
export type MockArea =
  | "chat" | "models" | "agents" | "modes" | "context" | "mentions" | "commands"
  | "permissions" | "edits" | "checkpoints" | "history" | "specs" | "hooks"
  | "steering" | "skills" | "mcp" | "workflows" | "memories" | "settings";

export interface AgentInfo { id: string; name: string; description: string;
  group: "builtin" | "user" | "workspace" }
export interface ModelInfo { id: string; name: string; contextLimit: number;
  efforts: Effort[] }
export interface ModeInfo  { id: "review" | "auto-edit"; name: string; description: string }
export type Effort = "low" | "medium" | "high";

export type SessionOptionId = "agent" | "model" | "mode" | "effort";
export interface SessionOptions { agentId: string; modelId: string;
  modeId: ModeInfo["id"]; effort: Effort }

export interface SessionSummary {
  id: string; title: string; updatedAt: string; messageCount: number;
  status: "idle" | "running" | "needs-approval" | "error";
  options: SessionOptions;
}
export interface SessionSnapshot {
  summary: SessionSummary;
  turns: Turn[];
  checkpoints: Checkpoint[];
  usage: Usage;
}
export interface Turn {
  id: string;
  prompt: PromptBlock[];
  items: TurnItem[];              // in display order
  stopReason?: StopReason;
  usage?: TurnUsage;
  revertible: boolean;            // true when the turn changed files
}
export type TurnItem =
  | { kind: "text"; messageId: string; markdown: string }
  | { kind: "tool"; call: ToolCall; output?: ToolOutput[]; permission?: PermissionOutcome }
  | { kind: "edit"; edit: EditSet }
  | { kind: "error"; error: CoreError };

export type PromptBlock =
  | { type: "text"; text: string }
  | { type: "image"; mimeType: string; data: string; name: string }   // base64
  | { type: "mention"; kind: MentionKindId; label: string; ref: string };

export type StopReason =
  | "end_turn" | "cancelled" | "max_tokens" | "max_turn_requests" | "refusal" | "error";

export type ToolCategory = "read" | "write" | "shell" | "web" | "subagent";
export type ToolStatus = "pending" | "running" | "completed" | "failed";
export interface ToolCall {
  id: string; toolId: string; category: ToolCategory;
  title: string;                  // short target shown on the row
  input: unknown;                 // shown as JSON
  status: ToolStatus;
}
export type ToolOutput =
  | { type: "text"; text: string }
  | { type: "edit"; editId: string };

export type Capability =
  | "fs_read" | "fs_write" | "shell" | "web_fetch" | "web_search"
  | "mcp" | "subagent" | "skill" | "plugin" | "sandbox_network";
export type PermissionOptionKind =
  | "allow_once" | "allow_always" | "deny_once" | "deny_always";
export type PermissionScope = "all-workspaces" | "workspace" | "session";

export interface PermissionRequest {
  id: string; toolCallId: string; capability: Capability;
  headline: string;               // "Keya wants to run a command"
  subject: string;                // the command, path or URL
  location?: string;              // working folder
  options: PermissionOptionKind[];
  /** Tiers for "Always". One entry means no choice of tier. */
  patterns: { tier: "exact" | "two-words" | "base"; pattern: string }[];
  patternNote?: string;           // why tiers are missing
  scopes: PermissionScope[];
}
export type PermissionAnswer =
  | { kind: "allow_once" | "deny_once" }
  | { kind: "allow_always" | "deny_always"; pattern: string; scope: PermissionScope };

export type PermissionOutcome =
  | { state: "not-needed" }
  | { state: "allowed" | "denied";
      by: "user-once" | "user-always" | "rule" | "mode";
      detail?: string }           // rule or pattern text
  | { state: "cancelled" };

export interface EditSet { id: string; toolCallId: string; files: EditFile[] }
export interface EditFile {
  path: string; change: "modify" | "create" | "delete";
  oldText: string | null; newText: string;
  hunks: EditHunk[];
}
export interface EditHunk {
  id: string;
  oldStart: number; oldLines: number; newStart: number; newLines: number;
  lines: { op: " " | "+" | "-"; text: string }[];
  state: "pending" | "accepted" | "rejected";
}
export type EditTarget =
  | { editId: string }                                  // all files
  | { editId: string; path: string }                    // one file
  | { editId: string; path: string; hunkId: string };   // one hunk

export interface Checkpoint {
  id: string; turnId: string; index: number; createdAt: string;
}

export interface Usage {
  contextUsed: number; contextLimit: number;
  breakdown: { source: ContextSource; tokens: number }[];
  lastTurn?: TurnUsage;
}
export type ContextSource =
  | "system" | "steering" | "history" | "attachments" | "memory";
export interface TurnUsage { inputTokens: number; outputTokens: number;
  cost: { amount: number; currency: string } }

export interface CoreError { code: string; message: string; retryable: boolean }

export type MentionKindId =
  | "codebase" | "file" | "folder" | "git-diff" | "terminal" | "problems" | "url"
  | "snippet" | "repo-map" | "current-file" | "steering" | "spec" | "mcp";
export interface MentionKind { id: MentionKindId; label: string; needsTarget: boolean }
export interface MentionItem { label: string; detail?: string; ref: string }
export interface SlashCommand { name: string; description: string;
  group: "builtin" | "steering" | "skill" }

export type LibrarySection =
  | "specs" | "hooks" | "steering" | "skills" | "mcp" | "workflows" | "memories";
export interface Library {
  specs: Spec[]; hooks: Hook[]; steering: SteeringFile[]; skills: Skill[];
  mcpServers: McpServer[]; workflowRuns: WorkflowRun[]; memories: Memory[];
}
export interface Spec { id: string; name: string; kind: "feature" | "bugfix";
  files: string[]; tasks: SpecTask[] }
export interface SpecTask { id: string; number: string; title: string; optional: boolean;
  status: "todo" | "running" | "done" | "failed" }
export type HookTrigger =
  | "SessionStart" | "SessionEnd" | "PromptSubmit" | "PreToolUse" | "PermissionRequest"
  | "PostToolUse" | "FileCreate" | "FileSave" | "FileDelete" | "PreTask" | "PostTask"
  | "PreCompact" | "PostCompact" | "SubagentStop" | "Stop";
export interface Hook {
  id: string; name: string; description: string; trigger: HookTrigger; matcher: string;
  action: { type: "command"; command: string } | { type: "agent"; prompt: string };
  timeoutSec: number; enabled: boolean; scope: "project" | "user";
}
export type HookDraft = Omit<Hook, "id"> & { id?: string };
export interface SteeringFile { id: string; name: string;
  inclusion: "always" | "fileMatch" | "manual" | "auto"; scope: "project" | "user" }
export interface Skill { id: string; name: string; description: string }
export interface McpServer { id: string; name: string; toolCount: number;
  status: "connected" | "connecting" | "disabled" | "error"; error?: string }
export interface WorkflowRun { id: string; recipe: string; startedAt: string;
  status: "running" | "paused" | "done" | "failed"; progress: string }
export interface Memory { id: string; title: string; summary: string; content: string;
  type: "preference" | "fact"; scope: "global" | "repository" }

export interface Settings {
  defaultMode: ModeInfo["id"]; defaultAgentId: string; defaultModelId: string;
  effort: Effort; specFlow: "requirements-first" | "design-first";
  showUsage: boolean; notifyTurnEnd: boolean; notifyApproval: boolean;
  compactAtPercent: number; ignoreFiles: string[];
  memoryLevel: "off" | "use" | "use-and-create";
  workflowsEnabled: boolean;
  workflowStart: "when-asked" | "large-tasks" | "as-much-as-possible";
}
```

File formats: none in this phase. Nothing is stored. Sessions, library
items and settings live in MockCore's memory and reset on window reload.

---

## 8. Demo scenarios

Each is a timed list of events in `mock/scenarios/`. Text streams in small
chunks so the caret, scroll-follow and Stop can be judged.

| Scenario | Script | What to look for |
|----------|--------|------------------|
| Plain answer | turn.started, checkpoint, text.delta × n (headings, list, table, link, fenced code), usage, turn.ended(end_turn) | Markdown, code block Copy, usage line, context meter moves |
| Answer with tools | text, tool `find_files` (completed), tool `read_file` (streams output via tool.updated, completed), text, usage, end_turn | Rows go spinner → ✓, cards open to Input / Output / Permission |
| File edit with diff | text, tool `replace_text` + edit.proposed (2 files, 3 hunks, one new file), text, end_turn | Diff card, per-file and per-hunk buttons, editor diff, Review banner, Revert bar |
| Permission request | text, tool `run_shell` started, permission.requested, waits; Allow → output streams, completed; Deny → failed and a short reply | All four buttons, the pattern-and-scope picker, status bar "needs approval", notification |
| Long task with stop | ten tool calls a few seconds apart with text between, about 60 s | Stop ends it: open call fails, "Stopped by you.", turn.ended(cancelled); tab and status bar show working until then |
| Error | text, tool `web_fetch` started, error (retryable), tool.result failed, turn.ended(error) | Error block, Retry replays the scenario, status bar error state |

A notification is shown when a turn ends or needs approval while the chat
is not visible (governed by the two settings).

---

## 9. Mock badge rule

One `MockBadge` component: a small dashed pill reading "mock". It renders
when `CoreInfo.mocked[area]` is true, so a later phase turns a badge off by
flipping one flag in the real core's `initialize` reply.

Places it appears in Phase 1 (all areas are mock):

- Chat view title, and the title of the chat editor tab.
- Every picker, menu and popover header: agent, model, mode, context,
  `#`, `/`.
- Approval prompt and the pattern-and-scope picker.
- Diff card header and the editor diff tab title.
- History list header.
- Library view title and each of its six section headers.
- Hook form and settings page titles, plus the settings banner.
- Status-bar item text and tooltip.
- Notifications: text ends with "(mock)".
- Read-only preview tabs opened from the Library.

A test walks every screen's rendered output and fails if a surface listed
here has no badge.

---

## 10. Keyboard use

- Every control is a real button, input or link; Tab order follows reading
  order; focus is always visible (theme focus color).
- Menus and pickers: Up / Down move, Enter picks, Esc closes and returns
  focus to the opener, typing filters where a filter exists.
- Session tabs: Left / Right move between tabs, Delete closes, Enter opens.
- Input: Enter sends, Shift+Enter new line, Esc stops a running turn when
  the input is empty, Up in an empty input recalls the last prompt.
- `#` and `/` menus open from typing and work without leaving the input.
- Approval prompt takes focus when it appears; Tab moves across the four
  buttons; Esc does nothing (an approval needs an explicit answer).
- Tool rows and sections: Enter or Space folds and unfolds.
- Diff card: each hunk's Accept / Reject are in Tab order; the editor
  diff's actions are also in the command palette.
- Commands (all in the palette, no default key bindings so nothing of
  yours is overridden): Keya: Focus chat, New chat, Open chat in editor,
  Show history, Stop, Export chat to Markdown, Open settings, Run demo
  scenario.
- Screen readers: streaming text is a polite live region announced per
  sentence, not per chunk; status changes (running, needs approval, error)
  are announced once.

---

## 11. Tests

Unit (Vitest):

- MockCore: each scenario emits the expected events in an order that
  meets the six rules in section 6; cancel at any point ends cleanly;
  permission answers lead to the right branch; session, library and
  settings calls behave.
- Chat state reducer: events in, view state out (streaming joins, tool
  status, edit states, checkpoints, usage, error, restore, fork).
- Bridge: call / result / event round trip, error passing, unknown method.
- Components (Testing Library, jsdom): start screen, tabs, history search
  and delete, Markdown and code block, tool card, input bar and each menu,
  image drop filter, diff card per file and per hunk, approval prompt and
  picker (including the single-tier case), checkpoint row, revert bar,
  library sections, spec task runs, hook form checks, memory list,
  settings page.
- Keyboard: each menu and the approval prompt driven by keys only.
- Mock badge coverage test (section 9).
- Narrow layout: components render at 240 px with no overflow of the
  root (checked by class and structure, since jsdom does not lay out).

Branding (Node's built-in test runner, plain file checks, no build
needed; in `keya/branding/test/`, 51 tests, written and passing):

- `product.json`: every name and id field says Keya; no field still holds
  an upstream product name; the gallery points at Open VSX; the data
  folder is not `.keya`.
- Icons: every icon file the build expects exists, has the right format
  and sizes, and differs from the upstream file it replaced.
- Themes: both theme files parse, match the palettes they are generated
  from, cover every startup color the app paints before a theme loads,
  and pass the text contrast check. From B1 on they must also define
  every color the Keya UI uses.

In the running app (the fork's integration test runner): the Keya module
activates, both views and all commands are registered, the status-bar
item exists, the demo command runs a scenario to its end.

Upstream's own test suites are not part of "all automated tests passing".
They are large, belong to upstream, and are run only when Keya changes an
upstream source file under `src/`.

Manual: your checklist goes in docs/phases/phase-1.md at the end of the
phase (app name and icon everywhere, both Keya themes, scenarios, every
control, high contrast, narrow panel, keyboard only, mock badges).

---

## 12. Docs checked, and what is still unverified

Read before writing this note:

- ACP protocol pages (overview, prompt turn, tool calls, session setup,
  session modes, config options, session list, extensibility). Confirmed:
  method names, the `session/update` variants used above, tool call
  status and content shapes, the four permission option kinds, the five
  stop reasons, the `_` prefix rule for custom methods and `_meta` for
  extra fields. ACP now prefers config options over modes, so
  `setSessionOption` follows that shape.
- Editor API docs (contribution points, web view guide, sidebar and
  status-bar guidelines, theme colors). Confirmed: an editor-tab web view
  is a separate panel from a side-bar view; theme colors reach web views
  as CSS variables with body classes for light, dark and high contrast;
  status-bar placement and the warning / error background guidance.
- Upstream build guide and release page. Confirmed: latest stable release
  1.149.0; Node 22 or newer, pnpm 11, Python for native modules, C++
  build tools with Spectre-mitigated libraries on Windows; `pnpm install`,
  `npm run watch`, `scripts\code.bat`; the source build has no extension
  gallery; the Open VSX gallery block for `product.json`.

Now that the upstream source is in the repository, these are checked in
the source itself before the code that uses them:

- How a built-in module places a view in the side bar opposite the
  explorer by default.
- Side-bar web views: registering a provider, keeping state while hidden.
- The web view Content-Security-Policy rules.
- The diff command and virtual document providers.
- CodeLens (for the per-hunk actions in the editor diff).
- Status-bar item color identifiers.
- How `product.json` sets default settings, and the settings that turn
  upstream's own AI features off.
- Parts of the ACP schema the fetch cut off (full `ToolCallUpdate`, slash
  command and plan update shapes). None of these change the interface
  above; they only matter for the later ACP adapter.
