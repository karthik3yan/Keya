# Building and running Keya

There are two ways to get a running Keya on Windows 11 x64.

| Way | Needs administrator rights | Use it when |
|-----|---------------------------|-------------|
| **A. Build in the cloud, run here** | No | You cannot install the C++ build tools on this machine. |
| **B. Build on this machine** | Yes, once, to install the C++ build tools | You can install them, or IT can do it for you. Fastest loop for changes to the editor base. |

Compiling Keya needs Microsoft's C++ build tools and a Windows SDK. Their
installer always asks for administrator rights; there is no per-user
install. A copy unpacked by hand is not recognised by the build, so that
is not a way around it. Way A avoids the problem: a hosted Windows machine
does the compiling, and the result is a plain folder that runs without
installing anything.

## A. Without administrator rights

### What happens

1. The repository lives on GitHub.
2. The workflow `.github/workflows/keya-build.yml` builds Keya on a hosted
   Windows machine and publishes a zip.
3. You download the zip, unzip it into `.build\keya\app`, and start it
   with `.\keya\scripts\run-keya.ps1`.

The workflow works: a build takes about 12 minutes and the zip is about
350 MB. The launcher has not been run against a real build yet.

### One-time setup

1. Have a GitHub account and create an empty repository for Keya.
   - Private: only you see the code. The free plan includes a monthly
     allowance of build minutes (Windows minutes count double) and a small
     amount of artifact storage. Check GitHub's pricing page for the
     current numbers. The workflow keeps each build for 5 days only, to
     stay inside the storage allowance.
   - Public: anyone can see the code; hosted builds are free.
2. Commit the work and push the `keya` branch to that repository.

### Each build

1. Start the build. It never starts on an ordinary push. Either:
   - on GitHub: **Actions** > **Keya build (Windows)** > **Run workflow**,
     or
   - push a tag whose name starts with `keya-build-`:
     `git tag keya-build-7; git push origin keya-build-7`

   If a build fails, the run page shows the reason as error notes at the
   top, so the full log rarely needs opening.
2. When it finishes, open the run and download the artifact
   `Keya-win32-x64-<commit>`.
3. Unzip it. Inside is `Keya-win32-x64-<commit>.zip`; unzip that into
   `.build\keya\app`, so that `.build\keya\app\Keya.exe` exists. Delete
   the old contents of that folder first.
4. Start it:

   ```powershell
   .\keya\scripts\run-keya.ps1
   ```

Windows may show a "Windows protected your PC" notice the first time,
because the build is not code-signed: choose **More info** > **Run
anyway**. If your organisation blocks unsigned programs outright, this
route will not work on this machine and Way B (through IT) is the only
one.

### Day-to-day work on the Keya UI

You do not need a new build for UI work. `run-keya.ps1` tells Keya to
load the Keya UI module straight from `extensions\keya` in this
repository. Change the UI, reload the Keya window (Ctrl+R), see it.

You need a new cloud build only when one of these changes:

- `product.json`, the icons or the themes
- anything under `src/`, `build/` or the upstream built-in modules
- the upstream release Keya is based on

## B. On this machine

Sections 1 and 2 follow the upstream build guide for release 1.149.0; the
commands were checked against it on 2026-12-06.

## 1. One-time setup

### Check what is missing

In PowerShell, from the repository folder:

```powershell
.\keya\scripts\check-prereqs.ps1
```

It changes nothing. It lists each requirement as `[ ok ]` or `[MISSING]`.

### What is needed and why

| Requirement | Why | How |
|-------------|-----|-----|
| Node 24.22.3 | Runs the build. The exact version is pinned by upstream in `.nvmrc`. | Automatic. `env.ps1` (below) keeps a copy inside the repository in `.build\keya\node`. Your system-wide Node is not touched. |
| pnpm 12.16.0 | Installs dependencies. Pinned in `package.json`. | Automatic, through Corepack, which ships with Node. |
| Git | Source control and merging upstream releases. | Git for Windows. |
| Python 3.9 or newer | Compiling native modules. Upstream names no exact version; 3.12 is a safe choice. | `winget install --id Python.Python.3.12 -e` then, in a new window, `python -m pip install setuptools` |
| C++ build tools, Spectre-mitigated libraries, Windows SDK | Compiling native modules (terminal, file watcher, storage, keyboard and others). | See below. |

### C++ build tools

This is the one step that needs an administrator PowerShell window. If
you have no administrator rights, this is the command to send to IT; it
is a one-time install. It is the command from the upstream build guide. It installs the standalone
Build Tools next to any Visual Studio you already have and does not change
them. It is a download of several gigabytes.

```powershell
winget install --id Microsoft.VisualStudio.BuildTools -e --source winget --override "--add Microsoft.VisualStudio.Component.Windows11SDK.26100 --add Microsoft.VisualStudio.Workload.VCTools --add Microsoft.VisualStudio.Component.VC.Runtimes.x86.x64.Spectre --add Microsoft.VisualStudio.Component.VC.ATL.Spectre --add Microsoft.VisualStudio.Component.VC.ATLMFC.Spectre"
```

If you would rather add to an existing Visual Studio: open Visual Studio
Installer, choose Modify, tick the workload "Desktop development with
C++", and under Individual components tick these three for "Latest MSVC":

- C++ Spectre-mitigated libraries for x64/x86
- C++ ATL with Spectre mitigations for x64/x86
- C++ MFC with Spectre mitigations for x64/x86

Then run `check-prereqs.ps1` again. Every line should say `[ ok ]`.

### Rules about folders

- The repository path must have no spaces. `D:\Workspace\Projects\Keya`
  is fine.
- Your Windows user profile path must use only plain ASCII characters.

## 2. Build and run

Open PowerShell in the repository folder. Every new window starts with
the first line.

```powershell
. .\keya\scripts\env.ps1      # note the leading dot: Keya's Node for this window
corepack pnpm install         # first time, and after pulling new code
npm run watch                 # compiles, then keeps compiling as files change
```

Wait until the watch output says compilation has finished. Leave it
running. In a second PowerShell window:

```powershell
. .\keya\scripts\env.ps1
.\scripts\code.bat
```

Keya starts. Run from source, it calls itself "Keya Dev" and keeps its
settings in `%USERPROFILE%\.keya-app-dev`, apart from an installed Keya
and from any other editor on the machine.

The first `pnpm install` downloads a lot and compiles native modules, and
the first compile is slow too. Neither has been timed on this machine
yet. Upstream recommends at least 4 cores and 8 GB of memory.

## 3. Tests

Branding checks (name, ids, gallery, icons, themes, text contrast). Fast,
and they need no build:

```powershell
cd keya\branding
node --test
```

## 4. Changing the icon or the colors

The icon and both themes are generated. Do not edit the output files.

| To change | Edit | Then run, in `keya\branding` |
|-----------|------|------------------------------|
| App icon | `keya-icon.svg` | `npm install` (first time), then `node build-icons.mjs` |
| The flat mark (empty-editor watermark) | `keya-mark.svg` | `node build-icons.mjs` |
| Theme colors, syntax colors | the palettes at the top of `build-themes.mjs` | `node build-themes.mjs` |

Then run `node --test`. The tests fail if any text color drops below a
4.5:1 contrast ratio, or if a generated file is out of date.

## 5. When something goes wrong

| Symptom | Fix |
|---------|-----|
| "not a valid Electron app" when starting | The compile has not finished. Wait for `npm run watch`. |
| "Spectre-mitigated libraries are required" during install | The three Spectre components are missing from the Visual Studio instance the build picked. Add them, delete `%USERPROFILE%\AppData\Local\node-gyp`, and install again. |
| Install fails part-way | Fix the cause it names, then run `corepack pnpm install` again; it continues where it stopped. If it keeps failing, delete the `node_modules` folder in the repository root and install again. Do not use `git clean` to reset: it deletes every file that is not committed yet, which can include your own work. |
| `node` reports version 20 | You skipped `. .\keya\scripts\env.ps1` in this window. |

## 6. Moving to a newer upstream release

See [upstream.md](upstream.md).
