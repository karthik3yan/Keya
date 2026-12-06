# Build "Keya": an agentic coding environment

## Your role
You are the lead engineer building Keya, an original AI coding product.
Build it in phases and stop after each phase for my review.

## Ground rules
- Keya is an original product. Do not copy any other product's source code,
  system prompts, UI text, icons, logos, colors, layouts or documentation.
  Never use another product's name in code, UI or docs. Design Keya's
  interface and write its prompts yourself.
- Keya's desktop app is a fork of Code OSS, the MIT-licensed open-source
  editor base. Keep its licence notices. Remove its branding: Keya ships
  under its own name, icon and theme. The upstream project may be named
  only where that is needed: licence and attribution text, upstream file
  and API names we cannot change, and developer docs about the fork.
- Use open standards where they exist: Model Context Protocol (MCP), Agent
  Skills (SKILL.md), AGENTS.md, Agent Client Protocol (ACP), Agent Plugins,
  EARS requirement syntax, Open VSX for editor extensions. Keya's
  extension gallery is Open VSX only.
- Before using any SDK, protocol or editor API, read its current official
  documentation, or the upstream source in this repository. Do not rely
  on memory for API shapes.
- TypeScript, strict mode. Every module gets unit tests. Every phase ends
  with a passing test suite and a manual test script.
- Ask me before: choosing the model provider, adding a paid dependency, or
  changing this architecture.

## Architecture
One repository: a fork of Code OSS that builds the Keya desktop app, with
three Keya parts inside it:
1. keya-core (`keya/core/`): the agent harness. A standalone Node process
   with no editor imports. Owns the conversation loop, tools, context
   assembly, permissions, hooks, model calls, sessions and storage.
   Clients talk to it over stdio with ACP (JSON-RPC); Keya-only methods
   live under _keya/.
2. Keya desktop app: the Code OSS fork itself, rebranded (name, icon,
   theme, Open VSX gallery), plus the Keya UI in `extensions/keya/`,
   shipped inside the app as a built-in module. Pure client: UI, editor
   integration, diffs. It may replace core tools with editor-native ones
   (edits through the editor API, diagnostics, symbols, rename). Because
   Keya owns the app, the UI may use editor APIs and layout defaults that
   an add-on for someone else's editor could not.
3. keya-cli (`keya/cli/`): terminal client, interactive and headless
   (late phase).
Rule: every capability lives in keya-core so all clients behave the same.
Rule: Keya code stays in its own folders; changes to upstream files are
few, small and listed in docs/upstream.md, so upstream releases can be
merged.

Model layer: a Provider interface (streaming chat with tool calls, image
input, token counting, context limit). One provider first, with my API key
in the OS keychain; others pluggable. Model picker, reasoning-effort
setting, and per-prompt token and cost display. Optional later: an "auto"
choice that routes each task to a suitable model.

Config scopes:
- Project: .keya/ in the repo (steering, specs, agents, hooks, skills,
  workflows, settings/). Committed and shared.
- User: ~/.keya/ (same folders, plus settings/ and memories/).
- Workspace trust and per-workspace permission rules live in
  ~/.keya/workspaces/<hash of root path>/, outside the repo, so a cloned
  repo can never grant itself anything.
Project beats user on name clashes. Permissions merge differently (2).

## The agent loop (keya-core)
Each turn:
1. Assemble context: prompt, history, steering, attachments, recalled
   memories. Run PromptSubmit hooks.
2. Call the model; receive text and/or tool calls.
3. Per tool call: ignore-file check, permission rules, PreToolUse hooks
   (may block or rewrite input), then ask me if the result is "ask".
4. Execute. Run PostToolUse and file hooks.
5. Feed results back; repeat until the model stops. Run Stop hooks.
6. Compact when context nears the limit.
Stream events to the client: text delta, tool start/result, permission
request, checkpoint, usage.

## Built-in tools
read_file (text and images), list_dir, find_files, search_text (regex),
write_file, append_file, replace_text (exact match), delete_file,
run_shell (with background flag), process_start / stop / list / output for
dev servers, web_search, web_fetch (10 MB and 30 s limits, text only),
run_subagent, load_context (activate a skill or steering file),
code_symbols (tree-sitter outline, symbol search, pattern search; LSP
references, definition, rename, diagnostics when the client provides
them), create_hook, save_artifact, memory tools.
Tool categories: read, write, shell, web, subagent.
Selectors: @builtin, @mcp, @<server>, @<server>/<tool>, *.

## Features

### 1. Chat and editor integration
- Chat panel, shown by default in the side bar opposite the file explorer
  and dockable into the editor area. Sessions as tabs, searchable
  history, restore and delete, export to Markdown.
- Start screen: free chat or pick a built-in agent (Spec, Quick Spec,
  Bugfix, Plan).
- Input bar: model picker, agent picker, permission-mode menu, context
  meter with breakdown by source, stop button. Accept dropped images.
- # mentions: codebase, file, folder, git diff, terminal, problems, url,
  code snippet, repo map, current file, steering, spec, MCP prompt or
  resource.
- / commands: built-ins plus every manual or auto steering file and skill.
- Inline diffs with accept or reject per file and per hunk. A tool card
  per call showing input, output and permission outcome.
- Intent detection: questions get answers without edits.
- Background dev servers with a process list.
- Notification when a turn ends or needs approval.
- Reply in the language I write in.
- Sidebar view listing specs, hooks, steering and skills, MCP servers,
  workflow runs, memories. Status-bar agent indicator.
- Source-control pane button that drafts a commit message from the diff.
- Several chats may run at once; warn when two could edit the same files
  and suggest a git worktree.

### 2. Permission modes and rules
Modes per chat: "Review" (pause after each editing turn to accept or
reject) and "Auto-edit" (file edits apply; commands still ask). Default is
a user setting. Untrusted workspaces start in Review.
Rules: permissions.yaml at user scope and per-workspace scope (outside the
repo), plus agent-profile rules and in-memory session rules.
- Rule = capability + match globs + optional exclude globs + effect.
- Capabilities: fs_read, fs_write, shell, web_fetch, web_search, mcp,
  subagent, skill, plugin, sandbox_network. Meta: all (never includes
  sandbox_network), filesystem.
- Effects: deny > ask > allow. Strictest wins across all scopes.
- Path globs: *, **, {a,b}, [abc]; a path with no wildcard also matches
  its children. Shell, web and MCP patterns: * only.
- Parse shell commands first: split on ; && || | and check each part.
  Never treat options that launch another program as read-only. If a
  command cannot be parsed, refuse it and ask the model to rewrite it.
- Approval prompt: Allow once, Always allow, Deny once, Always deny.
  "Always" picks a pattern (exact / first two words / base command) and a
  scope (all workspaces / this workspace / this session). Offer no pattern
  tiers for sudo, env or assignment prefixes.
- Defaults with no config: read workspace files, read-only git and
  system-info commands; everything else asks.
- Hardcoded: never write Keya's own settings, permission stores or ignore
  files; always ask before writing .git/, .vscode/, or the agents, hooks,
  workflows and plugins folders.
- Workspace trust: until I trust a folder, load none of its agents,
  steering, hooks, skills, MCP config or workflows; ask before every shell
  and MCP call; allow no memory writes.
- Session presets a client may request: read-workspace, edit-workspace,
  read-all, read-only-shell, dev-shell, allow-all. Unknown preset = reject.
- Headless: nobody can answer, so "ask" behaves as deny.
- Optional late phase, "Smart approve": a model judges only the calls no
  rule settles (allow, block, or ask me) and marks what it approved.

### 3. Specs
Stored in .keya/specs/<name>/.
- Feature spec. I choose requirements-first or design-first (settable
  default). Three files, approval gate between each:
  - requirements.md: user stories with numbered acceptance criteria in
    EARS form (WHEN <condition> THE SYSTEM SHALL <behavior>).
  - design.md: architecture, components, interfaces, data models, Mermaid
    sequence and flow diagrams, error handling, testing strategy, and a
    list of correctness properties, each linked to requirement IDs.
  - tasks.md: numbered checkbox tasks citing requirement IDs and
    dependencies; property-test tasks marked optional.
- Bugfix spec: bugfix.md with three sections: Current behavior (WHEN x
  THEN the system <wrong>), Expected behavior (WHEN x THEN the system
  SHALL <right>), Unchanged behavior (WHEN x THEN the system SHALL
  CONTINUE TO <existing>). design.md holds root cause, fix approach and
  three properties: bug reproduces before, is fixed after, nothing else
  changes. tasks.md implements them with property-based tests.
- Quick spec: clarifying questions up front, then all three files with no
  gates.
- Plan agent: numbered multiple-choice questions I can answer as "1=a,
  2=b" or in free text; read-only research (file read, code symbols,
  search, web; no write, shell or MCP); a plan with problem statement,
  requirements and tasks that each end in a demoable result; on approval,
  switch to the default agent with the plan as context.
- Analyze requirements (feature specs only): reason across the whole set
  for contradictions, ambiguity, conflicting constraints, unstated
  assumptions and missing edge cases. Stream each finding as a question
  naming the requirements involved, a plain explanation and selectable
  fixes; I can pick, type my own or dismiss. Update requirements.md as I
  answer. Re-runnable.
- Correctness: generate property-based tests with the language's standard
  library for it, run hundreds of random cases, shrink failures to the
  smallest input, and on failure offer three paths: fix the code, the test
  or the requirement. Show property-to-requirement-to-task links on hover.
- Review view: comment on passages of any spec file and send all comments
  to the agent at once.
- Task runner over tasks.md: Run per task, live status, and "Run all"
  that builds a dependency graph, groups tasks into waves, runs a wave in
  parallel as sub-agents, waves in order. The agent ticks the checkboxes.

### 4. Steering
Markdown in .keya/steering/ and ~/.keya/steering/; project wins.
- "Generate foundation files": write product.md, tech.md, structure.md
  from the repo.
- Front matter `inclusion`: always (default) | fileMatch with one or more
  globs | manual (#name or /name) | auto (name + description, included
  when my request matches).
- Live references resolved at load: whole file, one line, line range,
  one-level folder listing. Show a visible marker when unresolved. They
  obey read permissions and ignore rules.
- AGENTS.md at repo root, in any subfolder and in the user steering folder
  is always included.

### 5. Hooks
JSON files in .keya/hooks/ and ~/.keya/hooks/; each holds a version and an
array of hooks: name, description, trigger, matcher, action, timeoutSec
(default 60, 0 = none), enabled.
- Triggers: SessionStart, SessionEnd, PromptSubmit, PreToolUse,
  PermissionRequest, PostToolUse, FileCreate, FileSave, FileDelete
  (agent-made changes only), PreTask, PostTask (spec tasks), PreCompact,
  PostCompact, SubagentStop, Stop.
- Matcher: regex on path for file triggers; tool id, category, selector or
  regex for tool triggers.
- Actions: "command" (run in project root, event JSON on stdin, prompt
  text also in an env var) or "agent" (send a prompt to the agent; on
  PromptSubmit append it to my prompt). Label agent actions as costing
  model usage.
- Command results: exit 0 = stdout added to context; exit 2 = block or
  deny with stderr as the reason; any other code = stderr sent to the
  agent as a hook error, and PreToolUse and PromptSubmit fail closed.
  Save output over 3,000 characters to a file and pass the path.
- PreToolUse may return a full replacement tool input; re-validate and
  re-check permissions. PermissionRequest may return allow or deny for
  that one call and can never override a deny rule. PreCompact may cancel
  compaction. SubagentStop may send the sub-agent one more instruction.
- Stop hooks may declare a confirm question with options.
- UI: list with toggles, form editor, create-by-describing in chat.

### 6. MCP
.keya/settings/mcp.json and ~/.keya/settings/mcp.json, key "mcpServers".
- Per server: command, args, env (with ${VAR} expansion), or url and
  headers for remote servers; timeout, requestTimeout, oauth settings,
  disabled, autoApprove list.
- stdio and HTTP transports; OAuth sign-in; server prompts and resources
  through # mentions; answer server elicitation requests in chat.
- Load tool schemas on demand from a compact index.
- Reject tools with names over 64 characters, invalid characters or empty
  descriptions; warn on descriptions over 10,000 characters.
- One-click install links: always show a confirmation with the full
  command, arguments, env values, or URL and header names first.
- Server list with status, reconnect on save, and a log channel.

### 7. Custom agents
JSON, or Markdown with YAML front matter (body = system prompt), in
.keya/agents/ or ~/.keya/agents/. Nested folders become name prefixes.
Fields: name, description, prompt (inline or file:// path), model, tools,
excludedTools, mcpServers, includeMcp, includePlugins, resources,
permissions.rules, hooks (inline array), welcomeMessage,
inheritDefaults (steering, skills, AGENTS.md; default true).
- resources: file:// paths or globs loaded at start (max 32 files, 50,000
  characters per file, 100,000 total, skip files over 1 MiB, leave a
  marker for anything cut); skill:// paths loaded on demand; knowledge
  bases (a folder indexed for search, optional auto-update).
- Built-in agents: Default, Spec, Quick Spec, Bugfix, Plan.
- Picker groups Built-in / User / Workspace; switching keeps history and
  applies from the next message; disabled while a turn runs. I can set a
  default agent.

### 8. Sub-agents
run_subagent starts any agent in an isolated context and returns only its
final result. Chosen by description, or named by me.
- Shared: steering, MCP servers, workspace access, permission config.
  Isolated: history, context window, spec state.
- Built-in helpers: context gatherer, general purpose, validator (checks a
  finished change against my request).
- Parallel runs; a dependency graph planned before anything starts; review
  loops (target stage, trigger text of 4+ characters, 1 to 10 iterations,
  no self or mutual loops).
- An agent may spawn only the sub-agents listed as subagent/<name> in its
  tools. Every sub-agent tool call must pass both the parent session's
  rules and its own; stricter wins; no parent rule means ask.
- Sub-agents can read memories but not write them.

### 9. Skills
Agent Skills standard. A folder with SKILL.md plus optional scripts/,
references/, assets/, in .keya/skills/, ~/.keya/skills/, and the shared
.agents/skills/ locations. Front matter: name (matches folder, lowercase,
digits, hyphens, max 64), description (max 1,024), optional license,
compatibility, metadata. Load only name and description at start, the body
on match or /name (text after the name is passed as context), reference
files only when the body points to them. Import from a Git URL or folder.

### 10. Plugins
Agent Plugins layout: plugin.json with activation keywords, skills/,
optional mcp.json. Install from a Git URL or folder. Tools and skills load
only while the conversation matches the keywords.

### 11. Workflows (opt-in setting)
Recipes: *.workflow.json / .yaml in .keya/workflows/ and
~/.keya/workflows/; project beats user beats bundled.
- Root: name, description, inputs (name to type hint), modelId,
  effortLevel, steps.
- Nodes: step (id, agent, prompt; optional artifacts, captureOutput,
  completion, modelId, effortLevel), sequence, repeat (maxIterations,
  onMaxIterations abort | continue | pause, stopCondition or stopWhen),
  parallel (branches, joinPolicy all | allSettled | any), watch (handler,
  config, pollIntervalSec, idleTimeoutSec). Unique ids, max 50 steps,
  max depth 8.
- Each step runs in its own fresh session. Steps signal with a
  send_message tool: success completes, warning pauses for my input,
  error fails, info is a progress note.
- Templates: {{previous.output}}, {{<id>.output}}, {{artifacts.<name>}},
  {{<input>}}. A producer must run before its consumer. Wrap captured
  output in delimiters a step cannot forge.
- Stop conditions: containsText, completionSignal, fileCheck (JSON file,
  dotted path, expected value).
- Watch handlers: "pull-request" (poll a PR for comments, reviews, failed
  checks, conflicts, merged or closed) and "command" (my program gets
  cursor and config on stdin, prints outcome idle | new-activity |
  terminal-state with a new cursor and payload). No model calls while
  idle.
- validate_workflow tool; plan approval before any step runs; revise
  remaining steps between step boundaries; checkpoint at node boundaries
  so runs survive restart.
- Run view: tree with status, iteration, agent, model, timing; open a
  step to read or message it; Pause, Resume, Stop, Retry failed nodes.
- Setting for how readily the agent starts one: only when asked (default)
  | large tasks | as much as possible.
- Bundled step agents: planner, coder, designer, design reviewer, review
  aggregator, PR submitter, PR responder, code reviewer.
- Bundled recipes: investigate, feature-pipeline, publish-pr.

### 12. Memory
Records: title, summary, content, type (preference | fact), scope (global
| repository), under ~/.keya/memories/. Levels: off (default), use only,
use and create. Recall relevant ones at turn start; create or refine at
turn end. View with search, sort, filter, open, delete; chat shows "memory
used / created / updated" entries; context meter has a Memory row.
Import and export as JSONL with checks for format, secrets and
duplicates. Cap 1,000.

### 13. Context management
- Compaction at 80% of the context limit (configurable): summarize goals,
  decisions, constraints, files changed, task status and next steps; keep
  at least the last 2 exchanges verbatim; reload skills and steering the
  summary dropped. /compact on demand. One-way; say so in the UI.
- Ignore files: .keyaignore with gitignore syntax at any folder level,
  plus ~/.keya/settings/keyaignore. A setting lists which ignore filenames
  apply (may include .gitignore). Block direct reads and filter search
  results.
- Codebase index: tree-sitter symbols plus embeddings or BM25,
  incremental, respecting ignore files.

### 14. Checkpoints
- Snapshot a file before any agent file tool changes it; add a marker at
  every prompt.
- Restore: files and conversation back to a marker.
- Revert: undo only the last turn's file changes.
- Fork: new session from any earlier turn, files untouched.
- State in the UI that shell, MCP and my own edits are not tracked.

### 15. Session artifacts
Durable outputs the agent saves for the session, not the repo: Markdown,
Mermaid, code, SVG, HTML (scripts disabled), images, PDF. Preview card in
chat, a per-session list, "open in editor". Stored per session outside
the project, 12 MB cap each.

### 16. Command sandbox (optional, late phase, off by default)
OS-level boundary around agent shell commands and their child processes
(Seatbelt on macOS, bubblewrap on Linux; Windows last). sandbox.json at
user and project scope: enabled, networkAccess (blocked | common
dependency hosts | open), fsMode (allow | block), mcpSandboxing for stdio
servers. A project file may only tighten the user policy. Host allow and
deny lists come from sandbox_network rules. Status-bar state: Off,
Active, Applying, Error, Unavailable.

### 17. CLI (late phase)
Interactive terminal UI on the same core: multi-line input, fuzzy search,
! to run a shell command, /save and /load a session, /usage, /model,
/memories, /hooks, /permissions, /workflow run. Headless mode: one prompt
in, result out, preset names for permissions, meaningful exit codes, for
scripts and CI.

## Out of scope for now
Cloud-hosted sessions, web and mobile clients, autonomous issue-to-PR
runs, scheduled tasks, chat-app integrations, account sync, billing,
enterprise administration, inline tab completions. Leave extension points.
Later idea: a multi-session overview screen for running several agents.

## Build order (stop after each for review)
1. Core loop, provider, file and shell tools, chat panel with streaming
   and diffs.
2. Permissions, workspace trust, modes, approval UI.
3. Sessions, history, checkpoints, compaction, ignore files.
4. Steering, context mentions, codebase index.
5. Specs: all flows, analysis, task runner, parallel waves, property tests.
6. Hooks.
7. MCP, custom agents, sub-agents, skills.
8. Plugins, memory, artifacts.
9. Workflows.
10. CLI and headless mode.
11. Command sandbox and Smart approve.

## For every phase deliver
- A short design note before coding (data shapes, file formats, events).
- Code and tests.
- A manual test script.
- A docs/ page for each user-facing feature.
Begin with the Phase 1 design note and wait for my approval.