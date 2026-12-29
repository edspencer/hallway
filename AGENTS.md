# Instructions for agents working in this repository

## Where things stand

Hallway is **released** (0.3.1 on npm at the time of writing; the history is in `CHANGELOG.md`). Milestones **v0 and v1 are built**, and
**v2 is built except its last criterion**, running everything on a real Mac (`docs/08-roadmap.md` has each
criterion's status and evidence; the acceptance runs are in `docs/11-research-notes.md`). The repository holds a
complete **specification** and the implementation: the package, build, CI and release machinery, the daemon core
(`hallway serve` and `guide`, the data home and its store, the watcher, event bus and SSE, the HTTP API, the agent
guide and `llms.txt`, the security middleware, the platform abstraction), the scanner, prober and uptime history with
hourly rollups (plugged into the core as a provider, `server/live.ts`, D35, D57), the CLI commands and managed
services (`hallway run`, launchd / systemd user units, log rotation, `doctor`), the dashboard, v1's fronted mode
(`server/proxy/`: Caddy as a user-level job, `hallway setup` / `teardown` in three tiers, doctor's networking checks;
D47, D48, D65; on macOS launchd holds 443/80 for `hallway forward`, `server/forward.ts`) and
"Lost at last reboot" (`server/lost/`, D54), and v2's MCP server (`server/mcp/`, D50–D53), the dev-server hook
(`server/hook.ts`, D51) and thumbnails: favicons, generated cards and opt-in screenshots (`server/thumbs/`, D55–D57).

Nobody who took part in the design discussion will be available to answer questions, so the spec is deliberately
exhaustive: it records decisions, their rationale, the alternatives that were rejected, verified facts, and open
questions. Before changing behaviour, read, in order:

1. `spec.md` — the hub: summary, document map, key decisions, glossary, milestones.
2. `docs/01-background.md` … `docs/11-research-notes.md`, in numeric order.

The human-facing version of the development conventions, with setup, CI and pull-request expectations, is
[CONTRIBUTING.md](CONTRIBUTING.md). How releases work: [RELEASING.md](RELEASING.md).

## Working rules

- **The spec plus the decisions log are authoritative.** Where code exists, code and `docs/09-decisions.md` win over
  the rest of the spec; fix any contradiction you find. If you disagree with a decision, record the disagreement and
  your alternative in `docs/09-decisions.md` and raise it with the author rather than silently diverging.
- **Record new decisions** in `docs/09-decisions.md` (next number, with rationale and rejected alternatives).
- **Resolve open questions explicitly**: when you settle something in `docs/10-open-questions.md`, move the outcome
  into the decisions log or the relevant doc.
- **Verify before you rely.** Items marked unverified (Safari `*.localhost`, Caddy `--resume`/trust details, HMR
  through the proxy, hook formats, anything "unverified on macOS") must be checked by experiment, and the result
  written to `docs/11-research-notes.md` with the date.
- **Build in milestone order** (`docs/08-roadmap.md`). v0 must be useful on its own with no sudo and no DNS. Check each
  milestone's acceptance criteria by running the software, not by reading the code.
- **Visual design is core scope**, not polish (`docs/05-ui.md`). Iterate on the dashboard with real screenshots.
  Colours, typefaces and radii live only in `src/theme/tokens.css`, and the provisional mark in `src/brand/` and
  `public/favicon.svg`, so the identity can be swapped in one place (D28; Q-VISUAL-IDENTITY is still open).
- **Never require root in the daemon.** Privileged steps belong only in `hallway setup` / `hallway teardown`, printed
  before they run.
- **Localhost only.** The daemon binds 127.0.0.1 and rejects non-local `Host`/`Origin` headers
  (`server/security.ts`). Don't add a `--host` flag. The only escape hatch is the development-only
  `HALLWAY_DEV_BIND` / `HALLWAY_DEV_ALLOWED_HOSTS` pair (D31): environment only, never in `--help`, never in user docs.
- **macOS and Linux, and Windows best effort.** Everything OS-specific goes behind `server/platform/` (`darwin.ts`,
  `linux.ts`, `win32.ts`; D26, D58); the rest of the server never branches on `process.platform`. Each platform's
  module uses `path.posix` or `path.win32` explicitly, so every platform's logic is tested on every OS. Anything you
  can't run on macOS from where you are goes in `docs/11-research-notes.md` as "unverified on macOS" (and on Windows,
  "unverified on a real Windows desktop"). Tests skip only what an OS genuinely lacks, with `onWindows(reason)`.
- **Keep it generic.** Examples, defaults and docs must not assume any particular employer, machine, username or
  network. Use `example.com`, `myname.internal`, `~/Code/my-app` and similar placeholders.
- Follow the conventions of the author's sibling project Local Review (https://github.com/edspencer/local-review):
  stack, data-home layout, SSE pattern, security middleware, agent guide, release process. `docs/11-research-notes.md`
  summarises the relevant internals.
- **The docs website lives in `website/`** (its own npm project). The root typecheck, tests and npm package never
  include it; CI builds it in its own job.
- Personal, machine-specific rules go in a git-ignored `CLAUDE.local.md` next to this file.

## Layout

```
server/            the daemon and CLI (Node, TypeScript ESM, Hono)
  cli.ts           `hallway` entry point (the package's bin); args.ts parses its arguments; banner.ts is what
                   `serve` prints at startup (D63)
  commands/        every other command, by name in index.ts: services.ts (run, stop, start, restart, logs, service …),
                   apps.ts (app, bookmark), busy.ts (busy, and the busy check before a service stop or restart),
                   status.ts (status, scan, claim, ignore, open), offline.ts (the scan with no daemon), lost.ts,
                   setup.ts (setup, teardown), thumbs.ts, agents.ts (mcp, hook), doctor.ts; context.ts is what they
                   share
  client.ts        the CLI's side of the HTTP API (finds the daemon on config.yaml's port, D44)
  services/        managed services: spec.ts (YAML → resolved job), resolve.ts (the PATH trap), index.ts (the
                   lifecycle and the YAML side of it), run.ts (`hallway run`), ports.ts, logs.ts, rotate.ts, probe.ts
  index.ts         the HTTP app (createApp) and startServer: store + watcher + snapshots + HTTP
  api.ts           the /api routes, the SSE route, /llms.txt, /llms-full.txt, /agent-guide.md
  views.ts         what the API returns: files merged with provider data (shared/api.ts types)
  events.ts        the event bus (emit, per-key debounced emitSoon) and the SSE handler
  watcher.ts       chokidar on the data home → store.reloadPath → bus
  providers.ts     the seam for live data: registerStateProvider (health, history, identity, observed, …)
  guide.ts         renders AGENT-GUIDE.md (with its generated file reference), llms.txt, the snippet
  security.ts      loopback-only Host/Origin/Content-Type middleware
  config.ts        package root, data home ($HALLWAY_HOME, ~/.hallway) and its layout, ports, dev overrides
  port.ts          DEFAULT_PORT (4255 = HALL), alone so vite.config.ts can import it
  live.ts          plugs the scanner, prober and uptime store into the core: one StateProvider + bus events (D35, D38)
  busy.ts          what /api/busy counts: the dashboard's local-domains setup and app operations in flight (D75)
  contract/        copied from edspencer/cli-contract reference/ (each file's header says which version): exit codes,
                   output, runtime.json (where the running daemon listens, the CLI's second place to look, D46), the
                   busy client (`hallway busy`, the 75 refusal; D75), and `update`'s sequence with what it needs:
                   install-method, registry, semver, lock, package-manager, update-check, health (D76)
  forward.ts       `hallway forward <port>` (internal): the byte pipe launchd's sockets hand connections to (D65)
  hook.ts          `hallway hook check-command`: the optional PreToolUse hook that blocks bare dev-server starts (D51)
  platform/        macOS (launchd, lsof/ps) / Linux (systemd user units, ss or /proc) / Windows (win32.ts, D58) behind one interface; the
                   listener/process parsers are pure functions tested against test/fixtures/platform/; launchd.ts and
                   systemd.ts render the job definitions (pure) and run the lifecycle verbs through a mockable runner
  store/           the one reader/writer of the YAML files: index.ts (Store), schema.ts (validation + reference),
                   yamldoc.ts (comment-preserving edits), safefs.ts (atomic writes), backups.ts, home.ts (layout)
  thumbs/          thumbnails (D13): favicon lookup (favicon.ts) and the provider for apps and bookmarks (index.ts, which
                   also picks the tier, D55); card.ts (the generated card: SVG → PNG with resvg); shots.ts and browser.ts
                   (opt-in screenshots, and the browser `hallway thumbs enable` installs into the data home, D56)
  scanner/         observed listeners: filter.ts (noise), identify.ts (cwd → project, git, worktrees), sniff.ts
                   (HTTP, then TLS), observations.ts (ids, state/observed.json, state/boot.json), claim.ts (slugs);
                   D73: forwarders.ts (port forwarders and what's behind them: docker/nerdctl/podman/kubectl), apps.ts
                   (desktop apps' ports, tools run from npx or a global install), describe.ts (answer, role, name,
                   script, labels)
  prober/          probe.ts (the TCP → health path → GET / ladder), state.ts (states, flap damping), index.ts (schedule)
  health/          uptime.ts (samples + hourly rollups in state/health.sqlite, node:sqlite), index.ts (startHealth)
  lost/            "Lost at last reboot" (D54): index.ts (what was running before the reboot and isn't now, state/lost.json),
                   actions.ts (restart once, make it a service, dismiss)
  mcp/             the MCP server (D50–D53): index.ts (`/mcp`, Streamable HTTP), tools.ts (the tools and resources; none
                   starts a process), bridge.ts (`hallway mcp`: stdio forwarded to the daemon's `/mcp`)
  proxy/           fronted mode (D47): caddy.ts (apps + config → Caddy JSON), fallback.ts (generated/fallback.html),
                   status.ts (local domains for the dashboard and the banner: `fronting`, `/api/fronting`, D63),
                   index.ts (the daemon pushes on every change), admin.ts (the admin socket), setup.ts (setup and
                   teardown: facts → plan → run), tiers.ts (D65: user / system / none, the recommendation, the
                   question), doctor.ts (networking checks), tld.ts, probe.ts, names.ts (publicUrl: every link)
  platform/fronting-*.ts  the OS-specific recipes: Linux's 443/80 redirect (nftables), trust system-wide or for the
                   user only, the resolver, removing an older macOS install's pf redirect
shared/            used by both server/ and src/ (no imports, no Node or DOM APIs): api.ts is the API contract; icons.ts is
                   what an app's icon looks like (colours, monogram, how large it's drawn: `iconFit`, D79)
assets/fonts/      the generated card's fonts (static OFL instances; scripts/card-fonts.py makes them)
AGENT-GUIDE.md     the guide for coding agents (shipped; its file reference is generated: npm run sync:guide)
src/               the dashboard (React, built by Vite into dist/web)
  App.tsx          the page: sections in `dashboard.sections` order, filter, drawer, help, empty states
  live.ts          GET /api/state, then SSE: refetch what each event names, reconnect with backoff
  api.ts           the client for the HTTP API (writes return conflict/invalid results for the forms)
  keyboard.ts      `/`, arrows (spatial), `c`, `i`, Esc, `?`;  ambient.ts: tab title + canvas favicon (D22)
  components/      AppCard (the icon card, D79), UptimeBar, LatencyChart, Drawer, Lost (the banner), LocalDomains (the panel and
                   the header's dialog, D63), Observed tray (grouped, D73), Bookmarks,
                   Header, Problems, Empty, …
  lib/             pure logic, tested under node: status counts, formatting, filter, app colours, the observed tray's
                   groups and row headings (tray.ts, D73)
  theme/tokens.css every colour, typeface and radius (theme.ts applies `dashboard.theme`)
  brand/           the provisional mark
public/            static files copied into dist/web (favicon.svg)
test/              node:test suites, run from source via tsx
scripts/           start, smoke:pack, check:nul, sync-guide
website/           the docs site (separate project)
```

## Commands

```sh
npm install           # from a checkout (env -u NODE_ENV if your shell exports NODE_ENV=production)
npm run dev           # Vite with hot reload on :4255 + the daemon (tsx watch) on :4256, from source
npm start             # build if stale, then run the compiled CLI (`npm start -- --port 5050`, …)
npm run hallway -- <cmd>   # the CLI from source (tsx): any `hallway` command
npm test              # node:test, from source via tsx
npm run typecheck     # server + dashboard
npm run build         # dist/web (Vite) + dist/server, dist/shared (tsc)
npm run check:nul     # no raw NUL bytes in JS/TS sources
npm run sync:guide    # regenerate AGENT-GUIDE.md's file-format reference after changing server/store/schema.ts
npm run smoke:pack    # npm pack, install the tarball into a temp prefix, run it, check it serves (and, on
                      # Linux, `service install` and `run` against test/fixtures/fake-systemctl)
npm run changeset     # add a changeset for a user-facing change
```

Use a throwaway data home when trying things by hand: `HALLWAY_HOME=$(mktemp -d) npm start -- --port 5050`.

Run `npm test` and `npm run typecheck` before committing, and `npm run smoke:pack` when you change the build,
`package.json` (`files`, `bin`, dependencies) or anything the CLI reads at run time (`server/config.ts` paths).

## Conventions

- **CLI exit codes:** 0 success, 1 error, 2 usage error (with the usage printed); the daemon's `service` commands add
  3 (not running) and 4 (not installed), from the CLI contract (D74). Throw `UsageError` (`server/args.ts`)
  for bad usage, a plain `Error` for anything else; `cli.ts` turns them into messages and exit codes. Set
  `process.exitCode`, never call `process.exit()` (it can cut off piped output).
- **No environment variable is required** for normal operation: launchd/systemd jobs and agents' non-login shells
  start with an empty environment. `$HALLWAY_HOME` and `$PORT` are overrides only.
- **The default port is one constant**, `DEFAULT_PORT` in `server/port.ts`; the CLI help, the startup line and
  `npm run dev` derive from it.
- **Server imports use `.js` extensions** (NodeNext); tests import `.ts` files directly. The build rewrites them.
- **Tests never touch a real data home or the real service manager**: use `tmpDir()` / `tmpStore()` from
  `test/fixture.ts` and pass `HALLWAY_HOME`; give the CLI a throwaway `HOME` (so the unit directory is too), and mock
  the platform's command runner or put `test/fixtures/fake-systemctl` first on `PATH`. Only
  `scripts/services-real.mjs`, in CI, loads real jobs. Give each test its own `EventBus` and `ProviderRegistry` rather than the daemon's singletons.
- **Only the store writes the human-editable files.** Anything that changes `apps/`, `bookmarks/`, `ignore.yaml` or
  `config.yaml` goes through `Store` (server/store/index.ts); new fields go into `schema.ts` (then
  `npm run sync:guide`). Live data never goes into those files: register a provider (server/providers.ts) and emit
  events on the bus.
- **Packaging:** the npm package is the compiled CLI (`bin: hallway` → `dist/server/cli.js`), `dist/shared` and the
  built dashboard (`dist/web`). Only what the daemon needs at run time is a `dependency`; React and anything else the
  dashboard bundles are `devDependencies`.
- **Changesets** for user-facing changes ([CONTRIBUTING.md](CONTRIBUTING.md#changesets)). A merged changeset leads to
  a real npm release once its version PR is merged ([RELEASING.md](RELEASING.md)). Docs-only and internal changes
  need none.
