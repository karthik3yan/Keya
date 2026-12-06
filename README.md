# Keya

Keya is an agentic coding environment: a desktop code editor with its own
agent built in.

<img src="keya/branding/preview/keya-icon-512.png" alt="Keya icon" width="96">

This repository builds the Keya desktop app. It is under active
development; see [docs/STATUS.md](docs/STATUS.md) once the first phase is
complete, and [docs/phases/](docs/phases/) for what each phase delivers.

## Start here

| I want to | Read |
|-----------|------|
| Build and run Keya from source | [docs/building.md](docs/building.md) |
| See what Keya will do | [docs/keya-spec.md](docs/keya-spec.md) |
| See the current phase's design | [docs/phases/phase-1-design.md](docs/phases/phase-1-design.md) |
| Know what Keya changed in the editor base | [docs/upstream.md](docs/upstream.md) |
| Work on Keya with a coding agent | [AGENTS.md](AGENTS.md) |

## Where Keya's own code lives

| Folder | What |
|--------|------|
| `extensions/keya/` | The Keya UI: chat, library, settings (from Phase 1, step B1) |
| `extensions/theme-keya/` | Keya Dark and Keya Light themes |
| `keya/branding/` | Icon artwork, color palettes, and the scripts that generate every icon and theme file |
| `keya/scripts/` | Build helpers |
| `docs/` | Keya documentation |
| `product.json` | App name, ids, extension gallery |

Everything else is the editor base.

## Built on Code OSS

Keya's desktop app is a fork of
[Code OSS](https://github.com/microsoft/vscode), the open-source editor
base published by Microsoft under the MIT licence. Keya is not affiliated
with, sponsored by or endorsed by Microsoft. The upstream licence is kept
in [LICENSE.txt](LICENSE.txt) and third-party notices in
[ThirdPartyNotices.txt](ThirdPartyNotices.txt).

Extensions come from [Open VSX](https://open-vsx.org).

## Licence

MIT. See [LICENSE.txt](LICENSE.txt).
