# Keya project brief

Keya is an original agentic coding environment. The full feature spec is
docs/keya-spec.md. Its ground rules and architecture apply. Ignore its
"Build order" and "For every phase deliver" sections; I give you one phase
at a time.

## What this repository is
Keya is its own desktop app, not an add-on for another editor. This
repository is a fork of Code OSS (the MIT-licensed open-source editor
base), rebranded as Keya with its own name, icon and theme.
- Upstream: https://github.com/microsoft/vscode, git remote `upstream`.
  The pinned upstream release is recorded in docs/upstream.md.
- Branches: `keya` is the working branch. `code-oss` holds untouched
  upstream snapshots, one commit per release; never commit Keya work
  there.
- This machine cannot compile Keya (no C++ build tools, no administrator
  rights). Builds come from the hosted workflow
  `.github/workflows/keya-build.yml`; see docs/building.md, way A.
- Keya's own code lives in a few places only, so upstream updates merge
  cleanly:
  - `extensions/keya/`: the Keya UI (chat, library, settings), shipped
    inside the app as a built-in module.
  - `extensions/theme-keya/`: the Keya light and dark themes.
  - `keya/`: Keya-only tooling and, in later phases, keya-core and
    keya-cli.
  - `docs/`: Keya documentation.
  - `product.json` and the icon files under `resources/`: branding.
- Change upstream files only when there is no other way, keep each such
  change small, and list it in docs/upstream.md.
- Upstream's own instructions for working on its source are kept in
  docs/upstream-agents.md. Follow them when editing upstream files.
- How to build and run: docs/building.md.

## How we work
- Build only what the current phase prompt names. The spec is a reference,
  not a to-do list. Do not start later features, even small ones.
- GUI first. The UI talks to the agent only through one CoreClient
  interface and its event stream. In Phase 1 that interface is backed by a
  MockCore with scripted data. Later phases replace mocked parts with the
  real keya-core without redesigning the UI.
- Any screen or control still backed by mock data shows a small "mock"
  badge, so I always know what is real.
- Before coding a phase, write a short design note (data shapes, file
  formats, events, UI changes) and wait for my OK.
- Every phase ends with: all automated tests passing (including earlier
  phases), a file docs/phases/phase-N.md (what was built, my manual test
  checklist, known gaps), and an updated docs/STATUS.md (phases done,
  what is still mocked). Then stop and wait.
- When I report test failures, fix only those, add a regression test for
  each, and stop again.
- Ask me before choosing the model provider, adding a paid dependency, or
  changing the architecture.