# 09 — Decision log

Format: decision, then why, then what was considered instead. Add new decisions at the end with the next number.
Decisions here supersede anything contradictory elsewhere; if you find a contradiction, fix the other document.

---

### D1 — Name: Hallway; package `hallway`; binary `hallway` (renamed from Spaghetti Junction)

- **Why "Hallway".** The pitch already called the product "the front door for everything you vibe-coded on a random
  port". A hallway is where all the doors are: every local app is a door off it, and the dashboard is the place you
  stand to see them all. The word is plain, easy to say and spell, a single word, and it describes the *cure* (a calm,
  tidy home where you know what is behind each door) rather than the mess.
- **npm:** `hallway` (unscoped) and `hall-way` were both free on 2026-10-16 (`registry.npmjs.org` returned 404 for
  each). The author published a code-free placeholder, `hallway@0.0.1`, on 2026-10-16 to reserve it (D29).
- **Binary:** `hallway`, the same as the package. A short alias is optional; `hw` is proposed, not decided
  (Q-BINARY).

**History: the project was originally named Spaghetti Junction** (package `spaghetti-junction`, binary `sj`,
repository `edspencer/spaghetti-junction`, renamed to `edspencer/hallway` in October 2026).

- The original mental image was the author's machine as a spaghetti of servers on random ports, which the tool would
  untangle. "Spaghetti Junction" is the popular name of the Gravelly Hill Interchange (junction 6 of the M6 in
  Birmingham, UK), proverbially the most tangled road junction in Britain. A reverse proxy is a kind of junction, so
  the name described both the problem and the function, and it led to a British motorway-signage visual identity (the
  original D23).
- **Why it was renamed:** the name was too long and hyphenated, the author wanted a single word, and the `sj` binary
  was cryptic. It also named the mess rather than the tidy result.
- Names checked during the original naming (npm, 2026-10-14). `spaghetti-junction` was free. Taken: `spaghetti`,
  `colander`, `orzo`, `noodle`, `strand`, `strands`, `skein`, `twirl`, `tangle`, `untangle`, `switchboard`, `pasta`,
  `junction`, `interchange`, `localport`, `portmap`, `porthole`, `gravelly`, `al-dente`. Free but not chosen: `aldente`
  (it collides with a well-known macOS battery utility called AlDente), `trattoria`, `fusilli`, `forkful`, `matassa`,
  `localhub`.
- Names considered during the rename (npm, checked 2026-10-16). **Taken:** `porter`, `portico`, `concierge`, `foyer`,
  `lobby`, `roundup`, `corral`, `wrangler`, `muster`, `stray`, `flyover`, `slipway`, `signpost`, `fingerpost`,
  `satnav`, `beacon`. **Free and shortlisted:** `strays`, `pinfold`, `foundling`, `digory`, `otherwood`, `kenning`,
  `dewpond`, `gyratory`, `sliproad`. Hallway beat the shortlist because it is the most ordinary word on it, and it
  extends the "front door" phrasing the README already used.
- The origin stories (the road junction, the rename, and the hallway imagery in D23) are worth a short "Why the name"
  page on the future documentation site. See the documentation-site item in `08-roadmap.md`.

### D2 — A standalone, generic, open-source project

- The problem is general to anyone building many small local apps, especially with coding agents.
- It must not depend on, or be a feature of, any other tool (including the author's own Paddock). It may *integrate*
  with others via optional discovery adapters.
- Public repository under the author's personal GitHub account; npm publish mirroring the author's Local Review
  (changesets, provenance).

### D3 — Own the registry; use native launchd; no PM2, no `pm`

- *Updated by D26:* systemd user units on Linux are implemented alongside launchd from v0, behind `server/platform/`.

- Once Hallway owns the app registry, fronting and service installation, a separate process manager is
  redundant.
- launchd is the native, reliable way to survive reboots on macOS. PM2's macOS boot integration (`pm2 startup` +
  `pm2 save`/`resurrect`) has a history of reported failures (PM2 issues #4318, #5084), and it would be a second
  supervisor on top of launchd anyway.
- Removes a heavyweight dependency and anything Paddock-specific from a public project.
- **Rejected:** building on Paddock's `pm` (PM2 wrapper + JSON port registry) via a `~/bin/pm` wrapper with
  Caddy-config regeneration hooked onto `pm start/stop`; a LaunchAgent running `pm2 resurrect`. These were the first
  plan and were superseded by this decision. `pm`'s registry survives only as an optional discovery adapter.

### D4 — Caddy as reverse proxy and TLS terminator; the daemon generates its config

- Transparent WebSocket proxying (Vite/Astro HMR, WS-based apps), automatic local-CA TLS, HTTP→HTTPS redirects,
  zero-downtime reloads via an admin API, single static binary in Homebrew.
- The daemon stays unprivileged and never handles app traffic.
- Run Caddy as a **dedicated job** (`hallway.caddy`), not Homebrew's service, to avoid hijacking a Caddy the user may
  already run. *Updated by D47:* it is a user-level job (LaunchAgent / systemd user unit), not a root LaunchDaemon.
- Push config through the **admin API** so adding an app never needs sudo.
- *Resolved by D47:* a root Caddy with an unauthenticated admin API would be a local privilege-escalation path, so
  Caddy runs as the user on high loopback ports, with a fixed root-owned redirect from 443/80.
- **Rejected:** a Node reverse proxy inside the daemon (WebSocket upgrade handling, TLS, HTTP/2 — all reinvented);
  Traefik (designed around container labels, heavier); nginx (manual config, no automatic local TLS);
  **localias** as the base (no wildcard subdomains, no persistence, no process management).

### D5 — Default base domain `localhost`; custom domains supported

- `*.localhost` resolves to loopback on macOS with no configuration (verified), in Chromium and Firefox, and is
  reserved forever (RFC 6761). Caddy gives `.localhost` names local-CA certificates automatically. So the default
  fronted setup needs **no DNS server at all**.
- Custom domains are supported via dnsmasq + `/etc/resolver/<domain>`; **`.internal` is the recommended custom
  choice** (e.g. `myname.internal`) and is used in all examples (D24). The domain is a config value, so "which TLD is
  allowed?" becomes the user's choice with guidance, not a product decision. Made-up TLDs are allowed, with a warning.
- `.local` is refused (mDNS). Real delegated TLDs (`.dev`, `.app`, …) are refused or warned about (HSTS preload).
- **Rejected:** `.local` (mDNS conflict, no wildcards); `.test` as default (fine, but Caddy would try public ACME
  unless forced, and it needs dnsmasq); a fixed project-chosen domain.

### D6 — HTTPS is mandatory in fronted mode

- `http://<custom-host>` is not a secure context; secure-context APIs would silently break.
- With a locally trusted CA, even a made-up TLD that is later delegated and HSTS-preloaded still works locally.
- The author explicitly wants TLS.

### D7 — YAML on disk is the source of truth; one write module

- Proven by Local Review: agents and humans edit files; a watcher pushes changes to the UI; nothing to configure.
- API, CLI and MCP are thin wrappers over one validated, atomic write module.
- **Rejected:** MCP as the primary or only write path; a database for config.

### D8 — MCP served by the same process and port, plus a stdio bridge

- One service, one port, one launchd job; shares the write module and watcher, so MCP writes update the UI live.
- `hallway mcp` stdio bridge for clients that prefer stdio, forwarding to the daemon so there is one writer.
- **Rejected:** a separate MCP process/port (more to install and remember; two writers).

### D9 — Rewrite the Host header to the upstream by default

- Caddy preserves Host by default. Local apps that defend against DNS rebinding — Local Review (`403 forbidden
  host`), Vite's `allowedHosts`, others — reject a foreign Host, so fronting them unmodified fails immediately.
- `header_up Host {upstream_hostport}` by default; `X-Forwarded-Host`/`-Proto` still carry the public name;
  `proxy.preserveHost: true` opts out per app.

### D10 — MCP tools describe; they never launch

- A tool that registers "run this command" is arbitrary code execution for any agent with the MCP configured.
- Launching is CLI-only (`hallway run`, `hallway service add`), where the user (or an agent in the user's own shell, under its
  own permission model) runs it explicitly.

### D11 — Three app sources: declared, discovered, observed

- Declared for durability; discovered to integrate with other tools; observed so the dashboard reflects reality
  without maintenance — the differentiator from every hand-configured dashboard.

### D12 — "Stopped on purpose" is not "down"

- Only apps the user says should be running can be `down`. `adhoc` and `stopped` apps that are not listening are
  shown calmly. Uptime % excludes stopped time.

### D13 — Tiered thumbnails: favicon tile → screenshots (opt-in) → generated card

- Favicon tiles are instant and dependency-free; screenshots are the most recognisable but need a ~hundreds-of-MB
  browser, so they are opt-in and lazily installed; generated cards reuse the sibling project's resvg pipeline.

### D14 — One YAML file per entity

- Concurrent agent writes touch different files; small diffs; a broken file breaks one entity; matches Local Review.
- **Rejected:** a single `apps.yaml` / `bookmarks.yaml`.

### D15 — v0 ships with no DNS, no proxy, no sudo

- The author's own words: the front page alone, linking to ports, "would be immensely valuable". It also de-risks
  the project: the hardest system-level work (v1) is not on the critical path to usefulness.

### D16 — Stack and conventions mirror Local Review

- Node ≥ 22.13 (D37), TypeScript ESM, Hono, React, Vite, chokidar, `yaml`, `node --test`, changesets, npm provenance; data
  home with env override; `packageRoot()`; single-export `port.ts` with a keypad mnemonic; SSE pattern; loopback
  security middleware; agent guide + `llms.txt`; backups; "rename, never delete".
- Consistency across the author's projects, and those patterns are already proven in production use.

### D17 — Never reassign an existing app's port

- Apps hardcode their own ports (helper scripts, dev proxies, baked-in site URLs). Claiming or declaring an app keeps
  its port; only brand-new apps get an assigned one.

### D18 — Record observations while processes are alive

- Once a process dies its working directory is unrecoverable, so "what was lost at reboot" is only answerable from a
  record taken earlier. `state/observed.json` keeps last-known identity.

### D19 — Hallway's own launchd jobs use unique, prefixed labels

- `hallway.daemon`, `hallway.caddy`, `hallway.dnsmasq`, `hallway.app.<slug>` (user-level), and `hallway.pf` (D47: the
  one LaunchDaemon, macOS's redirect). Makes them easy to find, audit and tear down, and impossible to confuse with
  user-created jobs.

### D20 — Default daemon port 4255 (approved by the author)

- "HALL" on a phone keypad (H=4, A=2, L=5, L=5), following Local Review's 5622 = "LOCA" convention. It is easy to
  remember and ties the port to the name.
- IANA has no individual registration for 4255. It lies inside the legacy block registration `vrml-multi-use`,
  4200–4299 ("VRML Multi User Systems", no transport protocol or date given), which is not a realistic conflict on a
  developer machine. It is also clear of the common dev-server defaults nearby (Angular 4200, Astro 4321, Jekyll and
  Phoenix 4000), of macOS's AirPlay Receiver ports (5000/7000), of the ephemeral range (49152–65535), and of
  `ports.assignRange` (5100–5999), so Hallway never assigns its own port to an app. Details in `11-research-notes.md`.
- `--port`/`$PORT` override it; `EADDRINUSE` gets a clear message.
- **History:** under the old name the default was **7724** ("SPAG"), which IANA registers to "Novell Snap-in Deep
  Freeze Control" (2008). Nothing was ever released on 7724, so there is no migration to handle.

### D21 — `hallway run` is the one command agents use to start servers (approved by the author)

- The successor to Paddock's `pm start`: registers the app, keeps or assigns a stable port, hands the process to
  launchd so it outlives the agent's session, waits until it is listening, prints the URL and exits. Not persistent
  across reboots unless `--persist`, but always remembered. Full behaviour in `04-apps-health-services.md`.
- Without a one-command alternative to `npm run dev`, agents keep creating orphans, so this is the habit-changing half
  of the product (paired with the agent guide snippet and optional hook in `06`).

### D22 — The tab title and favicon show trouble (approved by the author)

- `(N down) Hallway` and a status-marked favicon, live over SSE; only `down`/`unhealthy` count. A pinned tab
  becomes a passive monitor without any notification system. Details in `05-ui.md`.

### D23 — Visual identity: the hallway (**approved as the working direction, D28; final sign-off pending**)

- **Status: approved as the direction to build against (2026-10-16, D28), not finalised.** It replaces the original
  D23 (British motorway signage), which the author approved but which only made sense under the old name.
  Implementers build against it and iterate with screenshots, but must not finalise branding (logo, display typeface,
  palette) until the author signs off (Q-VISUAL-IDENTITY).
- **The idea:** the dashboard is a calm, well-kept hallway. Each app is a **door** and its port is the **door
  number**. A door's state shows the app's health: **ajar** with light showing means healthy, **closed** means stopped
  on purpose, and **dark or boarded up** means down. Unclaimed listeners from the scanner are **noises behind doors you
  didn't know were there**. Bookmarks hang on a **key hook or coat rack by the front door**.
- **Moods to draw on,** without copying anyone's art: Discworld's L-space (every library connects to every other);
  the corridor of identical doors between worlds in Apple TV+'s *Dark Matter* (2024); and the Wood between the Worlds
  in *The Magician's Nephew*, with its identical pools, each leading to a different world, a drowsy place where you
  forget which pool is home. The last is the original problem exactly: many identical-looking servers, and nobody
  remembers which is which. Hallway's answer is to label every door.
- **Constraints:** never copy a franchise's actual imagery, characters, typography or logos. *Narnia* and *Aslan* are
  trademarks: they may appear in a backstory or origins page, never in the product's branding. Status must still be
  shown by colour, shape and text together (the door imagery adds to these and never replaces them).
- Details in `05-ui.md`.
- **Rejected:** keeping the motorway-signage identity (it depended on Spaghetti Junction, the road junction, and
  would be an orphaned metaphor under the new name); a departures-board/switchboard look (good, but generic); generic
  admin-template styling.

### D24 — Examples and the recommended custom domain use `.internal`

- The author has no attachment to a personal made-up TLD; `.internal` is ICANN-reserved for private use, never
  delegated, and gets Caddy's local CA automatically, so it is the simplest custom domain that is also correct.
- The *default* stays `localhost` (D5): it needs no dnsmasq, which `.internal` still does. `.internal` is the answer
  when someone wants their own namespace.

### D25 — Licence: MIT (approved by the author, 2026-10-16)

- Matches the author's other open-source projects (Local Review, Paddock), so code and patterns can move between them
  freely. `LICENSE` is Local Review's, copyright Ed Spencer. Resolves Q-LICENSE.

### D26 — A platform abstraction, with Linux pulled forward from v2 (approved by the author, 2026-10-16)

- Everything OS-specific sits behind one interface in `server/platform/` (`darwin.ts`, `linux.ts`): the per-user
  service manager (launchd LaunchAgents / **systemd user units**), how listening sockets are listed (`lsof` /
  **`ss`, falling back to `/proc/net/tcp{,6}`**), and boot time (`sysctl kern.boottime` / `/proc/stat` `btime`).
  The rest of the server never branches on `process.platform`.
- **Linux is implemented alongside macOS from v0**, not deferred to v2, so every milestone can be built, run and
  checked end to end on a Linux development machine (where the implementing agents work). It also keeps the
  abstraction honest: two real implementations from the start, not one plus a guess.
- **macOS stays the primary platform.** Its implementation is written and unit-tested (both platforms' logic is
  tested on every OS, and CI runs on macOS too), but anything that can only be exercised on a real Mac — `launchctl`
  behaviour, `lsof` output on current macOS, LaunchAgent lifecycle across login/reboot — is listed as **"unverified on
  macOS"** in `11-research-notes.md` until someone runs it there.
- Linux scope follows Q-LINUX-SCOPE's leaning: systemd user units, a `*.localhost` resolution check, `setcap` for
  Caddy (v1). Custom-domain DNS on Linux (`systemd-resolved` / dnsmasq drop-in) is still v1 work.
- Updates D3 ("native launchd, systemd later") and `08-roadmap.md`.
- **Rejected:** macOS-only until v2 (nothing could be run end to end by the agents doing the building); separate
  per-OS code paths without an interface (scatters `process.platform` checks through the server).

### D27 — Ship the `hallway` binary only, for now (approved by the author, 2026-10-16)

- `package.json` declares one bin, `hallway`. Whether a short alias (`hw`) ships too is still open (Q-BINARY);
  adding it later is a one-line, non-breaking change, while removing a shipped alias would break scripts.

### D28 — The hallway identity (D23) is the approved working direction; tokens live in one place (2026-10-16)

- The author approved D23 as the direction to **build against**. Final sign-off on the logo, display typeface and
  palette is still open (Q-VISUAL-IDENTITY), so the identity must stay cheap to change:
  - every colour, typeface and radius is a CSS custom property in `src/theme/tokens.css` (dark-first, with a light
    variant under `prefers-color-scheme`); no other file hard-codes a colour;
  - the provisional mark (a door ajar with lamplight) lives only in `src/brand/Logo.tsx` and `public/favicon.svg`.
- No display font is bundled yet; the token names a warm serif with system fallbacks. Bundling one (OFL, licence
  checked) is part of the visual-identity work.

### D29 — Release machinery ported from Local Review; nothing published until a changeset says so (2026-10-16)

- `.changeset/`, `.github/workflows/release.yml` and `RELEASING.md` follow Local Review exactly: a changesets version
  PR, `verify-ci` (CI must be green on the exact commit), `publish-npm` over **npm trusted publishing (OIDC) with
  provenance** and no npm token, then the `v<version>` tag and GitHub Release.
- The npm side is set up: the author published a code-free placeholder, `hallway@0.0.1`, by hand on 2026-10-16 (a
  trusted publisher can only be attached to an existing package) and configured trusted publishing for
  `edspencer/hallway` / `release.yml`, with 2FA required and tokens disallowed. Publishing through the pipeline is
  authorised.
- **One addition to Local Review's workflow:** `package.json` starts at the unreleased version `0.0.0`, and the
  Release workflow never releases `0.0.0`. Without that guard, any push to `main` with no pending changesets would
  find no `v0.0.0` tag and try to publish. So nothing is published until a PR adds a changeset and the resulting
  version PR is merged; the first real release is planned as `0.1.0` once v0 works.
- **Rejected:** an `NPM_TOKEN` secret (no provenance guarantee; the sibling packages disallow tokens); `"private":
  true` until release (it would need a code change to release, and changesets treats private packages
  differently); an extra repository-variable switch on publishing (considered, then dropped: the `0.0.0` guard and
  the changesets flow already make every release a deliberate merge, as in Local Review).

### D30 — The documentation website lives in `website/` as its own project (2026-10-16)

- `website/` is a separate npm project (its own `package.json` and lockfile), as in Local Review. The root
  `tsconfig*.json`, `npm test`, the npm package's `files` and `smoke:pack` never include it; `check:nul` scans it
  (skipping its dependencies and build output).
- `ci.yml` has a `website` job that builds the site only when `website/**` changes, and passes with its steps
  skipped until the directory exists; `ci-passed` requires it. Whoever adds the site adapts that job's steps.
- Brings the "documentation website" item forward from "Later" in `08-roadmap.md`; it is being built in parallel
  with v0.

### D31 — Development-only overrides for the bind address and Host allowlist (2026-10-16)

- The daemon binds 127.0.0.1 and accepts only loopback `Host` headers (`02-architecture.md`, "Security model"),
  which makes it impossible to preview a development build through a reverse proxy on another machine, which is how
  a remote development machine typically exposes previews. So two **environment variables** relax it, for development
  only: `HALLWAY_DEV_BIND` (an address to bind instead of 127.0.0.1) and `HALLWAY_DEV_ALLOWED_HOSTS` (extra
  hostnames, comma-separated, that the Host/Origin check accepts).
- Constraints: environment only, **never a CLI flag**; never in `--help`, the agent guide or user docs (only
  `CONTRIBUTING.md`/`AGENTS.md`); unset by default; the daemon prints a warning on stderr while either is in effect;
  `smoke:pack` and the tests scrub them. Nothing about the production default changes.
- Local Review deliberately has no such override ("no `--host` flag"). Hallway has one only because its
  development often happens on remote machines; if that stops being true, delete it.
- **Rejected:** a `--host` flag (discoverable by users, contradicts the security model); tunnelling 127.0.0.1 through
  SSH for every preview (works, but not with the dev box's existing proxy).

### D32 — Validation is hand-rolled, with the schemas as data (resolves Q-VALIDATION, 2026-10-16)

- `server/store/schema.ts` describes each human-editable file as data (type, default, required, range, enum, a
  one-line doc, an optional extra rule). One small walker validates against it and fills in defaults; another
  renders the file-format reference in `AGENT-GUIDE.md` from the same descriptions, so the docs cannot drift from the
  validator. The daemon regenerates the reference whenever it renders the guide, and `test/guide.test.ts` fails if
  the committed copy is stale (`npm run sync:guide` rewrites it).
- Every problem carries a key path, which the store maps to a line and column through the `yaml` Document's ranges.
  Unknown keys are warnings (with a "did you mean" for near misses), never errors, and are kept on write.
- Defaults the spec left implicit: an app's `name` defaults to its slug (so the minimal file is `port:` alone, though
  the guide shows `name` too); `expected` defaults to `running`; a bookmark group's `title` defaults to its file name
  and `order` to 100; a link's `title` defaults to its URL's host name; `config.yaml` refuses a `version` above 1.
- **Rejected:** a schema library such as zod or ajv (a dependency for ~four small files, and its error messages and
  reference rendering would still need wrapping); JSON Schema files (no comments in the generated docs, and the line
  mapping is the same work).

### D33 — Write semantics: PUT replaces known keys, PATCH is a JSON merge patch, broken files are never written (2026-10-16)

- Every write edits the file as a `yaml` Document: a changed scalar keeps its comment and quoting, untouched keys
  keep their place, new keys go at the end, and short scalar lists are written inline (`tags: [ a, b ]`).
- `PUT` makes the file's **known** keys exactly the body's (absent or `null` removes them) and leaves keys the schema
  doesn't know alone, since they're the user's. `PATCH` is a JSON merge patch (RFC 7396): mappings merge, `null`
  removes a key, lists are replaced whole.
- API bodies with unknown keys are refused (400): a file may carry keys Hallway doesn't know, a request has no excuse,
  and a typo such as `expcted` would otherwise vanish silently.
- A write whose result wouldn't validate is refused (400, with the issues) and writes nothing. A file that fails to
  **parse** is never written (409, "fix the file by hand"); a file that parses but fails validation can be fixed by a
  write whose result validates.
- Concurrency: writes are serialised per file; `If-Match` (quoted, bare or weak, or `*`) gives 409 with the current
  ETag on a mismatch; `If-None-Match: *` makes a `PUT` create-only; and the file is re-read just before the rename,
  so a hand edit that lands mid-write wins (409) rather than being overwritten.
- **Rejected:** regenerating the whole file from the parsed object (loses comments); PATCH as JSON Patch (RFC 6902:
  more expressive, but awkward for agents and the dashboard alike).

### D34 — Deletes go to `backups/removed/`; snapshots before destructive writes (2026-10-16)

- `DELETE` moves the file to `backups/removed/<timestamp>/<its path in the data home>` (e.g.
  `backups/removed/2026-10-16T10-00-00Z/apps/foo.yaml`), never replacing anything, so restoring is a copy back.
  These are never pruned.
- Snapshots (`backups/<timestamp>/`) copy `config.yaml`, `ignore.yaml`, `apps/` and `bookmarks/`, on start, hourly,
  and before a delete or a replacing `PUT`; each only if something changed since the newest. Pruning is Local
  Review's: the newest 50, plus the first of each UTC day for 30 days.
- **Rejected:** a `.bak` beside the file (Local Review's per-file approach: it would clutter `apps/`, where every
  `*.yaml` is an app); unlinking (D16, "rename, never delete").

### D35 — Live data plugs in through providers; the core owns the files and the API (2026-10-16)

- The prober, uptime store, scanner, discovery adapters and thumbnailer are separate modules. Each registers a
  `StateProvider` (`server/providers.ts`): synchronous getters for an app's health, history and listener identity,
  the observed list, discovered apps and thumbnails, plus an async `scan()`. `/api/state` merges them into the slots
  defined in `shared/api.ts`; with no provider a slot is `unknown`, null or empty, and `daemon.providers` says which
  are running so the dashboard can say so rather than show grey. A provider that throws is skipped for that call.
- Producers emit `ServerEvent`s on the shared bus (`server/events.ts`); the SSE endpoint forwards them.
- `claim` and `ignore` are implemented in the core (they write `apps/` and `ignore.yaml`, which only the store may
  do) on top of the provider's `observation(id)`.
- **Rejected:** the core importing the scanner and prober directly (couples the milestones, and the modules are being
  built in parallel); pushing provider data into the store (it isn't file data and must not be persisted there).

### D36 — `config.yaml`'s port, and the files a new data home starts with (2026-10-16)

- The daemon's port is `--port`, else `$PORT`, else `port:` in `config.yaml`, else 4255. The data home is created and
  read before binding, so a broken `config.yaml` still starts the daemon (on the default) and shows its error.
- A new data home gets the directories, a `.gitignore` listing the machine-written directories (and `.*.tmp-*`), an
  `ignore.yaml` with empty lists, and a `config.yaml` that is `version: 1` followed by every setting **commented out**
  at its default, generated from the schema. Writing the defaults as live values would freeze them: a later release
  could never change a default for an existing user. None of these files is ever replaced once it exists.

### D37 — Uptime history in `node:sqlite`; Node ≥ 22.13 (2026-10-16; resolves Q-STORE and Q-NODE-MIN)

- Probe samples and hourly rollups live in `state/health.sqlite` through the built-in `node:sqlite`
  (`server/health/uptime.ts`): no dependency, and rollups, windows and pruning are a few lines of SQL.
- `node:sqlite` loads without a flag from **Node 22.13.0**; 22.5–22.12 need `--experimental-sqlite` and 22.0 doesn't
  have it (`11-research-notes.md`). So `engines.node` is raised from `>=22` to **`>=22.13`**, and CI adds a Node 22.13
  job so the floor stays tested (the `22` in the matrix resolves to the newest 22.x). Node 22 and 24 print an
  `ExperimentalWarning` when the module loads; the daemon drops that one warning and nothing else. If an older Node
  ignores `engines` (npm only warns), opening the store fails with a message naming the version needed.
- Settings: WAL, `synchronous = NORMAL` (one insert per probe; losing the last moment of samples in a power cut is
  fine).
- **Rejected:** JSONL day-files (the fallback, needed only if 22.0–22.12 had to be supported: rollups and pruning by
  hand); passing `--experimental-sqlite` (a flag in the bin's shebang or the service definition, for no gain);
  `better-sqlite3` (a native dependency to build on install).

### D38 — Scanner and prober details the spec left open (2026-10-16)

- **Listener source on Linux:** `ss -ltnpH` when it runs, else `/proc/net/tcp{,6}` + `/proc/<pid>/fd` (D26). Both are
  pure parsers with fixtures. Listeners whose owning process can't be seen are dropped (as `lsof` on macOS never shows
  them).
- **Project without markers:** when no `package.json`/`pyproject.toml`/`Cargo.toml`/`go.mod`/`Gemfile`/`.git` is found
  above the cwd, the cwd itself is the project (so `python3 -m http.server` in a folder is labelled with that folder:
  v0 acceptance criterion 4), unless the cwd is `/` or the home directory. The walk never accepts `~` or `/` as a
  root, so a dotfiles repository in `~` doesn't claim everything under it.
- **Labels:** `repo @ branch` for every listener in a linked worktree, and for every listener whose repository has
  more than one checkout listening; otherwise the project name; otherwise `<process> :<port>`. `repo` is the main
  checkout's directory name, from `git rev-parse --git-common-dir`. A detached HEAD shows its short commit.
- **Observation id:** the first 16 hex characters of SHA-256 over project root (or cwd), port and the command with its
  executable reduced to a basename and whitespace collapsed. `observed.json` keeps records for 90 days after last seen.
- **Identity cache:** per PID, keyed also on the start time and command so a reused PID isn't confused with the old
  process, for 10 minutes; the HTTP sniff runs on every scan (titles change), at most 8 at once.
- **Orphans:** PPID 1 on both platforms; on Linux also a parent named `systemd` (the `systemd --user` subreaper).
  Under launchd a LaunchAgent is PPID 1 too, so "orphan" means "not attached to a session", not "lost". *Amended by
  D62:* a process a service manager runs is supervised, not orphaned.
- **Starting:** while a managed service is in its start grace period and not listening, its state is `unknown` with
  `starting: true`, so no new state is needed in `AppState`. Starting probes are not uptime samples.
- **Flap damping applies to any move away from `healthy`** (to `unhealthy`, `down` or `stopped`), counting consecutive
  non-healthy probes of any kind. Uptime samples record each probe's own (undamped) state.
- **Probe schedule:** each app has its own timer (interval × 0.9–1.1); the first round is spread over up to 2 s; a
  shared semaphore caps `probe.concurrency`. Going live (a dashboard connects) pulls every app's next probe in to
  within the live interval; live mode only ever speeds probing up (the shorter of the two intervals wins). A changed port or host resets an app to `unknown`; a changed `expected` keeps the state
  and re-probes at once.
- **Uptime bars:** 24 h = 48 × 30 min from samples; 7 d = 56 × 3 h and 90 d = 90 × 1 day (UTC days) from rollups, with
  the hour in progress computed from samples. A bar's colour is its worst state (down > unhealthy > healthy >
  stopped); no samples is `null` (no data). Uptime = healthy / (samples − stopped). Latency percentiles over 7 d and
  90 d are sample-weighted percentiles of the hourly ones (rollups don't keep raw latencies), so approximate.
- **Wiring (`server/live.ts`):** one `StateProvider` named `live` fills `appHealth`, `appHistory`, `appIdentity`,
  `observed`, `observation` and `scan` (D35). `observed()` re-applies the store's current `ignore.yaml` and declared
  ports to the latest scan, so a claim or an ignore takes effect at once rather than at the next scan; an `observed`
  event is emitted only when a scan changes the list. App and config events re-read the probe targets. "A dashboard is
  connected" is the bus having a subscriber besides `live` itself. The CLI's `serve` starts it after binding, and the
  first scan doesn't hold up start-up. The core's claim (`server/api.ts`) writes `host: ::1` for a listener bound to
  IPv6 loopback only, which would otherwise be probed on 127.0.0.1 and show as down.

### D39 — The v0 dashboard: how it gets its data, draws its doors and finds its pictures (2026-10-16)

- **Data:** one `GET /api/state` paints the page (index.html preloads it, so it starts alongside the scripts); then
  each SSE event refetches only what it names (`app`/`state`/`thumb` → `/api/apps/:slug`, `bookmarks` with a group →
  `/api/bookmarks`, `observed` → `/api/observed`). Events that touch page-wide data (`apps`, `config`, a stray file,
  `ignore.yaml`) refetch `/api/state`. Events arriving together are coalesced into one round. The stream reconnects
  with backoff (0.5 s → 30 s) and refetches everything on reconnect; the page also refreshes quietly every 5 minutes
  (the uptime bars move with no event) and when a tab hidden for over a minute comes back. Measured: fully painted in
  44–76 ms warm (`performance.mark('hallway:painted')`; `11-research-notes.md`).
- **No prober is not "unknown".** With `daemon.providers.health` false, doors are drawn closed in their own paint and
  say `◌ not checked`, the header says "Health checks off", and the tab title counts nothing. `◌ unknown` (a door in
  shadow, an outline) is kept for a prober that hasn't reached an app yet, as `05-ui.md` describes. Likewise the
  observed tray is hidden without a scanner, and the first-run page only offers "start a server and Hallway will find
  it" when a scanner is running.
- **Tier-1 thumbnails** (D13) are a provider (`server/thumbs/`, D35): `thumb(slug)` and a new slot,
  `bookmarkIcon(link)`. Lookups never block a request: what's known is answered at once, a missing or stale icon is
  fetched in the background (apps at start and when their file changes, bookmarks at start and when their group
  changes), cached in `cache/favicons/`, and announced with a `thumb` or `bookmarks` event. Fresh for 6 h (local
  apps) or 7 days (remote bookmarks); "nothing found" is retried after 10 min or a day. `icon:` picks the source:
  `auto` looks the site up, an `http(s)` URL is the image, a path is read from inside the data home only, and
  anything else (an emoji) is drawn as text by the dashboard.
  - Icons are served as inert images: `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline';
    sandbox` and `nosniff`, because some are SVGs from other sites and the daemon's origin can write files.
  - `GET /api/bookmarks/:group/icon?url=` answers only for a URL in that group (never a general fetcher), with 204
    rather than 404 while there's no icon, so a chip asking isn't an error in the console.
  - **The dominant colour is picked in the browser**, from the icon drawn into a 24 px canvas (`src/lib/colour.ts`):
    the browser already decodes ICO, PNG and SVG, and the daemon then needs no image decoder (D13's "zero extra
    dependencies"). It is mixed 58–62 % into a warm neutral (`--hw-paint-mute`, `--hw-paint-strength`) so a bright
    brand colour never competes with the state colours. No icon: one of ten door paints, by a hash of the slug.
- **Additive API fields** (`shared/api.ts`): `AppView.thumb` (the thumbnail's ETag, or null, so the page doesn't ask
  for pictures that don't exist) and `DaemonInfo.hostname` (the header's name when `dashboard.title` isn't set).
- **Typefaces bundled:** Fraunces (nameplates, headings), Inter (text), JetBrains Mono (door numbers, figures), all
  SIL OFL 1.1 (licences checked in the `@fontsource-variable` packages), as devDependencies that Vite copies into
  `dist/web`, so the dashboard never asks the network for a font. Updates D28's "no display font is bundled yet";
  the choice of display face is still open with the rest of Q-VISUAL-IDENTITY.
- **Contrast:** the light theme's accent (`#a8641b`, 4.15:1) is never text: `--hw-accent-text` (`#8a5a14`, 5.6:1, as
  the website uses) is. The light state colours were darkened a little for margin. A test checks every text and
  state token at 4.5:1 or better on the page and on cards in both themes, that text never uses `--hw-accent`, and
  that `styles.css` contains no colour literal (D28).
- **Theme:** `data-theme` on `<html>`, set before the first paint by a small inline script from the last-seen
  `dashboard.theme` (kept in `localStorage`) and the system preference; `src/theme/theme.ts` follows the config and
  the system after that. tokens.css therefore has one dark and one light block, not a duplicated media query.
- **Copy stays plain** (`05-ui.md`): the door imagery is in the visuals only; tooltips and the drawer describe states
  in words ("Not answering, and it should be running").
- **Rejected:** server-side colour extraction (an image decoder in the daemon for a cosmetic); fetching favicons in
  the browser straight from each site (no cache, a request per page view to every bookmarked site, and remote origins
  in the page); a general `/api/favicon?url=` (a fetch-anything endpoint on a local daemon); a spinner while
  `/api/state` loads (the header is drawn at once and the page fills in well under 200 ms).

### D40 — systemd user units for Linux, and how launchd's keys map onto them (2026-10-16)

- Linux's managed services are systemd **user** units (D26) named `hallway-daemon.service` and
  `hallway-app-<slug>.service`, in `$XDG_CONFIG_HOME/systemd/user` (default `~/.config/systemd/user`). The launchd
  labels (`hallway.daemon`, `hallway.app.<slug>`, D19) map one to one by turning dots into hyphens; slugs have no
  dots, so the mapping can't collide. Hyphens rather than dots because systemd treats the part before the first `-` as
  a prefix: one drop-in directory, `hallway-.service.d/`, applies to every Hallway unit.
- The keys: `RunAtLoad` → `[Install] WantedBy=default.target` plus `systemctl --user enable`; `KeepAlive` →
  `Restart=always` (a `systemctl stop` is never undone by it); `ThrottleInterval 10` → `RestartSec=10`;
  `StandardOutPath`/`StandardErrorPath` → `StandardOutput=append:`/`StandardError=append:` on the same
  `logs/<slug>.out.log` / `.err.log` files. `%` is escaped everywhere, `$` in `ExecStart`, and arguments are quoted
  only when they need it.
- A unit starts with the user's systemd instance, i.e. at login. Running without a login session (and at boot) needs
  lingering (`loginctl enable-linger`), which is a one-off privileged choice for the user: `hallway service install`
  says so and `hallway doctor` warns while it's off. Hallway never enables it itself.
- The renderers (`server/platform/launchd.ts`, `systemd.ts`) are pure functions pinned by golden files
  (`test/fixtures/services/`); the lifecycle verbs go through a command runner that the tests mock, so both platforms
  are tested on both OSes. Where the tools exist, `systemd-analyze verify` and `plutil -lint` check the output too.
- **Rejected:** dotted unit names (`hallway.daemon.service`, legal, but no shared drop-in prefix); system units (need
  root, D3); `Restart=on-failure` for KeepAlive (launchd's KeepAlive restarts after a clean exit too).

### D41 — Stopping a managed service is durable; what start, stop and remove do to the YAML (2026-10-16)

- `hallway stop` must keep a job stopped across logins, not just until the next one: `expected: stopped` says so. A
  LaunchAgent in `~/Library/LaunchAgents` is loaded again at every login whatever `bootout` did, and an enabled systemd
  unit starts again too. So stop is **bootout + `launchctl disable`** on macOS and **stop + `systemctl --user
  disable`** on Linux, and start undoes it (`launchctl enable` before `bootstrap`; `enable`/`disable` per
  `runAtLoad` before `start`). This extends docs/04's lifecycle table, which had bootout alone.
- The YAML: start (and `hallway run`) set `expected: running` for a job that starts at login or restarts
  (`runAtLoad` or `keepAlive`), and `expected: adhoc` for one that does neither (a `hallway run` without `--persist`),
  so it reads as *stopped*, not *down*, after a reboot. Stop sets `expected: stopped`. Restart changes nothing.
  `hallway service rm` removes the job and the `service:` block and leaves the app declared; `hallway app rm` of a
  managed app removes its job first, then moves the file to `backups/removed/`.
- Each job leaves a manifest in `generated/services/<label>.json` (the resolved program, PATH, Node path and version,
  when it was generated), so `hallway doctor` can tell when the recorded Node has been uninstalled, and
  `hallway service regenerate` can say what it changed. The unit or plist also carries the Node version as a comment.
- `regenerate` rewrites every definition from the YAML and the current Node and PATH, restarts the jobs that were
  running onto the new definition, and leaves stopped ones stopped.
- **Rejected:** bootout alone (the job comes back at the next login, contradicting `expected: stopped`); deleting the
  plist on stop (loses the definition `start` needs, and the dashboard's "managed" badge).
- **Amended by D74** for the daemon's own job: `hallway service stop` doesn't disable it (the CLI contract). Apps'
  stops stay as above.

### D42 — `$PORT` in a command, and the environment a job gets (2026-10-16)

- `$PORT`, `${PORT}`, `$HOST` and `${HOST}` in a `service.command`'s arguments are replaced with the app's values when
  the job is generated, by Hallway, the same on both platforms: launchd never expands variables in
  `ProgramArguments`, and systemd's `ExecStart` rules differ from a shell's. The YAML keeps the command as written
  (`["vite", "--port", "$PORT", "--strictPort"]`), so it stays right if the file is edited. The shell that runs
  `hallway run` would expand an unquoted `$PORT` itself (usually to nothing), so the docs say to quote it:
  `hallway run demo -- vite --port '$PORT' --strictPort`. Other variables are left alone.
- A job's environment is exactly: `PATH` (D45), `HOST` and `HOSTNAME` (the app's `host`, default `127.0.0.1`), then the
  app's `service.env` (which may override those, e.g. to listen elsewhere on purpose), then `PORT`, which is always
  the app's port. The daemon's job gets `PATH`, plus `HALLWAY_HOME` when the installing shell set one, and never
  `PORT`: its port comes from `config.yaml`.
- **Rejected:** wrapping every command in `sh -c` so the shell expands variables (adds a process, changes signal
  handling and quoting, and hides the real program from the PATH-trap resolution).

### D43 — Log rotation: copy, then truncate, in the daemon (resolves Q-LOG-ROTATION, 2026-10-16)

- The daemon checks every `*.log` in `logs/` (managed apps' and its own) every 15 s. A file above
  `services.logMaxBytes` is copied to `<file>.1` (older generations shift up to `services.logGenerations`; the oldest
  is dropped) and truncated in place, because launchd and systemd hold the file open for appending and a rename would
  leave them writing to the old name.
- Only the last `logMaxBytes` of the file are copied, starting at a line break, so a rotated file is never larger
  than the limit however much was written between two checks (v1 criterion 12). The cost: lines written between the
  copy and the truncation, and anything older than the limit within one check, are dropped.
- **Rejected:** `newsyslog` on macOS (needs root and a file in `/etc/newsyslog.d`, and nothing like it on Linux);
  signalling the process to reopen its logs (most dev servers don't handle that); rotating by rename.

### D44 — How the CLI finds the daemon, and what it does without one (2026-10-16)

- Commands that are richer with live data (`status`, `scan`, `claim`, `ignore`, `app ls`, `doctor`, `open`) look for the
  daemon at `127.0.0.1:<config.yaml port>` (default 4255) and check `/api/health` says Hallway. **Not `$PORT`**: in an
  agent's or a developer's shell, `$PORT` is usually some app's port (D36's `$PORT` is for `hallway serve` only).
- Without a daemon they do the work themselves, with the daemon's own modules: `status` probes each app once with the
  prober's probe and classification (no flap damping or history); `scan`, `claim` and `ignore` run the scanner once
  (`server/scanner/`) and claim through the API's `claimFile`; `ignore <port>` writes `ignore.yaml` directly. Writes always go through the store (D7) in the CLI's own process; a running daemon picks them
  up through its watcher. `bookmark ls` always reads the files, which are all there is to a bookmark.
- `hallway doctor` is read-only: on a machine where the data home doesn't exist yet it warns and creates nothing.
- **Rejected:** writing through the daemon's HTTP API whenever it's running (two code paths for every write, and the
  CLI must work without it anyway).

### D45 — `hallway run`'s details, and the PATH a job gets (2026-10-16)

- **Re-running.** `hallway run <slug>` with no command reuses the recorded one and the recorded `--persist` choice
  (`runAtLoad`/`keepAlive`), and restarts the job. With a command, `--persist` (or its absence) decides afresh. An
  existing app keeps its port; `--port` with a different number is refused (D17), and `--cwd` defaults to the current
  directory when a command is given, else the recorded one.
- **Refusals before anything starts:** the slug `daemon` (its logs would be the daemon's `logs/daemon.*.log`; the slug
  is still fine for an unmanaged app); a broken app file (never written over); a port that something Hallway didn't
  start is already listening on (it would fail to bind, or look as if it had come up); no command recorded or given.
- **Waiting.** Up to 30 s for a TCP connect to the app's host and port. If the job has exited (two status checks a
  second apart, so a job still being spawned isn't taken for dead) it stops early and reports the exit status. On
  failure it prints the last 30 lines of both logs and exits 1, and leaves the app declared (fix it and re-run).
- **PATH** (docs/04, "The PATH trap"): the resolved Node's own `bin` first (also for non-Node commands, so the job's
  child `node`/`npm`/`npx` match), then the current PATH minus per-shell directories (`fnm_multishells`, npx's
  `_npx` cache, `npm run`'s `node-gyp-bin`), relative entries and missing ones, then the usual system directories that
  exist. `command[0]` becomes the `realpath` of what `which` finds; a script whose `#!` line runs Node (`npx`, any
  `#!/usr/bin/env node` tool) is run as `<node> [its node flags] <script>`, as docs/04's template does; a bare `node`
  is the resolved Node.
- **Ports for new apps** (docs/04): the first port in `ports.assignRange` that no app declares, nothing answers on
  (IPv4 and IPv6 loopback) and that can be bound, skipping a short list of well-known ports in the range (Vite's
  5173/5174, PostgreSQL, Live Server, Prisma Studio, Kibana, AMQP, VNC, CouchDB, Local Review's 5622, …).
- **Verification without a service manager.** Machines without a systemd user instance (containers, CI runners) run
  the end-to-end tests and `smoke:pack` against `test/fixtures/fake-systemctl`, which reads the units Hallway writes
  and really runs them, detached. CI also runs `scripts/services-real.mjs` against the real launchd (macOS runner)
  and systemd (Ubuntu runner, lingering on); it refuses to run anywhere else, because it uses the real labels and
  service directories.

### D46 — The daemon records its port in `state/daemon.json` (2026-10-16)

Found by the v0 acceptance run: with a syntactically broken `config.yaml` the daemon keeps running on its last good
port, but the CLI, reading the same broken file, fell back to the default 4255 and reported "the daemon isn't
running" (while `hallway doctor`, in the same run, said the daemon keeps the last good version). The same happened
after `hallway serve --port <n>` or `$PORT`, and after `port:` was edited under a running daemon.

- On start, the daemon writes `state/daemon.json` (`pid`, `port`, `startedAt`) and removes it on a clean stop. (D75:
  the CLI contract's `<home>/runtime.json` now, with the same role.)
- The CLI still looks on config.yaml's port first (D44 unchanged), then on the recorded port if its process is alive.
  Either way `/api/health` must answer as Hallway, so a stale record or a reused pid can't mislead it.
- **Rejected:** parsing a broken `config.yaml` leniently for its `port:` line (doesn't help `--port`/`$PORT`, and
  guesses at a file the store has declared invalid); scanning listeners for a Hallway (slow, and the scanner's job).

### D47 — Fronted mode: Caddy runs as you; the only root parts are a fixed redirect, the trusted root and the resolver (2026-10-16; resolves Q-CADDY-UNPRIVILEGED, Q-CADDY-RESUME, Q-CADDY-TRUST, Q-HMR, Q-DASHBOARD-HOST)

> **Superseded in part by D65 (2026-10-17).** On macOS there is no redirect in any tier: launchd binds loopback 443 and
> 80 for LaunchAgents that forward to Caddy's ports, with no root. The pf anchor and `hallway.pf` LaunchDaemon below
> are only ever removed now (by setup moving an older install, and by teardown). Trust is per tier (system-wide here,
> or for the user only, or none). Linux keeps the nftables redirect, in the System-wide tier only. The rest stands.

- **Caddy is a user-level job** (`hallway.caddy`: a LaunchAgent / systemd user unit) on `127.0.0.1` and `[::1]`,
  ports `proxy.httpsPort` (4443) and `proxy.httpPort` (4480), started as `caddy run --config generated/caddy.json`.
  Its **admin API is a Unix socket in the data home with mode 0600** (`state/caddy/admin.sock`), never TCP. Since
  Caddy holds no privilege, whoever can reach its API (the user's own processes) gains nothing they didn't have.
- **The privileged parts are fixed jobs** that read nothing a user-level process can write later, installed once by
  `hallway setup` and removed by `hallway teardown` (`server/platform/fronting-*.ts`):
  - the redirect, loopback 443 → 4443 and 80 → 4480: on **macOS a pf anchor** (`com.apple/hallway`, loaded at boot by
    the `hallway.pf` LaunchDaemon running one `pfctl -E -a com.apple/hallway -f /etc/pf.anchors/hallway`; macOS's own
    `/etc/pf.conf` already evaluates `com.apple/*`, so it is never edited and OS updates that rewrite it don't matter);
    on **Linux an nftables table** (`inet hallway`, a nat `output` chain, applied at boot by
    `hallway-redirect.service`);
  - Hallway's CA root in the system trust store (and, on Linux, the user's NSS database, without sudo);
  - for a custom domain, the resolver: `/etc/resolver/<base>` with a `port` line (macOS), a `systemd-resolved` drop-in
    (Linux), pointing at **Hallway's own dnsmasq, also a user-level job** (`hallway.dnsmasq`) on `127.0.0.1:4253`.
- **No `--resume`** (Q-CADDY-RESUME): verified, an admin push is autosaved to `$XDG_CONFIG_HOME/caddy/autosave.json`
  and `--resume` then ignores `--config`. The daemon writes `generated/caddy.json` before every push, Caddy starts from
  that file, and pushes don't persist (`persist: false`), so there is one copy of the truth and routes come back after
  a reboot before the daemon does. The job's `XDG_*` point into `state/caddy/`.
- **Trust** (Q-CADDY-TRUST): Caddy's CA lives in the data home (`state/caddy/data/`); its own trust installation is off
  (`install_trust: false`) and `hallway setup` installs the root itself with printed commands (`security
  add-trusted-cert` into the System keychain; `update-ca-certificates` / `update-ca-trust`), so no `caddy trust` against
  a root instance is needed.
- **HMR** (Q-HMR): verified with Vite 8.3.4 through Caddy with Host rewritten: a real hot update, no reload, no
  `server.hmr.clientPort`.
- **Dashboard host** (Q-DASHBOARD-HOST): `hallway.localhost`, as the spec leaned, matching the product and binary; the
  apex for a custom domain. Bare `localhost` on 443 is too likely to collide, and `hall` saves little. Its label is a
  reserved slug (already enforced). The daemon gets the dashboard's Host unchanged (no rewrite on that route) and
  accepts it in fronted mode (`server/security.ts`), so `daemon.url` and write Origins are the real public ones.
- **`proxy.publicPort`** (default 443) is the HTTPS port in links. Setting it to `proxy.httpsPort` is fronted mode
  without any redirect (links carry `:4443`): useful where no redirect can be installed (a container, no systemd).
- Caddy **2.7 or later** (2.6.4 ignores the socket's `|0600` mode; verified). HTTP/3 is off (it would advertise the
  high UDP port in `Alt-Svc`). Every name gets an internal-CA certificate (`local_certs`), so `.test` and made-up TLDs
  never go to public ACME. HTTP → HTTPS is Hallway's own redirect, which knows the public port.
- **Rejected:**
  - a root Caddy with the admin API on TCP (any local process can reconfigure a root process: the escalation path);
  - a root Caddy with the API on a user-only Unix socket (the user's own processes, e.g. a malicious install script,
    still escalate);
  - a root Caddy with `admin off` and a privileged reload helper (sudo for every new app);
  - a user Caddy on `0.0.0.0:443` (macOS allows it unprivileged, but it exposes every app to the LAN, even with a
    `remote_ip` filter);
  - on Linux, `setcap cap_net_bind_service` on a Hallway-owned Caddy, which the roadmap had listed: whoever reaches the
    admin API could then bind any privileged port on any address, and every Caddy upgrade must re-apply it;
    `net.ipv4.ip_unprivileged_port_start` (machine-wide); `iptables` (nftables is the default backend on every
    current distribution, and a table of our own is cleaner to remove);
  - a root dnsmasq on :53 or a drop-in in Homebrew's dnsmasq (root for no reason; edits the user's dnsmasq), and
    `/etc/hosts` per app (sudo per app, no wildcards).
- **Unverified on macOS** until CI's macOS job or a real Mac runs them: pf `rdr` on `lo0` for locally originated
  connections, the anchor surviving a reload of `/etc/pf.conf` by another tool and an OS update, `pfctl -E`'s enable
  reference outliving the LaunchDaemon's process, `security add-trusted-cert` without a GUI prompt, the `port` line in
  `/etc/resolver/<base>`, Safari (Q-SAFARI-LOCALHOST). See `11-research-notes.md`.

### D48 — Setup, teardown and doctor for fronted mode; the dashboard's second address (2026-10-16)

> **Updated by D65 (2026-10-17):** setup first chooses a tier (`--trust user|system|none`, or a question on a
> terminal); a step may now also be `[you]` with no sudo (trusting the root for your account). Teardown also removes
> the forwarders and user-domain trust, and clears `proxy.trust`/`proxy.scheme`. doctor's checks follow the tier (see
> D65). The macOS golden plans are per tier (`test/fixtures/proxy/setup-darwin*.txt`).

- **Setup is a plan of printed steps** (`server/proxy/setup.ts`): facts are gathered read-only, the plan is a pure
  function of them (golden files for macOS and Linux), and `--print` prints it. Steps are `[Hallway]` (its own files
  and user-level jobs), `[you]` (`brew install caddy`/`dnsmasq` when missing and Homebrew is there) and `[sudo]` (each
  command shown exactly; a file to install as root is written to `generated/setup/` as the user first, shown, then
  copied with `sudo install`). Already root: no `sudo` prefix.
- **Idempotent by asking the real thing:** the root's fingerprint in the trust store; the installed files' exact text
  and a TLS handshake on 443 meeting Hallway's CA (tried with the old dashboard name too, since Caddy only answers for
  names it serves); `config.yaml` already set. A failed command stops the run; running setup again resumes.
- **Refused** before anything runs: `.local`; the 51 whole-TLD entries on Chromium's HSTS preload list (extracted
  2026-10-16: `.dev`, `.app`, `.page`, …); `.example` and `.invalid`; anything else on 80/443 or on Caddy's or dnsmasq's
  ports (named with PID and command; on macOS, where `lsof` can't see root's sockets, also a connection to 443 that
  doesn't meet Hallway's CA, plain HTTP included); a missing helper with no way to install it; on Linux, no systemd,
  `nft` or CA store. **Warned:** a delegated TLD, a made-up TLD (IANA's list, cached a week in `cache/iana-tlds.txt`;
  failing to fetch is itself a warning), Caddy older than 2.7, a listener on 2019. `--domain` needs two labels.
- **`hallway teardown`** removes only what it finds (resolver, dnsmasq job, redirect, trusted root, Caddy job), sets
  `mode: direct`, and has `--print` too. `--uninstall-packages` uninstalls Homebrew's `caddy`/`dnsmasq`; on Linux it
  only says to use the package manager. The CA stays in the data home, unused.
- **`hallway doctor`** in fronted mode (`server/proxy/doctor.ts`) checks Caddy (version, job, socket answering and
  private, running config = `generated/caddy.json`), who holds Caddy's ports and 80/443, a TLS handshake through the
  redirect that verifies against Hallway's root, the HTTP redirect, the root trusted, a Firefox note, `*.localhost`
  resolution (a warning: browsers resolve it themselves), and for a custom domain the TLD, dnsmasq (running, loopback
  only), the resolver file and resolution of `<base>` and a name under it.
- **The dashboard:** in fronted mode a card's address is the hostname, and the port is a quiet `:5622` link beside it
  that goes straight to `http://localhost:5622`, round the proxy (the door plate already shows the number). The API
  gains `AppView.directUrl` (always the direct address). Direct mode is unchanged.
- **The fallback page** (`generated/fallback.html`) is self-contained (the dashboard's tokens inlined, from a copy of
  `src/theme/tokens.css` that the Vite build puts in `dist/web/`), says which host isn't answering (the daemon, or which app and where Caddy
  looked), how to restart it, and lists every app.
- **Bus subscribers:** the daemon's own modules (prober, thumbnailer, proxy) subscribe as `internal`, and `bus.size`
  counts only the others (open dashboards). Before this, the thumbnailer's subscription made the prober think a
  dashboard was always open.
- **CI** runs it all for real (`scripts/fronted-real.mjs`, "Fronted mode (real …)" jobs on `ubuntu-latest` and
  `macos-latest`, with the runners' passwordless sudo): setup, the v1 criteria with `curl` and the system trust store,
  a squatter on 443, a custom domain, teardown leaving nothing behind.

### D50 — MCP: the SDK's stateless handler at `/mcp`; tools as thin wrappers over the store (2026-10-16)

- **Transport.** `/mcp` is served by the official MCP TypeScript SDK **v2** (`@modelcontextprotocol/server`
  2.3.x, protocol revision 2026-07-28; versions and sources in `11-research-notes.md`) through its `createMcpHandler`,
  mounted with `app.all('/mcp')` in the daemon's Hono app behind `localOnly` (Host, Origin, JSON). The 2026 revision
  removed sessions and the GET stream, so the handler is **stateless**: a fresh `McpServer` per request (cheap: it only
  registers handlers), and 2025-era clients (the `initialize` handshake) are answered statelessly by the same
  factory. GET and DELETE on `/mcp` get 405, as the spec says. A daemon restart therefore breaks no client: there is
  no session to lose. The SDK v1 package (`@modelcontextprotocol/sdk`) was not used: v2 is the stable line, and the
  server package depends only on `zod` and the SDK's core (v1 pulled in Express, CORS, rate limiting and more).
- **Notifications.** Resources `hallway://state` and `hallway://apps/<slug>` (the optional part of `06`) are read from
  the same views as `/api/state` and `/api/apps/:slug`. The daemon's event bus drives `notifications/resources/updated`
  (and `resources/list_changed` on an `apps` event) through the handler's `notify`, delivered on a
  `subscriptions/listen` stream. `resources.subscribe` is advertised to **2026-era clients only**: a 2025-era client
  served statelessly has no stream to receive them on. The MCP endpoint subscribes to the bus as an
  **internal** listener (the flag D47's proxy introduced), which `EventBus.size` doesn't count, so an MCP server never
  looks like an open dashboard to the prober (D38's live mode).
- **Tools** are those of `06`, each a thin wrapper over `Store` (D7) and `views.ts`; claim and ignore share
  `claimObserved`/`ignoreObserved` with the HTTP API. Semantics the table left open:
  - `declare_app` **creates only** (`If-None-Match: *`): replacing an existing app could drop its `service:` block or
    change its port, which MCP must never do. So it takes no `etag`; an existing slug is a conflict pointing at
    `update_app`. It also accepts `host` and `icon` (harmless fields of the file format).
  - `update_app` is a JSON merge patch (D33). `service` in the patch (even `null`) is refused; `port` is refused unless
    it equals the current port (so echoing an app's config back is fine).
  - `remove_app` is refused for an app with a `service:` block (removing it would orphan the job; `hallway app rm`
    stops it first, D41).
  - `update_bookmark` (new `Store.updateBookmark`) merge-patches one link in place, keeping its position and comments.
  - Inputs are loose objects, so a `service` key reaches the handler and is refused with a reason (D10) rather than
    silently stripped by the schema; any other unknown key is refused by the store (D33).
  - Results are the written entity plus `etag` and `file`, as JSON text and `structuredContent`. Failures are tool
    errors (`isError`), prefixed `Conflict:` (with the current etag), `Invalid:` (with the issues) or `Refused:`.
- **Rejected:** sessions with the 2025-era SDK transport (state to lose on every daemon restart, and a GET stream the
  current spec has dropped); a hand-written JSON-RPC server (the SDK handles both eras, header validation and
  cancellation); `outputSchema` per tool (every result is already typed in `shared/api.ts`; schemas would duplicate them).

### D51 — `hallway mcp` is a byte-level bridge; `hallway hook check-command` denies with Claude Code's JSON (2026-10-16; resolves Q-HOOK)

- **The bridge** reads newline-delimited JSON-RPC on stdin and POSTs each message to the daemon's `/mcp`, writing back
  the JSON body or each event of an SSE response. It knows nothing about the tools, so it can't drift from them, and
  it works for both protocol eras. What it adds is what the HTTP binding asks of a client: `MCP-Protocol-Version`
  (from the request's `_meta`, else the version a 2025-era `initialize` negotiated), `Mcp-Method`, and `Mcp-Name`
  (Base64-sentinel-encoded when not header-safe); and stdio's `notifications/cancelled` becomes aborting that request's
  HTTP response. It finds the daemon as every command does (D44, D46); with none it exits 1 with a message saying how
  to start one (the MCP client shows it in its logs). If the daemon goes away later, each request gets a JSON-RPC
  error saying so, rather than hanging.
- **The hook** reads Claude Code's `PreToolUse` payload (`tool_input.command`; source and date in
  `11-research-notes.md`) and, for a command that starts a dev server directly, prints
  `{"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": "deny", "permissionDecisionReason": …}}`
  and exits 0. The reason gives the `hallway run <slug> -- <command>` to use, with the slug from the working
  directory's name, `'$PORT'` added in the flag the tool needs (`--port '$PORT' --strictPort` for Vite, `-p` for
  Next, an argument for `http.server`), or a fixed port in the command replaced by `'$PORT'`.
- Detection splits the command line the way a shell would (quotes, `&&`, `;`, `|`, `&`, subshells, comments,
  redirections), strips wrappers (`VAR=x`, `env`, `nohup`, `timeout`, `exec`, `time`, `sudo`) and runners (`npx`,
  `pnpm exec`/`dlx`, `bunx`, `uv run`, `bundle exec`), then matches package scripts named like servers (`dev`,
  `start`, `serve`, `preview`, `watch`, `develop`, and `dev:web`-style variants) and a table of tools with their
  serving subcommands (so `vite build`, `next build`, `astro check` pass). `hallway …` itself, `--help`/`--version`
  and mentions inside strings pass. A payload it can't read is let through: a hook must never block work it doesn't
  understand. Known false positive: `npm start` in a package whose start script isn't a server.
- Never installed automatically (`06`); the guide and the website show the `settings.json` entry.
- **Rejected:** the SDK's client and server in the bridge (two protocol stacks to keep in step, for no gain over
  forwarding); exit code 2 with the reason on stderr (also honoured by Claude Code, but the JSON decision is the
  structured form and leaves stderr for real errors); blocking backgrounded starts only (a foreground `npm run dev`
  is the same orphan once the session ends).

### D52 — No token on `/mcp` (resolves Q-MCP-AUTH, 2026-10-16)

- `/mcp` has the same trust boundary as the rest of the daemon: 127.0.0.1 only, loopback `Host`, a local `Origin`
  when one is sent, JSON bodies (so a cross-site form post can't reach it). The MCP spec's own requirement for local
  servers is Origin validation against DNS rebinding, which this is. Anything that can reach loopback as this user can
  already edit the data home directly, which is everything MCP can do, and MCP can't start processes (D10, D53). A
  token would protect nothing those files don't already give away, and every client would need configuring with it.
- Revisit if MCP ever gains process control, or if the daemon ever listens beyond loopback.
- **Rejected:** a bearer token in `state/` (no protection, real friction); OAuth (the spec's authorisation flow is
  for remote servers).

### D53 — No `restart_app` (or any process control) in MCP (resolves Q-MCP-RESTART, 2026-10-16)

- v2's acceptance criterion is that **no MCP tool can start a process**; a restart starts one. The "middle ground"
  relied on the command coming from a file the user approved, but `apps/<slug>.yaml` is writable by any agent with
  file access (files first, D7), and `hallway service regenerate` rewrites the job from it, so "installed via the CLI"
  doesn't prove the user approved the command that would run. A KeepAlive job already restarts itself when it exits.
- An agent with a shell can run `hallway restart <slug>` under its own permission model, which is where the user
  decides what it may run. MCP stays a description layer: one simple invariant a user can rely on.
- **Rejected:** `restart_app` for services with `keepAlive` only, or only when the installed job matches the YAML
  (still starts a process; the check is subtle and easy to get wrong in a later change).

### D54 — "Lost at last reboot": what counts, where it's kept, and how it's started again (2026-10-16)

- **What counts as lost.** When `state/boot.json`'s boot time has moved on (D18), the lost set is every observation in
  `state/observed.json` that was **alive at the end of the previous boot** and **isn't listening now**. "Alive at the
  end" is "seen in the last scans before the boot": its `lastSeen` is before the new boot time, after the previous
  one, and within two scan intervals plus a minute of the newest such `lastSeen`. A server stopped by hand a day before
  the reboot was last seen long before that, so it isn't blamed on the reboot. One item per port (the latest
  observation). Declared apps are covered by the same records (the scanner records every listener, declared ports
  included); an app the scanner never recorded (scanning off, or its port ignored) is lost when the prober's last
  sample before the boot was `healthy` or `unhealthy` (`state/health.sqlite`, kept 48 h).
- **Not yet listening is not lost.** A service that starts at login can still be starting when the daemon's first scan
  runs (both start at login). If any such app isn't listening at the first scan, the daemon waits out
  `services.startGraceSeconds` and scans again before deciding. "Not listening" is the same id listening again, or, for
  an item with an app, anything answering on the app's port.
- **Kept in `state/lost.json`** until every item in it is dismissed (the file is then removed), so a daemon restart
  doesn't lose the notice; the next reboot **replaces** it (what the older notice listed was not alive before the newer
  boot, so it can't be "lost" by it, and merging two reboots' lists would make the banner's date wrong). `state/` stays
  safe to delete: losing the file loses only the notice.
- **Back is live, not a removal.** An item that is listening again (restarted by one of the actions, by hand, or by its
  job) stays listed as `● back` until dismissed, computed on every read from the latest scan and the prober, and
  announced with a `reboot` event when it changes. The banner counts what is still not running and turns calm when
  everything is back. Removing items as they come back would make the one-click action look as if it had deleted the
  row, and would hide what the reboot did.
- **The actions are `hallway run`** (`runApp`, the CLI's code path), so the process belongs to launchd or systemd,
  never the daemon: **Restart once** is `run` without `--persist` (an app that is already a service keeps its recorded
  choice); **Make it a service** is `run --persist` (start at login, restart on exit: `service add`'s settings). An item
  with no app yet is first registered as a claim would register it (its own port, D17; name, project directory,
  `expected: adhoc`) with the command and directory recorded while it was alive; the slug is the scanner's suggestion
  unless the request gives one. No command recorded, or a directory that no longer exists, is refused with a plain
  reason and nothing is written. The daemon gives the job the start grace period (`starting`, not `down`).
- **Not in MCP.** `get_status` reports the notice (read-only, with each item's directory, branch, command and whether
  it's back), and so do `llms.txt` and `/agent-guide.md`; the actions are HTTP routes for the dashboard and `hallway
  lost` for the terminal. No MCP tool starts a process (D10, D53).
- **Rejected:** comparing against everything seen since the previous boot (blames the reboot for servers stopped days
  earlier); keeping the notice only in memory (a daemon restart would lose it, and the daemon restarts after upgrades);
  restarting lost things automatically (the user may not want all of them, and some won't work any more); a
  `restart_lost` MCP tool (D53); a slug form on every row (the scanner's suggestion is what Claim pre-fills, and the API
  and `--slug` take another).

### D55 — The generated card, and which tier a door shows (2026-10-16)

- **The card** (`server/thumbs/card.ts`) is a drawing of one of the dashboard's doors: the slug's door paint (the same
  FNV hash and ten paints as `src/lib/colour.ts`), raised panels under an arch, the knob, and a brass plate carrying
  the address; on it the name (Fraunces), `repo @ branch` and a framework chip (JetBrains Mono), the last two from the
  scanner's identity. 320×200 drawn at 2×: a 640×400 PNG, the size a screenshot is stored at.
  - Rendered with `@resvg/resvg-js` (a runtime dependency: ~70 kB plus one native binary of ~4 MB for the platform)
    with **only the bundled fonts** (`loadSystemFonts: false`), so the bytes are the same on every machine; a test
    checks the text vanishes with no fonts, which proves nothing falls back to a system font.
  - **Fonts:** static, Latin-subset TrueType instances of the dashboard's own OFL faces (Fraunces SemiBold at opsz 48,
    Inter Medium, JetBrains Mono Regular), cut from the `@fontsource-variable` devDependencies by
    `scripts/card-fonts.py` and committed in `assets/fonts/` with their licences: 160 kB on disk, ~98 kB more tarball
    (836.1 → 933.8 kB). resvg wants plain TrueType and draws a variable font at its default instance, hence static.
    `assets/`, not `server/`: the package ships no source directories (`smoke:pack` checks).
  - Text is measured without a font parser: JetBrains Mono's advance is exactly 0.6 em, and names use a generous
    0.6 em average for Fraunces, cut with an ellipsis. Glyphs outside Latin draw as boxes (as in Local Review).
  - **Colours:** tokens.css isn't shipped, so the card carries a copy of the paints, lift, shade, lamplight, plate and
    ink; `test/thumbs-tiers.test.ts` fails if they drift from tokens.css, so D28's one source of truth holds.
  - Drawn lazily: the ETag is a hash of what the card shows (computed for every AppView without drawing), the PNG only
    when its bytes are asked for (never for a 304), then kept in memory per slug. ~10 ms a card.
- **Which tier** (`pickThumb`): `favicon` (the default) → the favicon, else none; `screenshot` → the screenshot, else
  the favicon, else none; `card` → the card. **A card is never a silent fallback for a missing favicon.** Judged with
  screenshots (`11-research-notes.md`, "Thumbnails"): a card on a door repeats the name printed right under it and
  shrinks its address to a plate too small to read, while the monogram door reads at a glance. So `card` is a mode
  you choose (uniform, labelled doors), and an app with no picture still has none.
- **How the dashboard draws each** (`AppView.thumbKind`, additive): a favicon as before (the small tile; its colour is
  the paint); a **screenshot as the door's glass**, set in the panels' frame clear of the knob, with the paint (picked
  from the screenshot) around it and the number plate on top; a **card as the whole door**, replacing the CSS one.
  The state filters (closed, boarded up) apply to the picture too. The drawer shows a screenshot as a preview and never
  a card (it already says everything a card says).
- **Rejected:** the card as the favicon-mode fallback (above); the card in the 32 px tile (illegible); opentype.js
  for measuring (a dependency for a few pixels of precision); reading tokens.css at run time (not shipped); system
  fonts (different bytes per machine, slow scans).

### D56 — Screenshots: a browser installed into the data home at run time, never a dependency (2026-10-16)

- `hallway thumbs enable` runs `npm install playwright-core@<pinned>` into `cache/browser/` (with its own package.json,
  so npm doesn't climb into a project above the data home), then that copy's `install --only-shell chromium` with
  `PLAYWRIGHT_BROWSERS_PATH=cache/browser/ms-playwright`, writes `installed.json`, and sets `thumbnails.mode:
  screenshot` through the store (comments kept). About 300 MB (measured on Linux: 278 MB of headless shell and ffmpeg,
  14 MB of playwright-core). The daemon `import()`s playwright-core from that path, so the package neither contains
  nor resolves it, and a base install never downloads a browser (v2 criterion 3; `smoke:pack` checks).
  - `disable` sets the mode back to `favicon` and deletes `cache/browser/` and `cache/thumbs/`; the daemon sees the
    config change, closes its browser and forgets its pictures. `refresh [slug]` asks the daemon
    (`POST /api/thumbs/refresh`, 409 when screenshots are off) and waits for the shots. `status` says what's installed.
  - npm is the one beside the running Node (where a global install puts it), else PATH's. Playwright's version is
    pinned in `server/thumbs/browser.ts`; an upgrade that bumps it needs `hallway thumbs enable` again (idempotent).
  - `cache/` because it's machine-written, git-ignored and regenerable: no change to the data home's layout.
- **Shooting** (`server/thumbs/shots.ts`): healthy apps only (declared or discovered, never bookmarks), one page at a
  time in one browser that closes after two idle minutes. 1280×800 at `deviceScaleFactor: 0.5`, so Chromium itself
  produces the ~640×400 PNG and the daemon needs no image library. `load`, then network idle, ten seconds in all; a
  page that never goes quiet is shot when time is up; one that refuses the connection isn't, and isn't tried again
  for 15 minutes unless asked. Due when there's none, the app's PID changed (both known), its address changed, or it's
  six hours old; checked every minute, on a `healthy` transition and on `refresh`. Stored as
  `cache/thumbs/<slug>.png` + `.json` (url, pid, takenAt, etag); a `thumb` event when one changes.
  - `--no-sandbox` only when the daemon runs as root (containers, CI); a normal user keeps Chromium's sandbox.
- **Rejected:** `playwright` as an optional peer dependency (npm 7+ installs peers by default, so most base installs
  would get it, and `npm i -g hallway` gives no place to add it by hand); an `optionalDependency` (always installed
  where it can be); `puppeteer` (downloads Chrome on install unless told not to); the system Chrome (not on every
  machine, differs per machine, and could drive the user's real profile); `sharp` or another decoder for downscaling
  (half-scale rendering does it for free).

### D57 — The 90-day view: no rollup scan on every read (2026-10-16)

- Measured with 30 apps and 90 days seeded through `UptimeStore` (`add` → `prune`: 340 k samples, 64.8 k rollups):
  one app's 90-day history took ~47 ms, 28 ms of it the `rollup(now)` each `history()` starts with, a correlated
  `NOT EXISTS` over every sample row that almost always finds nothing.
- `rollup` now remembers the hour it has rolled up to and does nothing until the clock reaches a new hour, then looks
  only at samples since. Samples are written as they're taken, so a finished hour never gains one (anything that ever
  back-fills must use a fresh store). The 7- and 90-day bars are built in one pass over the hour-ordered rows instead
  of a filter per bar. The 90-day view reads only rollups, plus the current hour's samples.
- Result: 6–7 ms for one app's 90 days in the store, ~2.3 ms warm through `GET /api/apps/:slug/history?window=90d`,
  ~160 ms for all 30 apps in a row; the drawer paints 90 days and the latency chart ~42 ms after the click.
  `test/uptime-perf.test.ts` holds it (generous limits: 100 ms one app, 2 s all thirty).
- **Rejected:** an index on `samples(ts)` (measured no faster, and every insert pays for it); caching whole history
  responses (invalidated by every probe, for no measurable gain); a daily rollup table (90 rows instead of 2,160, but a
  second table to keep consistent for a 6 ms read).

### D58 — Windows: supported where feasible, best effort (approved by the author, 2026-10-16; updates the non-goal in `01-background.md` and D26)

- The author asked on 2026-10-16 for Windows support to be explored and built as far as is sensible. Windows moves
  from **non-goal** to **supported where feasible, best effort**: macOS stays primary and Linux sits alongside it
  (D26); Windows comes third. It runs natively (not through WSL) and, like everything else, **never needs
  administrator rights** (the Windows twin of "never require root in the daemon").
- **Verified only on GitHub's hosted Windows runners** (`windows-latest`: Windows Server, an administrator account,
  no interactive desktop). Nobody building it has a Windows desktop, so anything that depends on one (a logged-in
  user's session, a real browser, behaviour without administrator rights) is listed as **"unverified on a real
  Windows desktop"** in `11-research-notes.md`.
- **Built in stages, each useful alone:**
  - **A (this decision):** a `win32` platform behind the same interface (`server/platform/win32.ts`). The daemon,
    dashboard, store, watcher, prober, uptime history, HTTP API, MCP, agent guide and the CLI's file commands run on
    Windows. Unit tests run on `windows-latest` (Node 22.13 and 24) and `smoke:pack` installs and runs the packed
    tarball there. Until stage B the scanner sees nothing, and until stage C `hallway run` and `hallway service`
    refuse with a message saying so; the platform says what it can't do rather than guessing.
  - **B:** the scanner on Windows (listeners, process info, boot time, the ephemeral range).
  - **C, if feasible:** managed services as per-user scheduled tasks.
- **Out of scope: fronted mode on Windows.** Its parts have no user-level equivalent: a 443/80 redirect means
  `netsh interface portproxy` (administrator, and it runs inside the IP Helper service), trusting a root means the
  machine certificate store, custom domains mean the hosts file or a DNS client policy, and Caddy's admin API is a Unix
  socket in the data home. `hallway setup` refuses before it looks for or writes anything (exit 1, with the reason);
  `hallway teardown` says there is nothing to undo. Apps keep their `http://localhost:<port>` addresses.
- **WSL2:** a Hallway installed inside a WSL distribution is a Linux install and sees that distribution's servers, not
  Windows'. That stays incidental, as before.
- **How the code stays honest:** `win32.ts` uses `path.win32`, and `darwin.ts`, `linux.ts`, `launchd.ts`, `systemd.ts`
  and the fronting recipes now use `path.posix`, so each platform's logic is tested on every OS (D26's rule), Windows
  included. The repository is checked out with LF line endings everywhere (`.gitattributes`): golden files, fixtures and
  `AGENT-GUIDE.md` are compared byte for byte, and the parsers split on `\n`. Data-home-relative names (the store's
  `file`, the watcher's event keys) are written with `/` on every OS. Tests that exercise something Windows genuinely
  lacks (POSIX exec bits and `#!` lines, Caddy's Unix socket) are skipped there with the reason (`onWindows()` in
  `test/fixture.ts`); nothing else is.
- **Rejected:** WSL-only support (a Hallway inside WSL can't see the Windows-side servers, which is the point; and it
  is just the Linux build); keeping Windows a non-goal (the platform layer already isolates the OS-specific parts, and
  most of the daemon is portable Node); `process.platform` checks scattered through the server (D26); fronted mode
  through an elevated helper service (a second, privileged component to install and keep secure, for one OS).

### D59 — The scanner on Windows: netstat, tasklist, and one PowerShell call that reads each working directory from the PEB (2026-10-16)

- **Listeners:** `netstat -ano -p TCP` and `-p TCPv6`, with names from `tasklist /FO CSV /NH`, about 0.3 s
  together. A listening row is told by its foreign address (`0.0.0.0:0` / `[::]:0`), not by the state word, which
  Windows localises (`LISTENING`, `ABHÖREN`, `ÉCOUTE`, …); tasklist is read by column for the same reason. Names drop
  `.exe` (`node`, as lsof and ss show it), so `ignore.yaml`'s process rules and the noise list work alike everywhere.
  The kernel's own HTTP.sys listeners (WinRM on 5985 and 47001, IIS) belong to `System`, PID 4, which is on the noise
  list with the other Windows service hosts.
- **Process details:** one `powershell.exe -NoProfile -EncodedCommand …` per scan, for the listeners' PIDs only:
  `Win32_Process` (CIM) gives the command line, executable path, parent and creation time; the command line is split
  into argv by the C runtime's rules (`splitCommandLine`). Windows doesn't re-parent, so "orphaned" means the parent
  PID is no longer running, or is now a newer process that reused it.
- **The working directory, which Windows doesn't expose:** the same script compiles a small C# reader (`Add-Type`)
  that opens the process with `PROCESS_QUERY_LIMITED_INFORMATION | PROCESS_VM_READ` and follows its PEB to
  `ProcessParameters.CurrentDirectory`, the approach psutil has shipped for years. A user's own non-elevated processes
  grant this without administrator rights; elevated processes, other users' and services' don't, and 32-bit (WOW64)
  processes are skipped (their PEB has other offsets). Those come back with no directory, and the observed tray shows
  the command line instead, with a tooltip saying why.
- **Cost:** about 0.5 s warm, and several seconds for the first call on a fresh machine (.NET, CIM and the C# compile).
  It runs once per scan (every two minutes by default) and only for listeners that survive the noise filter.
- **Boot time:** `os.uptime()` (D58). **The ephemeral range:** `netsh int ipv4 show dynamicport tcp`, read
  positionally (localised labels), falling back to 49152–65535.
- **Checked on a real Windows runner**, as its administrator and as a fresh standard user through a scheduled task
  (`scripts/scanner-real-win.mjs`, CI's "Scanner (real Windows, standard user)"); the parsers are tested on every OS
  against output captured there (`test/fixtures/platform/win32-*`).
- **Rejected:** `Get-NetTCPConnection` for the listeners (structured, but a PowerShell start on every scan, where
  netstat is instant); parsing netstat's state word (localised); `handle.exe` or another Sysinternals tool (not
  installed, and a licence click-through); a native addon (Hallway ships no compiled code); WMI's
  `Win32_Process.ExecutablePath` alone as the identity (it names the runtime, `node.exe`, never the project); asking
  for administrator rights to read every process (never: D58).

### D60 — Managed services on Windows: a per-user scheduled task at logon, running `hallway supervise` (2026-10-16)

- **The daemon and each managed app are a scheduled task** in Task Scheduler's root folder, named by its label
  (`\hallway.daemon`, `\hallway.app.<slug>`, D19), registered with `schtasks /Create /XML` as the user, with no
  administrator rights and no stored password: `LogonType` `InteractiveToken` and `RunLevel` `LeastPrivilege`.
  RunAtLoad is a `LogonTrigger` for that user; there's no time limit (`PT0S`), and battery and idle conditions are off.
- **Task Scheduler can't do the rest of what launchd and systemd do,** so the task runs a small supervisor,
  `hallway supervise <job.json>` (`server/platform/supervise.ts`), and the supervisor does it:
  - it runs the job's argv in its directory, with the user's environment plus the job's (PATH first, merged
    case-insensitively, since Windows spells it `Path`);
  - it appends stdout and stderr to the job's log files, which keeps the copy-then-truncate rotation of D43 working
    (append mode writes at the end of the file, so after a truncation they land at the start);
  - with KeepAlive, it starts the job again 10 s after it exits (launchd's ThrottleInterval, systemd's
    `RestartSec`). Task Scheduler's own `RestartOnFailure` restarts only a task that failed to *start*, not one whose
    program exited;
  - it writes `<label>.state.json` with its PID, the job's PID and the last exit code. That is how `status` knows
    what's running without parsing `schtasks /Query`, whose words are localised;
  - it re-reads the job file at every start, so a regenerated job takes effect at the next restart, the way systemd's
    `daemon-reload` works.
- **The action is `conhost.exe --headless`** running the supervisor (`node <cli.js> supervise <job.json>`), so no
  console window opens at logon. A `.cmd` or `.bat` program (npm's shims: `npx`, `vite`) runs through `cmd.exe /d
  /s /c`, since Node refuses to spawn one without a shell.
- **Files** live in `%LOCALAPPDATA%\hallway\tasks\`: `<label>.json` (the job; what `hallway service` and doctor read
  back), `<label>.xml` (the task as registered, UTF-16) and `<label>.state.json`.
- **The lifecycle verbs:**
  - `start` is `/Change /ENABLE`, then `/Run`;
  - `stop` kills the supervisor's process tree (`taskkill /T /F`), then runs `/End` and `/Change /DISABLE`, so the next
    logon doesn't start it (D41: a stop is durable);
  - `restart` is a kill and a `/Run`;
  - `remove` is a kill and a `/Delete`, and deletes the three files.
- **The PATH trap on Windows:** a bare command is looked up with `PATHEXT`'s extensions, as cmd.exe does, so `vite`
  finds `vite.cmd`, never the extensionless `#!/bin/sh` script npm puts beside it. Real paths come from
  `fs.realpathSync.native`, which resolves junctions such as fnm's per-shell links; `fnm_multishells` directories are
  dropped from PATH as on the other OSes.
- **What it doesn't do:** run while the user is logged off. A task that does that needs the user's password stored
  with it, or a service account and administrator rights (D58 rules out both). Lingering's Windows equivalent is
  therefore absent, and `hallway service install` says so.
- **Checked for real** on `windows-latest` by CI's "Services (real Task Scheduler)" job (`scripts/services-real.mjs`,
  like the launchd and systemd jobs): install, restart, run, stop, start, `--persist` surviving a killed process, log
  rotation while the job writes, regenerate, doctor, and removal leaving nothing behind. Unverified on a real Windows
  desktop: a real logon starting the tasks, and a logoff stopping them.
- **Rejected:**
  - a Windows service (needs administrator rights to install, and runs outside the user's session);
  - the Startup folder (no restart, no stop, a console window, nothing to query);
  - the `HKCU\...\Run` key (the same, plus registry edits);
  - NSSM or WinSW (a third-party binary to download, and they install services);
  - PM2 (a dependency with its own daemon, D3);
  - Task Scheduler's `RestartOnFailure` alone (it doesn't restart a program that exits);
  - `schtasks /Create /TR` without XML (no way to remove the time limit or the battery conditions);
  - wscript or a VBS launcher for the hidden window (`conhost --headless` ships with Windows 10 1809 and later).

### D61 — No job runs Hallway from npx's cache (2026-10-16)

- **The bug:** `npx hallway service install` wrote a daemon job whose program was the CLI in npx's per-invocation
  cache (`~/.npm/_npx/<hash>/node_modules/hallway/dist/server/cli.js`; `%LocalAppData%\npm-cache\_npx\…` on
  Windows). npm prunes that cache when it likes, so the service broke silently at some later login, and it was
  pinned to that version: `npm i -g hallway@latest` didn't upgrade it. `PER_SHELL_PATTERNS` already kept `_npx` off
  a job's PATH (the PATH trap), but nothing looked at Hallway's own script.
- **One pure function decides it,** `transientInstall()` in `server/services/transient.ts`, on the string alone (so
  POSIX and Windows paths are tested on every OS): `_npx` (npx), `pnpm*/dlx/` (pnpm 9+'s dlx cache), `bunx-*`
  (bunx's temporary install) and `dlx-<pid>` (older pnpm dlx, yarn dlx).
- **Every write of a job that runs Hallway's CLI refuses** with a ServiceError (exit 1): "Hallway is running from
  npx's cache, which npm can delete at any time. Install it first: `npm i -g hallway`, then run `hallway service
  install` again." That's the daemon's job on every OS, and on Windows every job, since each task runs `hallway
  supervise` (D60). The check sits in `Services` (`refuseTransient`, called from its one `write`), so `service
  install`, `restart`, `regenerate`, `run`, `start`, `service add` and Lost's revive are all covered, and the
  commands that would first write YAML (`run`, `service add`, Lost's revive) call it before they do, so a refusal
  leaves nothing behind. Removing a job (`service uninstall`, `service rm`, `stop`) still works from npx. On macOS and
  Linux an app's job runs the app's own command, and fronted mode's Caddy and dnsmasq jobs run those programs, so
  they're unaffected.
- **`npx hallway` and `npx hallway serve` keep working:** a foreground daemon lasts as long as the terminal, which is
  what trying it out wants. The docs say so: `npx hallway` to try it, `npm i -g hallway && hallway service install`
  to keep it.
- **doctor warns** (`job-transient`) about an existing job whose program (its manifest; on Windows, the task's
  supervisor command) is in such a cache, with the fix `npm i -g hallway && hallway service regenerate`. A warning,
  not a failure: it works until the cache is pruned.
- **Rejected:**
  - copying the package somewhere lasting (into the data home) and pointing the job there: a second, hidden install
    that `npm i -g hallway@latest` wouldn't upgrade either;
  - resolving a global `hallway` on PATH and using it instead: it may be a different version from the one the user
    ran, and it silently does something other than what was asked;
  - a warning instead of a refusal: the failure comes much later, at a login, with nothing on screen;
  - refusing `npx hallway serve` too: nothing about a foreground run outlives the cache.

## Alternatives considered for the whole product

| Option | Why not |
|--------|---------|
| hotel (typicode) | Closest match but dormant since Oct 2023 (122 open issues). Borrow UX ideas only. |
| Homepage / Homer / Dashy / Heimdall | Hand-maintained YAML recreates the original problem; no discovery, fronting or services. |
| localias + a dashboard | Per-alias `/etc/hosts` edits (sudo each time), no wildcards, no persistence. |
| PM2 + dnsmasq + Caddy, hand-wired | A recipe, not a product; nothing ties registry, routing and dashboard together. |
| Coolify / Dokploy | Server PaaS; far too heavy. |
| launchd plists by hand | Verbose, error-prone (the PATH trap), no overview. |

### D62 — Orphaned means nothing supervises it; a cwd that says nothing doesn't name the listener (2026-10-16)

Run on a real Mac, 0.5.0 flagged a LaunchAgent in its own project directory, a `brew services` job and a job started
in `/` as **orphaned**, named the `brew services` job after Homebrew's own repository ("Homebrew @ stable", its cwd
being `/opt/homebrew`), and showed **exposed** with no explanation.

- **Orphaned = PPID 1 (or a `systemd --user` subreaper) *and* no service manager runs it.** launchd is the parent of
  every job it runs as well as of every true orphan, so PPID 1 can't tell them apart.
  - **macOS:** `launchctl list`, run as the user, prints `PID  Status  Label` for the jobs loaded in the user's domain
    (`brew services` jobs included); a PID in it is that job's process. It's run once per scan, and only when a
    process has PPID 1, through the same runner as `ps` and `lsof` (`darwinProcesses` is the pure part). Root's
    LaunchDaemons aren't listed, and needn't be: their sockets belong to another user, which lsof doesn't show.
  - **Linux:** `/proc/<pid>/cgroup`'s innermost unit (cgroup v2's `0::` line, else v1's `name=systemd`), if it's a
    `.service` other than `user@<uid>.service`. A terminal's shell is in a `.scope` (a login session, or an app scope
    under the user manager), which isn't supervision. This also catches a process *below* a service's main process.
  - **Windows:** nothing to look up. Windows doesn't re-parent, so orphaned already means the parent has exited, and
    a scheduled task's process (Hallway's `hallway supervise`, D60) has a live parent. `supervisor` is null there.
  - The supervisor is reported: `Observation.supervisor` and `ListenerIdentity.supervisor` (`{ manager, label }`),
    shown as `launchd: <label>` / `systemd: <unit>` in the observed tray, the drawer, `hallway scan` (a SUPERVISED BY
    column when any row has one) and `--json`, and the Claim form notes that the service manager already keeps it
    running, so it needn't also become a Hallway service.
- **Known non-project directories don't identify a listener** (`nonProjectDir`, server/scanner/identify.ts): exactly
  `/`, the home directory, `/tmp`, `/var`, `/opt`, `/usr`, `/usr/local`, `/srv`, `/Users`, `/home` and a few more
  (projects can live below these), and anything at or below a package-manager prefix or system directory
  (`/opt/homebrew`, `/usr/local/Homebrew`, `/usr/local/Cellar`, `/home/linuxbrew/.linuxbrew`, `/nix`, `/usr/lib`,
  `/System`, `/Library`, `~/Library`, `C:\Windows`, `C:\Program Files`, …). The project-root walk stops at them too,
  so a subdirectory of `/opt/homebrew` doesn't find Homebrew's `.git`. Such a listener has no project and no git.
- **Naming order:** the project in a real cwd; else the supervisor's label, shortened (`homebrew.mxcl.<formula>` and
  other reverse-DNS labels to their last part, `application.<bundle id>.<n>.<n>` to the app, `<unit>.service` to the
  unit); else the executable, unless it's a bare runtime or shell (`node`, `python3`, `bash`…); else, as before, the
  HTTP `<title>` in the dashboard and `process :port` in the label. The fallback is `ListenerIdentity.displayName`,
  and the suggested slug uses it too.
- **Exposed explains itself:** an accessible tooltip on the badge (focusable, `aria-describedby`, shown on hover and
  focus, hidden on Escape) and a note under "Bound to" in the drawer, both with the actual socket (`*:4666`).
- **Rejected:** a list of supervisor parents (`launchd`, `systemd`) instead of a lookup: it's what made every
  LaunchAgent an orphan. `launchctl print gui/<uid>` for the PIDs: its format is documented as not for parsing, and
  `list`'s three columns are stable. `launchctl procinfo <pid>`: needs root. Reading a LaunchAgent's plist to match
  its program against the command line: slow, and wrong for wrappers. Excluding non-project cwds from identification
  only at `/` and `~` (as before): `/opt/homebrew` is a git repository, so a prefix has to be named.
- **Observation ids** hash the project root or else the cwd, so a listener that used to be identified by a prefix's
  repository gets a new id (and a new row in `observed.json`) once; nothing else changes for it.

### D63 — Local domains are discoverable: the startup banner, a dismissible dashboard panel, a header control, doctor (2026-10-17)

> **Updated by D65 (2026-10-17):** the panel offers the three tiers, and the dashboard *can* now run setup, for No admin
> and No prompts only (the open "set it up from here" question, answered for the tiers that need no administrator).

Run on a real Mac as a service, 0.5.2 gave `ERR_CONNECTION_REFUSED` at `https://hallway.localhost`: fronted mode is
opt-in (D15, D47) and nothing in the CLI or the dashboard said it existed, that it was off, or how to turn it on.

- **The startup banner** (`server/banner.ts`), modelled on Local Review's: a HALLWAY wordmark in half blocks (6 rows,
  fits 80 columns), copper to lamplight amber, and the version, only on a terminal (or with `FORCE_COLOR`), colour by
  Node's own detection (`NO_COLOR`, `TERM=dumb`…), a one-line title on a narrow terminal. Then always
  `Hallway on <url>` and `Data home: …` together (scripts wait for them), `Dashboard: <https url>` in fronted mode, a
  three-line hint in direct mode where fronted mode can work, and, from npx's cache (D61), how to keep it running.
  `--quiet` (every service job) prints only the first line, so service logs carry no art and no hints.
- **Already running:** `hallway serve` on a port where a Hallway daemon answers `/api/health` says
  `Hallway is already running at <url>` and exits 0 (the `npx hallway` with the service installed case). Something
  else on the port is still exit 1, now saying it isn't Hallway.
- **The dashboard** reads `fronting` in `/api/state` (`FrontingInfo`: unsupported, mode, the dashboard's and an app's
  address, the last push error) from a provider (`server/proxy/status.ts`, registered by `serve`): with no provider
  (an older daemon) it shows nothing. In direct mode, a **Local domains are off** panel above the apps says what they
  give, how setup works, the two commands with copy buttons, and links to the website. In the header, a
  **Local domains** control: off, it opens the same content as a dialog (the way back to a dismissed panel, with
  "Show this on the page again"); on, it shows the dashboard's host with a tone from doctor's networking checks, and
  the dialog lists them with their fixes. `GET /api/fronting` runs those checks on request only (they probe Caddy, the
  redirect, the resolver), cached for 15 s, keyed on `domain` and `proxy` so a config edit invalidates them;
  `?fresh=1` reruns them. On Windows (`fronting.unsupported`, D58) the dashboard shows neither.
- **The daemon stays unprivileged and only reports.** The dashboard shows status and commands to copy; it never runs
  setup. The panel's actions are one component (`SetupActions`), so a future "set it up from here" (Ed's open question:
  a native admin prompt on macOS) slots in beside them without reshaping the panel.
- **Dismissal is persisted in `config.yaml`** (`dashboard.hints.localDomains`, default true), through the store, by
  a narrow `PATCH /api/hints` that accepts only known hint names with boolean values (not a general config PATCH, so
  the page can't switch modes or ports). It survives across browsers and machines' worth of profiles, and is
  hand-editable like everything else (D7).
- **Doctor:** in direct mode the networking line is a new status, `info` (mark `i`, not counted as a pass, warning or
  problem): local domains are off, so nothing answers at the dashboard's https address (a browser says refused), and
  `hallway setup` turns them on. On Windows it says why they aren't available, with no command to run.
- **Rejected:**
  - `localStorage` for the dismissal: cheaper, but per browser and per profile, and invisible to the files; the
    store costs one route.
  - a general `PATCH /api/config`: more than the dashboard needs, and a page that can rewrite `mode` or `port` is a
    bigger target than one that can hide a hint.
  - running doctor's checks on every `/api/state` (the page must paint in milliseconds, D39), or on a timer in the
    daemon (probes nobody looks at).
  - a warning (not `info`) in doctor for direct mode: it's the default and a fine way to run; a warning would make
    every fresh install look unhealthy.

### D64 — pf told to skip loopback: diagnosed by doctor, cleared by setup when that's safe, never at boot (2026-10-17)

> **Superseded by D65 (2026-10-17).** With the pf redirect retired on macOS, a `set skip on lo0` no longer affects
> fronted mode (launchd's sockets aren't pf rules; CI checks it), so the detection, the parsers and setup's reload
> step were removed. An install that still has the old redirect is told to re-run `hallway setup`, which moves it to
> launchd's sockets. Kept for the record.

On the author's Mac (0.5.2, the first real-Mac run of fronted mode; research notes), `hallway setup` did everything
but the final check: nothing answered on 443. The anchor's four rdr rules were loaded, the `hallway.pf` LaunchDaemon
had exited 0, Caddy answered on 4443, and `pfctl -s Interfaces -v` showed **`lo0 (skip)`**. Something other than
Hallway (pf's enable references named a `pfd`, long gone, from boot) had loaded a ruleset with `set skip on lo0`,
which makes pf ignore loopback entirely, Hallway's rdr rules with it. `set skip on lo0` is in OpenBSD's example pf.conf
and in most VPN kill-switch and firewall-app rulesets, so others will hit this. Loading `/etc/pf.conf` again cleared it
(a main-ruleset load resets the skip flags) and `launchctl kickstart -k system/hallway.pf` loaded the anchor again.

- **Detection lives in the platform layer** (`Fronting.loopbackSkip`, macOS only): `pfctl -s Interfaces -v` for the
  skip, then, only if it's set, `pfctl -s References` (who holds pf enabled, Hallway's own `pfctl` left out),
  `pfctl -s nat` and `pfctl -s rules` (is the main ruleset macOS's stock one: nothing but the `com.apple/*` hooks,
  `rdr-anchor` among them) and `/etc/pf.conf` (does it `set skip on` lo0 itself). pfctl needs root, so each query runs
  as `sudo -n pfctl …`: read-only, and `-n` never prompts; without a cached password it fails and the answer is
  "couldn't check", with how to let it look (`sudo -v`, then doctor again). The parsers are pure, against fixtures.
- **doctor** asks only when nothing answers on 443 with the redirect expected, and then the `redirect` line itself
  says why: "pf is set to skip loopback (lo0), so the redirect is ignored; something other than Hallway set this
  (pf was turned on by …)", with the fix `sudo pfctl -f /etc/pf.conf && sudo launchctl kickstart -k system/hallway.pf`
  and a note that the skip comes back if that tool sets it again. If `/etc/pf.conf` sets it itself, the fix says
  reloading won't help; if the main ruleset has rules of its own, it says reloading would drop them.
- **setup** asks while gathering facts (usually "couldn't check": sudo hasn't been used yet) and plans a `[sudo]` step
  right after the redirect, which reloads `/etc/pf.conf` and kickstarts `hallway.pf`. The step is checked again just
  before it runs (sudo has a cached password by then) and runs only if the skip is set, `/etc/pf.conf` doesn't set it,
  and the main ruleset is stock; otherwise it prints why and does nothing (and a skip already known to be unsafe to
  clear is a warning, not a step). The final check reports the skip as the cause instead of "nothing answered".
- **The boot LaunchDaemon does not clear the skip.** It stays one fixed `pfctl -E -a com.apple/hallway -f …`. Whatever
  set the skip runs at boot too, in an order launchd doesn't promise: if it runs after `hallway.pf`, a reload at boot
  is undone anyway; if before, reloading `/etc/pf.conf` at boot replaces that tool's main ruleset, which may be a VPN
  kill switch's block rules, a silent security regression on every boot that no one was shown. setup's reload is
  different: it's printed, run once, when someone is watching, and only when the ruleset it replaces is stock.
- **Rejected:**
  - clearing the skip at boot (above), or a watcher that clears it whenever it reappears: it fights the other tool,
    forever, as root;
  - editing `/etc/pf.conf` to remove a `set skip on lo0` it contains: OS updates rewrite it, someone put the line
    there on purpose, and Hallway never edits pf.conf (D47);
  - `set skip` with an interface list that leaves lo0 out, loaded by Hallway: it's a main-ruleset option, so the same
    reload under another name;
  - a root TCP forwarder on 127.0.0.1:443 (a LaunchDaemon with launchd `Sockets`) instead of pf: immune to pf's skip,
    but a privileged process handling every byte of every request, and a binary Hallway would have to ship or vet.
    Worth revisiting only if the skip turns out to come back at every boot on many machines;
  - running pfctl through an interactive `sudo` in doctor: doctor is read-only and must never prompt.
- **Smaller fixes from the same run:** setup's `brew install` runs as
  `/usr/bin/env HOMEBREW_NO_AUTO_UPDATE=1 HOMEBREW_NO_INSTALL_CLEANUP=1 HOMEBREW_NO_ENV_HINTS=1 brew install …`, so
  Homebrew's auto-update and hints don't bury setup's steps; and the redirect's first `launchctl bootout` (expected to
  fail: nothing is loaded yet) is `quiet`, its stderr dropped, so "Boot-out failed: 3: No such process" no longer
  looks like an error. sudo prompts on the terminal, not stderr, so a password prompt still shows.

### D65 — **Accepted**: fronted mode without admin rights, in three tiers; launchd's sockets handed to Caddy by Node forwarders (2026-10-17)

> **Amended by D70 (2026-10-18):** the tiers are now called **User certificate** (`user`, "No admin" below),
> **System-wide certificate** (`system`, "System-wide") and **No HTTPS** (`none`, "No prompts"); User certificate is
> always the recommended one (the admin/MDM-based recommendation below is gone); the dashboard shows them as a
> settings list. The dashboard's Turn on raising macOS's trust dialog from the LaunchAgent daemon is **verified**.

**Status: accepted by the author on 2026-10-17, with option 2 below (Node forwarders, no native code), and built**
(0.7.0). The author asked whether fronted mode can work on a Mac where admin is granted only briefly (MDM). The
experiments are in `11-research-notes.md`, "Fronted mode without admin rights" (CI runners) and "… verified on a real
Mac" (the author's Mac, 2026-10-17). It supersedes D47's pf redirect on macOS (every tier), and updates D48 and D64;
"As built" at the end of this entry records what was settled while building it, and what is still unverified on a
real Mac.

**What the experiments changed.** D47 assumed loopback 443 needs root on macOS, hence the pf redirect. It doesn't
have to: **launchd binds `127.0.0.1:443`, `[::1]:443` and `127.0.0.1:80` for an ordinary LaunchAgent** (its
`Sockets` key; the sockets are created by launchd, as root, and handed to the job), with no sudo and no prompt, and
Caddy served `https://hallway.localhost/` on them (the mechanism also verified on a real Mac, on loopback 444). And
trusting a root **for the user only** needs the user's own password or Touch ID (`com.apple.trust-settings.user` is
`authenticate-session-owner`), never an admin's; on a real Mac it asked only for Touch ID, and Safari, Chrome and
Apple's curl then trusted the certificate. Linux has neither: no
unprivileged 443 (`ip_unprivileged_port_start` 1024; user socket units get EACCES), but the user's NSS database (what
Chrome reads) is writable without any prompt.

**The tiers.** What each costs, and what links look like (the dashboard, an app `review`):

| | **No prompts** | **No admin** (proposed default on macOS) | **System-wide** (today's setup) |
|---|---|---|---|
| macOS URLs | `http://hallway.localhost`, `http://review.localhost` | `https://hallway.localhost`, `https://review.localhost` | the same, and custom domains (`https://review.myname.internal`) |
| macOS asks for | nothing | the user's **own** password or Touch ID, once (trusting the root for this account) | an admin password (the root in the System keychain; for custom domains the resolver file) |
| Linux URLs | `http://review.localhost:4480` | `https://review.localhost:4443` | `https://review.localhost` (and custom domains) |
| Linux asks for | nothing | nothing (the root goes into `~/.pki/nssdb`) | sudo (nftables redirect, the system CA store, the resolver) |
| Trusted by | n/a (no certificate) | Safari, Chrome, Apple's curl (verified on a real Mac); Firefox with `enterprise_roots` (*unverified*). Linux: Chrome/Chromium only | everything that reads the system store, for every account |
| Breaks | `Secure` cookies in Safari (and `__Host-`/`__Secure-`); apps that insist on `https:`; no custom domains | tools with their own CA bundle (Node without `--use-system-ca`, Python's certifi, Homebrew's curl, containers), as today; no custom domains | nothing new |

- **One mechanism for 443/80 on macOS, in every tier: launchd's sockets.** The `hallway.caddy` LaunchAgent gains a
  `Sockets` dictionary (`127.0.0.1` and `::1`, 443 and 80) and Caddy listens on the fds instead of 4443/4480. If it
  holds up on a real Mac, **the pf redirect is retired**: no LaunchDaemon, no anchor, no D64 `set skip on lo0`
  failure, and the System-wide tier needs admin only for trust and the resolver. Teardown keeps removing an old
  install's anchor and LaunchDaemon. How Caddy gets the fds is the one open choice:
  1. **(Preferred) a tiny native helper**, `hallway-sockets` (about 40 lines of C: `launch_activate_socket`, `dup` the
     fds onto 3…n without close-on-exec, `exec` Caddy with `fd/3`…), shipped prebuilt in the npm package as a
     universal, ad-hoc-signed Mach-O. One process, Caddy on the real sockets, no extra hop. Cost: the package's first
     native file, a macOS build step in the release workflow, and allow-listing tools (e.g. Santa) on managed Macs may
     block an unknown binary, though they may block Homebrew's Caddy too.
  2. **No native code: Node forwarders.** One LaunchAgent per socket with `inetdCompatibility { Wait = true }`, each
     running `hallway forward 4443` (a byte pipe on `listen({ fd: 0 })`; measured 11–17 ms per new connection vs 13 ms
     direct). Only Node, which every Hallway user already runs, but three more processes and a hop.
     **Chosen by the author (2026-10-17).** The native helper (1) is **deferred**, not rejected: it may come later, and
     the forwarders sit behind one seam (`Services.forwardersUp` / `forwardersInstalled` / `removeForwarders`, and the
     plan's single "Have launchd hold loopback …" step) so that swapping them for it changes nothing a user sees.
  (`/usr/bin/nc` per connection also works, 27 ms, but spawns a process per connection and its handling of
  long-lived WebSockets is unverified: rejected as the main path.)
- **Caddy must not try to bind :80 itself.** With its own certificates, Caddy still starts an HTTP→HTTPS redirect
  server on `http_port` (80 by default), which fails with EACCES as the user (seen on the author's Mac). Hallway's
  config already sets `http_port` and its own redirect (D47); with launchd's fds, the redirect server listens on the
  :80 fd and automatic redirects stay off, so nothing in the config names a bare privileged port.
- **Trust per tier.** No admin: `security add-trusted-cert -r trustRoot -k ~/Library/Keychains/login.keychain-db
  <root>` (no `-d`, no sudo); teardown `security remove-trusted-cert <root>` (may prompt the user again) and
  `security delete-certificate -Z <sha1>`. Only from a command the user runs in a GUI session: headless it waits on
  the dialog forever (verified), so setup keeps its timeout and, with no console user, says to run it at the Mac. On
  Linux: `certutil -A -d sql:$HOME/.pki/nssdb -t C,, -n "Hallway Local CA" -i <root>` (what setup already does
  alongside the system store), plus a note for Firefox profiles. System-wide: today's commands.
- **Custom domains stay System-wide only.** `/etc/resolver/<base>` and the resolved drop-in need root, and plain HTTP
  on a custom name isn't a secure context (D6). The one admin-free custom name is a domain the user owns with public
  DNS → 127.0.0.1 and a DNS-01 certificate: possible later as an advanced option (it needs an API token, a Caddy
  built with a DNS module, and fails on resolvers with rebinding protection), not part of this.

**`hallway setup`.** On a terminal with no tier given, it asks (the default marked; "recommended" is No admin when the
user isn't in the `admin` group or the Mac is MDM-enrolled, from `profiles status -type enrollment`, which needs no
privilege):

```
Local domains: open your apps by name instead of by port.

  1) No admin       https://review.localhost   macOS asks for your own password once, to trust
                                               Hallway's certificate for your account.   (recommended)
  2) System-wide    https://review.localhost   Needs an administrator: trusts it for every account;
                                               custom domains (--domain) need this.
  3) No prompts     http://review.localhost    Plain HTTP. Browser APIs that need a secure context still
                                               work on .localhost; Safari drops Secure cookies.
Which? [1]
```

Flags for scripts and the dashboard: `--trust user` (1), `--trust system` (2), `--trust none` (3); `--domain`
implies `--trust system` and says so. The choice comes first; then D67's plan, its "what will prompt" line and
`Continue? [y/N]` as today. For No admin the plan has no `[sudo]` step at all, and the user-domain trust step is marked
`dialog` (D67) with the words "macOS will ask for your Touch ID or password to change *your* certificate trust
settings. This is not an administrator prompt." No prompts has neither, so its line says nothing will prompt. Setup records the choice in
`config.yaml` as `proxy.trust: user | system | none` (doctor reads it) and, on Linux, sets `proxy.publicPort` to
`httpsPort` (or `httpPort` for none) when it installs no redirect; `none` also sets `proxy.scheme: http`. Switching
tier is re-running setup with another `--trust`; it removes what the old tier added.

**`hallway doctor`** (lines as printed; `i` is D63's info status):
- every macOS tier: `✓ 443 and 80 on loopback: launchd, for hallway.caddy` (from `launchctl print` and a connection)
  or `✗ something else answers on 127.0.0.1:443 (<name, pid>)`; the TLS (or HTTP) check against
  `https://hallway.localhost` as today.
- No admin: `✓ Hallway's root is trusted for your account` (`security dump-trust-settings`, user domain);
  `i Not trusted system-wide: other accounts, and tools that bring their own CA list, won't trust it`, with
  `NODE_OPTIONS=--use-system-ca` / `NODE_EXTRA_CA_CERTS=<root>` for Node; Linux: `i Only Chrome/Chromium trust it;
  curl, Node and Firefox need <root>`.
- No prompts: `✓ http://hallway.localhost answers (plain HTTP)`; `i Safari won't keep Secure cookies over plain HTTP:
  an app that signs in with them won't stay signed in there. hallway setup --trust user adds HTTPS with one password
  prompt.`
- Leftovers: an old pf anchor or LaunchDaemon still installed after the switch: `⚠ … no longer used; hallway teardown removes
  it (needs admin, once)`.

**The dashboard** (D63's panel and header control): the "Local domains are off" panel shows the three tiers as three
choices, each with its URL, what it will ask for, and its command to copy (`hallway setup --trust user`, …), the
machine's recommended one first (`FrontingInfo` gains `suggested: 'user' | 'system' | 'none'` and `admin: boolean`).
Because tiers 1 and 3 need no sudo, D63's open "set it up from here" becomes possible for them: a **Turn on** button
that asks the daemon to run setup with `--trust none` (no prompt at all) or `--trust user` (the macOS dialog appears
on the user's screen; *unverified* that it does when the daemon, a LaunchAgent, triggers it rather than Terminal;
**verified on a real Mac 2026-10-18: it does**, D70).
That adds a write route that installs a LaunchAgent; it would get the same Host/Origin checks as every write and
accept only those two tiers, never `system`. The header control, once on, names the tier ("Local domains · no
admin").

**Rejected:** the native helper's costs for now (a first native file in the package, a macOS build step in the release,
an unknown binary on allow-listed Macs): deferred, see option 1. Also rejected: a user Caddy on `0.0.0.0:443` with any filter (LAN exposure; `IP_BOUND_IF` lo0 was verified *not* to
stop inbound packets on another interface); Linux user socket units (EACCES, verified) or `setcap`/the sysctl (D47);
a Hallway-owned public domain with its certificate's key in the package (the CA must revoke it, BR 4.9.1.1); making
plain HTTP the default (Safari's `Secure` cookies, and HTTPS keeps the question closed, D6).

**Printed commands avoid zsh's paste traps.** On the author's Mac, zsh's `url-quote-magic` (oh-my-zsh) backslash-escaped
`;`, `>` and `(` after URLs in a pasted multi-line command. Anything Hallway prints for copying (doctor's fixes, the
dashboard's copy buttons, the docs) should be one command per line with no shell metacharacters right after a URL,
or say to run it in bash.

**Verified on a real Mac (2026-10-17, the author's, not managed):** user-domain trust with Touch ID only, honoured by
Safari, Chrome and Apple's curl (Q-USER-TRUST); a user LaunchAgent's `Sockets` on a privileged loopback port, with
no sudo and no prompt, not reachable on en0.

**As built (2026-10-17).**
- **Forwarders** (`server/forward.ts`, `server/services/spec.ts` `forwards`/`forwardSpec`): `hallway.forward.https`,
  `…https6`, `…http`, `…http6`, one per address (inetd mode hands a job one socket), each `node <installed cli.js>
  forward <Caddy's port>`, to 127.0.0.1 whatever the family; plain HTTP has only the two on 80. `RunAtLoad` and
  `KeepAlive` false: launchd starts one on its first connection and again on the next if it ever exits; `start` never
  kickstarts it and `restart` unloads and loads it (launchd binds the socket afresh). The pipe allows half-close, lets
  `pipe` carry backpressure, has no timeouts, never crashes on a connection's error, and logs a refused upstream once a
  minute. `hallway forward <port> --listen <port>` listens on a port instead of fd 0, for trying it by hand. Measured
  through it on Linux (forwarder → Caddy → Vite 8): a real HMR update after 20 s idle, no reload.
- **D61 applies to the forwarders** (they run Hallway's CLI): `refuseTransient` covers `hallway.forward.*`, and setup
  refuses up front on macOS from npx's cache (`Services.cliProblem`), before anything changes. `service regenerate`
  rewrites them from config.yaml like the daemon's job; doctor checks their Node and program like any job.
- **The tier** is `proxy.trust` (absent: none chosen; a fronted install from before the tiers is `system`), with
  `proxy.scheme` (`http` for none) and `proxy.publicPort` (Linux user/none: 4443/4480; the default 443 means 80 with
  `scheme: http`). Every link (API `url`s, `FrontingInfo`, `/llms.txt`, the fallback page, `hallway open`, setup and
  doctor) comes from one `publicUrl(host, proxy)`.
- **Recommended tier:** macOS as above; Linux System-wide for a user in `sudo`/`wheel`/`admin` (or root) when systemd
  and `nft` are there, else No admin. Without a terminal, or with `--yes` or `--print`, and no `--trust`: the current
  tier, else the recommended one, said in one line. `--domain` with another `--trust` is a usage error.
- **Switching tier removes what the old one added**, each found by asking the real thing: the pf redirect of an older
  install (macOS) or the nftables redirect (Linux, leaving System-wide); system-wide trust (leaving System-wide);
  user-domain trust (going to No prompts, or to System-wide on macOS; on Linux System-wide's trust includes the NSS
  database, so it stays); a custom domain's resolver and dnsmasq (any tier but System-wide goes back to `*.localhost`).
  The plan says "Moving from <old> to <new>: what the old tier added is removed (that needs sudo, this once)".
- **macOS user trust:** found with `security find-certificate -a -Z` on the login keychain and the root's name in
  `security dump-trust-settings`; removed with `security remove-trusted-cert` then `delete-certificate -Z` (both may
  fail harmlessly, marked as possibly asking). The step refuses up front when the console user isn't this user (`stat
  -f %Su /dev/console`: SSH), since the dialog would wait forever. **Linux user trust:** `certutil` on
  `sql:~/.pki/nssdb`, made first (`certutil -N --empty-password`) if Chrome hasn't run; no certutil is a refusal with
  how to install it.
- **What will ask** (D67) is said for every plan, now including "Nothing here will ask for a password."
- **D64's pf-skip detection is gone** with the pf redirect: launchd's sockets aren't subject to pf's `set skip`
  (checked in CI). doctor names an old pf redirect as left over (`leftover-redirect`: "`hallway setup --trust <tier>`
  removes it (it needs admin, this once)"), and a leftover system-wide trust in another tier (`leftover-trust`).
- **The dashboard** (PR B): `FrontingInfo` gains `suggested`, `admin` (from `machineFacts`, asked once when the daemon
  starts) and `tiers` (`TierOption`s, the recommended first: name, URL, what it asks for, the command, `canTurnOn`).
  D63's panel shows the three as cards with a Copy button each, and **Turn on** for No admin and No prompts, which says
  what will happen and what will ask, then `POST /api/fronting/setup {"trust":"user"|"none"}` (the usual Host, Origin
  and Content-Type checks; 400 for `system` or anything else; 409 while one runs). The daemon runs
  `setupUnattended`: the same facts and plan as `hallway setup`, refused if the plan has any sudo step (moving off
  System-wide: "this needs sudo once (…), so it runs in a terminal"), output captured, never a terminal prompt. The
  page follows `GET /api/fronting/setup` (state, log, error) from App level, since the panel goes away the moment
  config.yaml says fronted; on success a toast and the dialog with doctor's checks. The header names the tier
  (`hallway.localhost · no admin`). An older daemon sends no tiers, and the panel falls back to its two commands.
- **CI** (`scripts/fronted-real.mjs`): 0.6.0's System-wide setup from npm, migrated by this build; the criteria
  System-wide (launchd on macOS, `[::1]` too, a 30 s idle TLS connection through the forwarder, pf told to skip lo0
  without effect); a custom domain; then No admin as a plan (macOS) and for real (Linux, NSS), No prompts for real
  everywhere; teardown leaving no forwarder, pf file, trust or NSS entry.

**Still unverified on a real Mac** (CI's macOS runner covers launchd's sockets on 443/80 and `[::1]`, the migration from
0.6.0 and plain HTTP, but has no person at the screen): the forwarders after logout/login and a reboot; whether
removing *real* user trust settings prompts; Firefox's `enterprise_roots` with a user-domain root; Docker Desktop (or similar) already
holding `127.0.0.1:443` (setup should refuse: "443 answers, but not with Hallway's certificate"); on a managed Mac,
the "Background Items Added" notification and whether MDM blocks user LaunchAgents with `Sockets`; `hallway teardown`
on a real Mac.

> **Updated 2026-10-21 (the author's work Mac, managed):** MDM allowed the user LaunchAgents with `Sockets`: the
> dashboard's Turn on (User certificate) succeeded once Rancher Desktop's Traefik was off (D71), and macOS showed its
> "Background Items Added" notification for Caddy. Chrome then needed quitting and reopening to drop a certificate error
> it had seen before (D72).

> **Updated 2026-10-17/18 (real Mac, the author's, not managed):** the three items above that are no longer
> listed — the No admin trust step run *by `hallway setup` itself* (a System-wide → No admin migration, with D67's
> plan and `Continue?` prompt, one sudo password and then Touch ID), Safari and Chrome loading
> `https://hallway.localhost` and app subdomains through the forwarders with no warning, and Vite HMR through
> launchd → forwarder → Caddy (0.7.1, after the D68 fix) — are now verified. So is the trust dialog when setup runs
> from the LaunchAgent daemon (the dashboard's Turn on), 2026-10-18 (D70). Details and what's still open:
> `11-research-notes.md`, "Fronted mode, HMR and the upgrade restart on a real desktop Mac".

### D66 — Brand marks for doors with no favicon; the door-number plate is dropped (2026-10-17)

The author, on a real Mac: Ollama (port 11434) shows a plain "O" monogram, because its server answers "Ollama is
running" with no `<link rel="icon">` at all — tier 1's only fallback is the hashed monogram. "I feel like this could
look a lot slicker if these applications had much clearer brand identity… like the Okta dashboard: a bunch of logos
that are easy to see at a glance." Separately, the floating port-number plate in the middle of each door (D23's
"door-number plate" idea, built in v0) kept getting clicked by mistake: it sits over the door's live area but isn't
itself a click target, and the port already appears in the address line underneath.

- **The port plate is removed from the door face.** The port still reads in the address line (`localhost:5622`) and,
  in fronted mode, in the secondary `:5622` link back round the proxy (`hw-door-direct`, unchanged) — both already
  existed, so no information is lost, only a non-clickable decoration that duplicated it and ate clicks meant for the
  card. `docs/05-ui.md`'s "Visual direction" table and "Ideas to explore" are updated; the door itself (`.hw-door-link`,
  `position: absolute; inset: 0`) was always the one click target and is unaffected.
- **A brand registry stands in for the monogram when there's no favicon and `icon: auto`.** Priority, highest first:
  an explicit `icon: si:<slug>` (new; never falls through, even for an unknown slug — a typo is a miss, not a silent
  substitute) → the existing favicon tier → an automatic registry match → the monogram. A custom `icon:` (a URL, a
  path, an emoji) that failed to resolve is left alone, never silently overridden: auto-matching only runs for `auto`
  or unset.
- **Matching is pure and entirely client-side** (`src/lib/brands.ts`, tested under `node:test`). Every hint it needs —
  process name, full command, the supervisor's label (`homebrew.mxcl.ollama`, D62), the app's name/slug, and its
  declared port — is already on `AppView` (`identity`, `config`), sent to the dashboard for other reasons, so no
  daemon change was needed to resolve a match. Tokens are matched whole (split on anything but a letter, digit or
  `-`, so a dotted supervisor label splits into its parts), never as a substring, against a curated keyword list per
  brand; a well-known default port (`11434` → Ollama, `5432` → Postgres, …) is tried only when nothing else matches,
  and only for ports no other common tool shares (an ambiguous port hint is worse than none — the generator throws if
  two curated entries claim the same one). Deliberately excluded: frontend framework icons (Next.js, Vite, …) — their
  dev servers typically ship their own favicon already, so a registry entry would be redundant at best and a second,
  competing source of truth at worst; and bare runtimes or generic words (`node`, `python`, `http`) are kept out of
  every keyword list so they can never match (tested).
- **The registry is a curated, generated subset, not the whole `simple-icons` package.** `simple-icons` (CC0; see its
  `DISCLAIMER.md` for brands' own trademarks) is a **devDependency** only, ~16 MB unpacked for ~3500 brands, almost
  none of which anyone runs on a dev machine. `scripts/brand-icons.mjs` extracts title, hex and SVG path for a
  curated list (`CURATED`, ~45 self-hosted/infra tools: Ollama, Postgres, MySQL/MariaDB, MongoDB, Redis, SQLite,
  Grafana, Prometheus, Jupyter, RabbitMQ, Elasticsearch/OpenSearch, Kibana, InfluxDB, nginx, n8n, Supabase, MinIO,
  Portainer, Gitea, Jenkins, WordPress, Ghost, Consul, Traefik, Caddy, CouchDB, Neo4j, Kafka, Keycloak, Nextcloud,
  Home Assistant, Plex, Jellyfin, Airflow, Metabase, Superset, Airbyte, Meilisearch, Uptime Kuma, Qdrant, Temporal,
  Logstash, Vault, Milvus) into `src/lib/brands.data.ts`, committed, with **no `simple-icons` import left at run
  time** (`smoke:pack` and the bundle size prove it: the generated file is ~65 kB of source, not 16 MB). `icon:
  si:<slug>` only reaches this curated set; a brand not in it needs an entry added (`CURATED` + re-run the script),
  or a direct favicon/image/path `icon:`.
- **The door's paint comes from the brand's own hex when one matches** (`paintFor`, unchanged: it already accepted
  any colour, not only one read from a favicon's pixels), toned down the same way a favicon's colour is (D28); the
  mark itself is drawn bigger than a favicon tile (`.hw-tile--brand`, 56 px vs. 44 px) so it reads as the hero, in the
  monogram's own ink formula (the door's paint, darkened) rather than the brand's raw hex, which keeps it legible
  regardless of how light or dark that hex is (Ollama's own simple-icons hex is pure black).
- **Rejected:**
  - keeping the port plate but making it `pointer-events: none`: it would still visually read as clickable (it sits
    dead centre, where a user's eye and cursor land first) and still duplicate the address;
  - bundling all of `simple-icons` as a runtime dependency: 16 MB for ~3500 brands nobody runs locally, against the
    package's existing discipline of keeping anything the dashboard doesn't need at run time out of `dependencies`;
  - fetching icons from Simple Icons' CDN at run time: a network dependency and a privacy leak (the daemon would tell
    a third party which brands of software someone runs) for a feature the spec requires to work offline;
  - scraping an app's bundle or binary for an embedded icon (e.g. a macOS app bundle's `.icns`): fragile across
    frameworks and platforms, and no safe, generic way to extract one from an arbitrary process;
  - matching on the HTTP `Server` response header or page `<title>`: neither is captured for a *declared* app today
    (`ListenerIdentity` carries no title; `sniff.ts`'s title is scanner-only, for not-yet-claimed listeners) — adding
    that capture is server-side scope this PR doesn't need, since process/command/supervisor/port already resolve
    the motivating case. Left as a follow-up if a brand with no distinguishing executable name ever needs it;
  - a server-side `thumbKind: 'brand'` rendered through the existing thumbnail pipeline (`GET /…/thumb`): every hint
    the match needs is already client-visible, so a server round trip would add latency and an extra endpoint for no
    benefit, and would have made "favicon beats registry" (tried first, replaces nothing if it fails) harder to keep
    simple than "no thumbnail → try the registry" already is on the client;
  - the macOS app-bundle icon for processes under `/Applications/*.app`: deferred as a follow-up (noted in the PR),
    not attempted here — it would need `server/platform/darwin.ts` to read and decode an `.icns`/`Info.plist`, which
    is new daemon-side scope beyond this PR's door/thumbs-only diff, and no app on the author's own machine (Paddock,
    Ollama) is bundle-launched, so there was nothing to verify it against.

### D67 — setup and teardown ask before they act: the plan, what will prompt, `Continue? [y/N]` (2026-10-17)

Asked for by the author after the first real-Mac run: `hallway setup` started changing the machine the moment it was
typed. Its steps were printed as they ran, but the first sudo prompt arrived before anyone had seen the whole plan,
and the second prompt (macOS's own dialog for the trust step) came as a surprise.

- **Before anything runs** (after the facts are gathered and nothing refuses), setup prints the plan, the same text
  `--print` shows, and then one line saying what will ask for what: sudo's password in the terminal, and, on macOS
  when the trust step is still to do, a separate system dialog (Touch ID or password) for changing certificate trust
  settings, which macOS has required since Big Sur even for root. Then `Continue? [y/N]`.
- **The default is no.** Only `y`/`yes` (any case) goes ahead; Enter, Ctrl-D or anything else prints "Nothing was
  run." and exits 1 (it didn't do what was asked; scripts can tell).
- **`--yes`** skips the question (and the up-front plan: each step is still printed as it runs, so a log shows
  everything). It's for scripts and CI; the agent guide tells agents never to pass it for the user.
- **No terminal and no `--yes` is a usage error** (exit 2, with the usage), before anything runs: a question nobody can
  answer must not turn into a silent yes or a hang. "A terminal" is stdin and stdout both TTYs.
- **teardown** asks the same way (its plan, what will prompt, the question). Its "Nothing to undo" and Windows'
  "nothing to undo" exit before asking, and so does a setup that refuses.
- The words for the OS dialog are the platform's (`Fronting.trustDialog`, macOS only); a plan step that may raise it is
  marked `dialog` (setup's trust step). Teardown's untrust (`security delete-certificate`, D47's research notes) ran
  headless on CI, so it isn't marked; unverified on a desktop Mac.
- **Rejected:**
  - asking before each sudo step instead of once: more questions, and still no view of the whole plan first;
  - default yes (`[Y/n]`): the point is that typing the command alone changes nothing;
  - treating no terminal as yes (as some installers do): a pipe or an agent's shell would then run sudo steps unasked;
  - `-y` as well: one spelling, and a short flag is easy to add later, hard to take back.

### D68 — Loopback means both families: probe 127.0.0.1 and ::1, and Caddy dials `localhost` (2026-10-18; resolves Q-IPV6)

Found on the author's real-Mac run of 0.7.0: `hallway run hmr -- npx vite --port '$PORT' --strictPort` waited 30 s and
said "nothing was listening on port 5100", and `https://hmr.localhost` showed the fallback page ("Nothing answered at
127.0.0.1:5100"). Vite was up, on `[::1]:5100` only: with modern Node on macOS, `localhost` resolves to ::1 first, and
Vite, Astro, Next and most dev servers bind `localhost` by default. So this hits nearly every frontend user on a Mac.

- **An app's `host:` that is loopback or a wildcard** (`127.0.0.1`, `::1`, `localhost`, `0.0.0.0`, `::`, `*`, or left
  out) **means "this machine, either family"** (`server/loopback.ts`). Anything else (a LAN address, `127.0.0.2`, a
  container's name) is used exactly as written.
- **Whatever checks a port tries both**, the configured family first: the prober's TCP connect (then the HTTP request
  goes to the address that accepted, with that address as `Host`), `hallway run`'s readiness wait and its "port already
  in use" check, `start`/`restart`'s wait, `status` without a daemon. The address that answered is recorded:
  `AppHealth.address` (`127.0.0.1` or `::1`) in the API, and `hallway run` prints it (`hmr is up: … (listening on
  [::1]:5100)`).
- **Caddy dials `localhost:<port>`** for such an app. Caddy's dialer (Go's) resolves `localhost` and, on a refused
  connection, tries the next address at once, **per connection**: verified with Caddy 2.11.7 against servers on ::1
  only, 127.0.0.1 only and both (`test/proxy.test.ts` runs the real Caddy where CI installs it; research notes,
  2026-10-18). So the route follows the app when it moves between families (a Vite upgrade, a config change) with no
  config push, and there's no window where Caddy holds a stale address. It also matches the app's own choice: a dev
  server that binds `localhost` binds what the same resolver says `localhost` is.
- **`Host` to the upstream** (D9) is now `localhost:<port>` rather than `127.0.0.1:<port>`. Every DNS-rebinding defence
  we know of accepts `localhost` (Vite, Local Review, Django's and Rails' development defaults).
- **Thumbnails** fetch the page at `http://localhost:<port>/` (Node's fetch tries both families; so does the screenshot
  browser).
- **Messages never name one family when both were tried**: run's timeout says "nothing was listening on port 5100
  (127.0.0.1 or ::1)", and the fallback page "Nothing answered on port 5100 (127.0.0.1 or ::1)".
- The core's claim still writes `host: ::1` for a listener on IPv6 loopback only (D38); harmless now (::1 is tried
  first), and accurate.
- **Rejected:**
  - an explicit address from observation in Caddy's upstream, pushed again when the bound family changes: more moving
    parts (the prober feeding the proxy, a push per change) for something Caddy's resolver already does per connection,
    and a stale window after every change;
  - two upstreams (`127.0.0.1` and `[::1]`) with `lb_try_duration` and passive health checks: a failed dial marks an
    upstream down for a while, so a server that restarts on the other family is unreachable until then, and an app
    that's down entirely waits out the try duration before the fallback page;
  - asking users to pass `--host 127.0.0.1` to Vite (or Hallway rewriting the command to): every framework spells it
    differently, and the hook (D51) already has enough to do;
  - honouring an explicit `host: 127.0.0.1` as "IPv4 only": the default is indistinguishable from it in the parsed
    config, and the case it would serve (a different server on each family, same port) is vanishingly rare.

**Verified on a real Mac, 2026-10-17/18:** the fix was checked against the exact failure that led to this decision —
Vite 8.3.4 bound to `[::1]` only, now reached through Caddy's `localhost` dial, launchd's sockets and the Node
forwarders, with a real HMR update and no reload on 0.7.1 (`11-research-notes.md`, "Fronted mode, HMR and the
upgrade restart on a real desktop Mac").

### D69 — An upgrade restarts what runs Hallway's own code: `service install`, `regenerate`, `setup`; doctor flags it (2026-10-18)

Found on the author's real-Mac run: `npm i -g hallway@latest` (0.5.2 → 0.7.0), then `hallway service install` said
"It's running", but doctor showed the daemon answering as 0.5.2, with the same pid. The job file was unchanged (the
same global install path), so `up()` saw nothing to restart, and the process that had loaded 0.5.2's code kept serving
the old dashboard and API while the new CLI drove setup.

- **`hallway service install`** asks the running daemon its version (`/api/health`) and restarts it when that isn't the
  CLI's, even with the job unchanged, then waits until the daemon **answers as the new version** (not merely until the
  port answers: the old one may still be answering) and says "Restarted the daemon: 0.5.2 → 0.7.0." A daemon that
  doesn't answer HTTP falls back to its manifest's `hallwayVersion`. If it still answers as the old version after 15 s,
  install fails (exit 1) rather than say "It's running".
- **`hallway service regenerate`** does the same for the daemon (its table says `restarted: 0.5.2 → 0.7.0`), and
  **`service restart`** waits for the new version too and names both.
- **Forwarders** (D65) run `hallway forward` until killed, so one started before an upgrade keeps the old code. Their
  manifest's `hallwayVersion` is the version that last (re)started them; a running one whose manifest is another version
  is restarted by `service install`, `regenerate` and setup's `forwardersUp`. One that isn't running is left alone:
  launchd starts it on the next connection, from the CLI now on disk. Doctor warns about a running stale one
  (`hallway service regenerate` restarts it). The forwarders are byte pipes, so a stale one still works; this keeps
  them from drifting.
- **`hallway setup`**, once its plan has run successfully (never before it's agreed to, or when refused, D67), restarts
  a daemon that answers as another version: from then on the daemon pushes Caddy's config, and an old one would push
  its version's. A daemon that isn't Hallway's service (a `hallway serve` in a terminal) gets a line saying to restart
  it.
- **doctor** fails `daemon-version` when the daemon answering isn't the CLI's version, with `hallway service restart`.
- **App jobs are not restarted.** On macOS and Linux they don't run Hallway's code. On Windows each runs `hallway
  supervise` (D60), but restarting them would restart the user's dev servers; the new supervisor arrives at their next
  restart.
- The upgrade instructions (README, the website's installation and quick start pages) say `npm i -g hallway@latest &&
  hallway service install`, and that it restarts the daemon onto the new version.
- **Rejected:**
  - comparing the process's start time with `cli.js`'s mtime: needs `ps` parsing per platform, and the daemon can just
    be asked;
  - restarting the daemon on every `service install`: a needless dashboard blip (and SSE reconnects) when nothing
    changed;
  - an npm `postinstall` hook that restarts the daemon: install scripts don't run for everyone (`--ignore-scripts`,
    pnpm's defaults), run as whoever ran npm, and would reach into the service manager from a package install.

**Verified on a real Mac, 2026-10-17/18:** `npm i -g hallway@latest && hallway service install` on 0.7.0 reproduced
the bug (the 0.5.2 daemon kept running); the same upgrade step on 0.7.1 restarted the daemon onto the new version, as
designed (`11-research-notes.md`, "Fronted mode, HMR and the upgrade restart on a real desktop Mac").

### D70 — The tiers renamed (User certificate, System-wide certificate, No HTTPS); User certificate always recommended; the panel as a settings list (2026-10-18; amends D65, D63)

The author turned local domains on from 0.7.1's dashboard (torn down first, then **Turn on** for No admin at
`localhost:4255`). It worked, but: "I didn't love the aesthetics of that choice, and it was a little bit
overwhelming." All three tiers were cards at the same level of detail, and on his Mac (an admin, no MDM) the
recommended one, with its highlighted border, was System-wide, the one that needs a terminal and an administrator.
Five treatments were built and compared (branch `tiers-design`, not merged); he chose the settings list.

- **Names.** `user` is **User certificate**, `system` is **System-wide certificate**, `none` is **No HTTPS**, everywhere
  people read them: the dashboard, `hallway setup`'s question, plan and "Tier:" line, doctor, the startup hint,
  `--help`, the API's refusals, the schema's docs (so AGENT-GUIDE.md), the website and README. The names say what
  differs (whose trust store holds the certificate, or that there isn't one) where the old ones named a cost ("No
  admin", "No prompts"), which stopped being the distinction once System-wide stopped being the norm. The header says
  `hallway.localhost · user certificate`.
- **The flags and config values stay** (`--trust user|system|none`, `proxy.trust`): they are what scripts and
  config.yaml files already say, and they still read correctly (whose trust). Help and docs give the name next to the
  value.
- **User certificate is always recommended**, on macOS and on Linux, admin or not, managed or not
  (`RECOMMENDED_TIER` in `server/proxy/tiers.ts`): the question's default, the dashboard's first and pre-chosen row,
  and what `hallway setup` picks with no terminal and no current tier. It never needs an administrator, and the
  dashboard can turn it on. **System-wide certificate is never recommended**: it is the choice for custom domains
  (`--domain` still implies it), for other accounts on the machine, and for tools that read only the system's
  certificates; on Linux also for links without a port.
  - **Linux:** User certificate there means `https://<app>.localhost:4443` and trust in Chrome and Chromium only (the
    user's NSS database; no certutil is a refusal saying how to install it). That is still the right default: no sudo,
    nothing installed system-wide, and the dashboard can do it; anyone who needs portless links, curl, Node or Firefox
    to trust it chooses System-wide certificate, and the panel and doctor say so.
  - `machineFacts` now asks only `id -Gn` (the MDM check, `profiles status`, is gone). Whether the user is an
    administrator only changes how System-wide certificate says it needs one ("an administrator's password" / "an
    administrator (this account isn't one)"; Linux "sudo" / "sudo, which this account doesn't have").
    `FrontingInfo.suggested` is `user` wherever fronted mode can work, and the tiers are in `/api/state` at once rather
    than after the OS has answered. `TierOption` gains `summary` (the collapsed row's line) and `dashboardUrl`.
- **The panel and the header's dialog** (D63) are one card styled like a settings pane: an icon tile and the title
  "Local domains" with one line under it, then the tiers as an inset list with one radio each. The chosen row opens:
  the address (a lock, or an open one for HTTP), what will ask (macOS: Touch ID, "It isn't an administrator prompt"),
  what it gives up, and its action. User certificate starts chosen; the other two are one line each until chosen.
  - **Turn on** (User certificate, No HTTPS) runs at once: 0.7.1's extra confirmation step is gone, because the row
    already says what will ask and on a Mac the Touch ID dialog is itself the confirmation. **System-wide certificate
    has no Turn on**, only its command to copy (D65: never root in the daemon).
  - **Waiting:** on a Mac, User certificate shows "Waiting for Touch ID…"; otherwise "Turning on…" with setup's last
    lines. **Stopped:** the reason in full, then the command to run in a terminal (on a Mac, "If the Touch ID prompt
    was cancelled or went unanswered…": a cancelled dialog looks like any other failure from the daemon, so it's named
    as the likely cause, not asserted), with what setup printed behind a disclosure. **Done:** "Local domains are
    on", the new address and an Open button, shown at once, even before the page has heard that the mode changed.
  - "Dismiss" is "Not now"; it still writes `dashboard.hints.localDomains` (D63).
  - Narrow screens drop the rows' summaries and put Turn on full width. Colours and radii are tokens
    (`--hw-radius-large`, `--hw-radius-tile`, `--hw-tier-chosen`).
- **Rejected** (the other four treatments, screenshots in the exploration chat): a hero card for User certificate with
  "Other ways to set it up" behind a disclosure (one obvious action, but the most space on the page); a one-line banner
  opening a sheet with a segmented control (the most Mac-like flow, but a click more, and the segments made the tiers
  peers again); "Give your doors names", door plates as the choices (the most character, but it hides what HTTPS
  costs); and a one-line banner with an Options menu (too little for someone who has to choose).
- **Rejected:** renaming the flag values to match (`--trust user-cert` …): breaks scripts and config.yaml files for no
  gain in meaning; keeping a machine-dependent recommendation: an admin isn't a reason to recommend the tier that
  needs an admin.

**Verified on a real Mac (the author's, 2026-10-18):** the dashboard's Turn on for User certificate, run by the daemon
as a LaunchAgent, brought up macOS's Touch ID dialog for `security add-trusted-cert` into the login keychain, and
local domains came up afterwards (`11-research-notes.md`, "Fronted mode, HMR and the upgrade restart on a real desktop
Mac"). This was D65's open "does the dialog appear when a LaunchAgent triggers it" (Q-USER-TRUST).

### D71 — Something else on 443/80: named with its tool's own fix, and links on Caddy's own port to coexist (`--port`) (2026-10-21; amends D48, D65, D70)

The author's work Mac (managed, 0.8.0, 2026-10-21): the dashboard's **Turn on** for User certificate showed "Setup
stopped" with two near-identical paragraphs, one per port ("Port 443 (HTTPS) is held by ssh (pid 7090: ssh:
~/Library/Application Support/rancher-desktop/lima/0/ssh…), listening on \*. Hallway won't fight it: …"), the second
starting with a lower-case "port 80", followed by "If the Touch ID prompt was cancelled or went unanswered, run it in a
terminal instead". The holder was **Rancher Desktop**: its Lima VM's `ssh` forwards the k3s **Traefik** ingress on
`*:80` and `*:443` (Traefik is on by default). The Touch ID line was false (no dialog had been shown), the advice was
generic, and the only way forward was to turn off something the user may need. Work machines commonly have one of
these (Rancher Desktop, Docker Desktop publishing 80/443, Colima, OrbStack, Podman, Lima, a local nginx).

- **One message per process (or per recognised tool), whatever ports it holds** (`server/proxy/conflicts.ts`): 443 and
  80 from the same `ssh` are one entry; nginx's master and workers, or Docker's two `docker-proxy`s, are one. Each is a
  `PortConflict` (`shared/api.ts`): ports, process, PID, command line (with `~`), addresses, `exposed` (listening
  beyond loopback, `*` included: reachable from the network, and said so), the tool, the container, and the fix as a
  list.
- **The tool, from the process name and command line**, first match wins: Rancher Desktop (`rancher-desktop` in the
  path), Colima (`.colima`), OrbStack, Docker Desktop (`Docker.app`, `com.docker.*`, `vpnkit`; on Linux `docker-proxy`
  / `dockerd` as "Docker"), Podman (`gvproxy`), Lima (`limactl`, `.lima/`), nginx, Apache (`httpd`, `apache2`), another
  Caddy. Rancher and Colima come before Lima, which they run. Its fix is its own: Rancher Desktop, Preferences →
  Kubernetes → untick "Enable Traefik" (or "Enable Kubernetes"), or `rdctl set --kubernetes.options.traefik=false`
  (wording and flag checked against docs.rancherdesktop.io, 2026-10-21); the container tools, the container, named
  when a read-only `docker ps --filter publish=<port>` can tell (4 s at most; Docker Desktop's, Rancher's and
  OrbStack's CLI directories are searched, since a LaunchAgent's PATH lacks them), else that command to find it; nginx
  and Apache, `brew services stop` / `apachectl` / `systemctl`; anything unrecognised, `kill <pid>` or moving it; a
  holder nobody can see, `sudo lsof`. A container named by Docker beats Rancher's Traefik advice: then the container is
  the cause.
- **Setup stopped before changing anything — checked, and now tested.** The facts are read-only (lsof/ps, a TLS probe,
  `docker ps`), and a refusal returns before D67's question and before any step, in `hallway setup` and in the
  dashboard's `setupUnattended` alike. `test/conflicts.test.ts` runs both against the Rancher fixture with a service
  manager and an `exec` that record any change: none.
- **The error says why** (`SetupError.reason`, `FrontingSetupJob.reason`: `ports`, `refused`, `sudo`, `dialog`,
  `failed`), with `conflicts` and `altPort` for `ports`. The dashboard shows the Touch ID line only for `dialog` (the
  failing step was the one marked `dialog`, D67), or for an older daemon that sends no reason. For `ports` it shows
  the conflicts as structured content in D70's style: the headline ("Ports 443 and 80 are taken by Rancher Desktop"),
  the process and command, a ⚠ line when it's exposed, "To free them:" with the fix, then **Use port 4443 instead**,
  **Try again** and OK.
- **The way to coexist: links on Caddy's own port** (`hallway setup --port <n>`). Caddy already listens on
  `proxy.httpsPort` (4443) and `proxy.httpPort` (4480) as the user; only the step that puts 443/80 in front of it (launchd's
  sockets on macOS, the nftables redirect on Linux) needs those ports. `--port 4443` skips that step (and removes
  forwarders a previous run installed), and setup writes `proxy.publicPort: 4443` through the Store, so every link
  follows, as Linux's User certificate already did (D65): `publicUrl` for the API's URLs, `FrontingInfo`, the banner,
  `hallway open`, `/llms.txt`, MCP, the fallback page, setup and doctor. Caddy's HTTP→HTTPS redirect already carries
  the public port.
  - **The flag.** `--port` takes the standard port (443; 80 for No HTTPS) or Caddy's own (`httpsPort`; `httpPort` for No
    HTTPS); anything else is a usage error saying to change `proxy.httpsPort` instead, so Caddy's port is configured in
    one place. On Linux, `--port 443` with User certificate or No HTTPS is refused (nothing unprivileged can hold 443;
    System-wide certificate can). The API takes the same as `POST /api/fronting/setup {"trust", "port"}`.
  - **Remembered without a new field.** The choice is "publicPort is Caddy's port where the tier would have had
    443/80" (`chosenCaddyPorts`: macOS, every tier; Linux, System-wide certificate; plus D47's hand-set
    `publicPort: httpsPort` from before the tiers). Re-running `hallway setup` without `--port` keeps it (a re-run
    mustn't walk back into the conflict), and so does switching tier. Linux's User certificate always carries 4443, so
    it isn't a choice there, and moving to System-wide certificate still gets the redirect.
  - **Switching back is one command or one click:** `hallway setup --port 443` (the plan's warning, the conflict
    message and doctor all say so), or **Move to port 443** in the header's dialog (`FrontingInfo.standardPort`; User
    certificate and No HTTPS only, since the daemon never runs System-wide certificate). If 443 is still taken, the
    same conflict message appears there, without the offer of the port it's already on.
  - **doctor** names the holders in every tier that puts something on 443/80 (`ports-80-443`, now for launchd's
    sockets too, not only the redirect), with the tool's fix and `--port`; on Caddy's port by choice, an info line
    (`public-port`) saying which port links carry and whether 443 is free yet.
- **Rejected:**
  - **fighting for the port** (stopping the other tool, or binding over it with `SO_REUSEPORT`): Hallway doesn't own
    it, and the other tool's users would lose their ingress without being asked.
  - **binding 443 on another loopback address, e.g. `127.0.0.2`.** macOS configures only `127.0.0.1` on `lo0` (unlike
    Linux, which routes all of 127/8): another address needs `sudo ifconfig lo0 alias 127.0.0.2`, which doesn't survive
    a reboot (so a root LaunchDaemon, exactly what D65 removed). More decisively, browsers resolve `*.localhost`
    themselves to `127.0.0.1` and `::1` only, so `https://review.localhost` would never reach `127.0.0.2`, and a
    wildcard listener (Rancher's `*:443`) would still take connections to it. A custom domain could point there, but
    that's System-wide certificate's resolver, which needs root.
  - **only `[::1]:443`** when the other tool holds only IPv4 `*:443`: browsers race both families for `localhost`
    names, so some connections would reach Traefik; and whether launchd may bind a specific address beside another
    process's wildcard is unverified.
  - **a port of our own choosing other than Caddy's** (`--port 8443` moving Caddy): two places to configure one
    number; `proxy.httpsPort` already does it.
  - **a new config field** (`proxy.ports: standard | caddy`): `publicPort` already says it, and a second field could
    disagree with it.
- **Unverified on a real Mac:** the whole of this on the author's managed Mac (Rancher Desktop's real `lsof`/`ps`
  output beyond the one message he saw; `docker ps` from the LaunchAgent daemon's environment; `--port 4443` in Safari
  and Chrome with the User certificate; Move to port 443 after turning Traefik off). CI's fronted jobs run setup against
  a root listener on every address's 443 and 80, then `--port 4443` for real, then back.

### D72 — Trusted as browsers check it: setup's last check and doctor verify the OS's trust; reopen the browser after trusting; browsers set to ignore added certificates (2026-10-21)

The author's work Mac (managed, 0.8.x, after D71): Turn on (User certificate) succeeded and `hallway doctor` said
everything passed, but Chrome showed `NET::ERR_CERT_AUTHORITY_INVALID` for `https://hallway.localhost`. Yet
`security dump-trust-settings` listed "Hallway Local CA - 2026 ECC Root" with no constraints (correct), and
`/usr/bin/curl https://hallway.localhost/api/health` answered 200. Quitting Chrome completely (⌘Q) and reopening it
fixed it. On his personal Mac, Chrome hadn't needed that.

- **Setup's last check and doctor now ask the question browsers ask** (`Fronting.osTrust`), not only "does Caddy
  serve a certificate from Hallway's CA, verified against that CA". macOS: **Apple's curl** (`/usr/bin/curl`, never
  Homebrew's, which brings its own CA list) with no CA given, `-q` (no `~/.curlrc`), `--resolve <host>:<port>:127.0.0.1`;
  it verifies against the keychains' trust settings as Safari and Chrome do (verified D65, and on the author's Mac
  here). Linux, System-wide certificate: the system's curl the same way (the system CA store). Linux, User certificate:
  Chrome's NSS database, which is what Chrome and Chromium read there (curl wouldn't, by design). Exit 0 is trusted;
  35, 51, 58, 59 and 60 are not trusted, with curl's own words as the cause; anything else (refused, timed out) says
  nothing about trust, and is a warning, not a ✗. Setup prints `✓ trusted by …` or `✗ not trusted by …: <cause>` and
  then fails (exit 1, the dashboard's "Setup stopped") rather than saying "Done" while browsers warn. doctor adds
  `os-trust`, after the TLS check passes.
  - **Rejected:** `security verify-cert -p ssl -s <host>` on the served leaf: the same answer, after fetching and
    writing out the leaf, and curl is what the author ran by hand. `security dump-trust-settings` alone: it says the
    setting exists, not that a verification succeeds (it was right on the author's Mac while Chrome still warned).
- **"If a browser showed a certificate warning before, quit and reopen it (Chrome remembers the old result)."** Said
  only when a trust step actually ran (`trustRan(plan)`: the plan's trust step wasn't already done and the run got past
  it): at the end of `hallway setup`, and in the dashboard's "Local domains are on" (`FrontingSetupJob.trustChanged`).
  doctor's passing `os-trust` line says it too, since that's where someone whose browser still warns will look. Why
  Chrome kept the error on one Mac and not the other is unknown (a page loaded before the trust step, which it
  caches per session, is the likeliest explanation).
- **A browser set by its organisation to ignore certificates you add** (`Fronting.browserPolicies`, macOS): Chrome's and
  Edge's `CAPlatformIntegrationEnabled = false` in managed preferences, `/Library/Managed Preferences/<domain>.plist` and
  `/Library/Managed Preferences/<user>/<domain>.plist`, read with `plutil -extract … raw` (files that don't exist
  aren't read). For the certificate tiers: a warning in setup's plan (before `Continue?`), the tier row's warning in
  the dashboard (`TierOption.warning`, from `machineFacts`, asked once at start), and a doctor ✗ (`browser-policy`).
  - **Disagreement with the brief, recorded here and raised with the author:** the request was to advise
    "use System-wide certificate (`hallway setup --trust system`)". By Chrome's own description, it doesn't help.
    The policy ("user-added TLS certificates from platform trust stores won't be used") covers what Chrome calls
    *added* certificates, and Chrome's root-store FAQ lists both the login keychain and the System keychain as stores
    whose added certificates it consumes. So the words say that System-wide certificate doesn't get round it, and offer
    Safari, the IT team, or No HTTPS. Unverified on a managed Mac with the policy set. If a real one shows the System
    keychain is honoured, this becomes "use System-wide certificate".
  - Not on Linux: there Chrome reads the NSS database, and the policy's documented platforms are Windows, macOS and
    Android.
- **Unverified on a real Mac:** the policy check on a managed Mac with the policy set; Apple's curl disagreeing with
  Chrome other than through Chrome's cached error (none seen); the restart line's wording in the dashboard on a Mac.

### D73 — The observed tray says what each listener is: forwarders by what's behind them, desktop apps' ports as internals, tools by package, every port's answer in words, grouped (2026-10-21; amends D11, D38, D62)

The author's work Mac (0.8.0) had 24 rows under "Found running, not yet named" and the tray was nearly unreadable.
One Rancher Desktop Lima `ssh` mux (`ssh: …/rancher-desktop/lima/0/ssh.sock [mux]`, PPID 1, cwd `/`) held 17 ports,
each shown as `ssh: /` and **orphaned**; a container's page title ("OWASP Juice Shop") was the only clue, in small
grey italics. Rancher Desktop's own app ports were `app`, an authenticator's was `mobile`, a globally installed
service was `service`, Local Review run with npx in some repository was named after the repository, a `tsx` server was
called vite (vite was a devDependency), three scripts in one checkout were three identical rows, and nobody could say
what "exposed" meant or which rows were web servers. A read-only check on that Mac showed the containers' published
ports were 2224, 3000, 4000, 5432, 5544, 5546, 8014 and 9001; the rest (6443, 6444, 9000, 10010, 10248, 10249, 10250,
10256–10259) were the k3s cluster's own. A published Postgres container (5432) was missing from the tray altogether.

Four treatments were explored on the never-merged `tray-clarity` branch (`?tray=a…d`: a grouped list, a source list,
shelves of tiles, a digest); the author had **A, the grouped list** (the recommendation) built.

- **Forwarders are not the app** (`server/scanner/forwarders.ts`). A listener whose process is a forwarder (`ssh`,
  `limactl`, `gvproxy`, `vpnkit`, `com.docker.*`, `docker-proxy`, `rootlessport`, `OrbStack…`, `kubectl
  port-forward`) is matched to its tool by the command line (D71's table: Rancher Desktop, Colima, OrbStack, Docker
  Desktop, Podman, Lima), else an `ssh` is an **SSH tunnel** named by its destination host. What's behind each port is
  asked of the tool's own CLIs, once per scan and only when something is forwarded, read-only, each with a 4 s limit:
  `docker --context <the tool's> ps --format '{{json .}}'` (then without `--context`), `nerdctl ps` (Rancher Desktop's
  containerd engine, Lima, Colima), `podman ps --format json`, and `kubectl --context <the tool's> get svc -A -o json`
  for LoadBalancer ports and NodePorts. The CLIs are looked for in the tool's own directory first (`~/.rd/bin`,
  `~/.orbstack/bin`, Docker.app's), then PATH, so one tool's ports aren't looked up in another's engine; kubectl is
  **never** run in the current context (it may be a real cluster).
  - A cluster's own components by port: 6443 API server, 6444 (k3s's internal API server), 2379/2380 etcd, 10010 the
    runtime's streaming server, 10248 kubelet health, 10249 kube-proxy metrics, 10250 kubelet, 10256 kube-proxy
    health, 10257 controller manager, 10258 cloud controller manager, 10259 scheduler, unless a container publishes
    the port. A forwarded port that no listed container and no service has, from a tool whose containers were listed
    and that runs a cluster, is the cluster's too ("Kubernetes component": the author's 9000). Without the CLIs (no
    docker, no kubectl, a stopped VM) nothing is guessed: the port is the tool's, named by its page title where it has
    one, else "Unidentified forward".
  - Forwarders, and desktop apps' helpers, are **never orphaned**: their tool supervises them, whatever their parent
    (the Lima mux daemonises, so its PPID is 1). Amends D62.
  - Docker Desktop's `com.docker.*` and `vpnkit*` leave the noise list (D38): they're forwarders, and hid every
    container Docker Desktop publishes. Postgres and the other well-known daemons stay noise **by process name**, so a
    published Postgres container, which is its forwarder's process, shows (as the container's, `Not HTTP`). Why the
    author's 5432 was missing in 0.8.0 isn't known from the code (nothing filters an `ssh` by port); a scan from that
    Mac with this version will say.
- **Desktop apps' internal ports** (`server/scanner/apps.ts`): named by the outermost `.app` bundle in the command
  line (helpers live inside their app's bundle), else a launchd `application.<bundle id>.<n>.<n>` label or a sandbox
  container (`~/Library/Containers/<bundle id>`) humanised, else an install directory (`/opt/<App>`, `/snap/<app>`,
  `Program Files\…\<App>`). Not when the bundle is inside the project (an Electron app under development is the
  project). They're **App internals**, folded.
- **Tools aren't the project they run in**: a package run from npx's or pnpm dlx's cache, a global prefix's
  `lib/node_modules`, bun's, Volta's or Yarn's globals, pipx or `uv tool` is that package (`local-review`,
  `@example/notebook`), an **app**, with the repository it runs in as context. Only those global locations count: a
  project's own `node_modules/.bin/vite`, hoisted in a monorepo or not, stays the project.
- **Names** (`describe.ts`, `nameOf`): the container, the Kubernetes service or component, the desktop app, a tool's
  page title or package; a project's name unless it says nothing (`service`, `app`, `api`, `web`, `server`, a bare
  runtime…), when the page's title does better; with no project, D62's supervisor-or-executable unless that says
  nothing either (`ssh`, `mobile`), then the title. `labelListeners` uses it, so `hallway scan`, Lost at last reboot
  and the claim slug get the same names. A project in a dot-directory of the home (`~/.notebook/service`) is an app.
- **The script tells servers in one checkout apart** (`ListenerIdentity.script`, `scriptOf`): `node rig/a.mjs` →
  `rig/a.mjs`, flags and their values skipped (`--require …`), `-m module`, a `.bin` name.
- **Framework only from what the process runs** (amends D38): the command first; from the project's packages, only
  server libraries in runtime `dependencies` (express, fastify, hono, koa, nest). Development servers and CLIs (vite,
  next, astro…) are on the command line when they're what's running.
- **Every port says what it answered** (`HttpAnswer`): page, API, sign-in (401/403/407, or a redirect whose
  `Location` looks like a login), redirect, error (5xx), empty (another 4xx: "Nothing at /", or "HTTP 400"), not HTTP.
  The sniff now keeps the content type and `Location`, and retries over TLS (any certificate; it only looks) when plain
  HTTP was hung up on or answered 400 saying it wants HTTPS. A timeout is never retried. `ObservedListener.url` is
  `https://` for those. Only a page, a sign-in or a redirect gets **Open**.
- **"exposed" is "On your network"** in the tray, with one sentence above the groups when anything is: *Other
  devices can reach it: it listens on every network interface, not just this Mac. Bind a server to 127.0.0.1 to keep
  it to yourself.* The tooltip keeps the socket. Doors keep `exposed` for now.
- **The groups** (`src/lib/tray.ts`, pure, tested under node; `ObservedListener.role` from the server): Your projects
  (a set per repository, its worktrees and branches together; rows headed by package, else branch, else script; a
  shared branch in the set's heading), Apps on this Mac / computer / PC, one group per forwarding tool (containers
  and services, then its cluster's components in a folded **Kubernetes** set), App internals (folded), Other (folded
  unless something in it is a page). Rows order pages first, not HTTP last. Opening a fold is remembered in the
  browser. The filter matches `searchFields` (one list per row, kept for the search that comes next), opens folds while
  it's on, and rows keep the headings they have in the whole tray.
- **Also fixed on the way:** a home directory under a system directory (a service account's in `/var/lib`) was a
  "non-project directory", so nothing in it had a project; only `~/Library` is ruled out there now. Ignore by
  directory is disabled for `/` (it would hide everything started there).
- **Rejected:** grouping by port ranges or process name alone (the author's complaint: SSH things mixed with
  everything else; the process is the forwarder, not the thing). Asking `docker` through whatever context is current
  (Docker Desktop's engine answering for Rancher Desktop's ports). Inferring containers from well-known port numbers
  (9000 isn't always MinIO; on the author's Mac it was k3s's). Reading `Info.plist` for an app's name (the bundle path
  already says it, and a binary plist needs `plutil`). The other three treatments: a source list hides everything but
  one group; shelves of tiles and a digest each add something to learn before the identification shows.
- **Unverified on a real Mac:** `docker --context rancher-desktop`, `nerdctl` from a LaunchAgent's environment,
  `kubectl --context rancher-desktop`, the Lima mux's argv as lsof and ps report it (the fixtures follow the author's
  output), OrbStack's helper's process name, and Docker Desktop's forwarders once they're no longer noise.

### D74 — The daemon's service follows the CLI contract: `service start`, `stop` (not disabled), `logs`, exit 3 and 4, `--json`, `--data-dir` (2026-11-04; amends D41 for the daemon)

The author's six local tools (Paddock, Managers, Hallway, Local Review, BragDoc, Localidraw) now share one
command-line contract for running, installing and updating themselves:
[edspencer/cli-contract](https://github.com/edspencer/cli-contract) `SPEC.md`, version 0.1. This is Hallway's
alignment with it (that repo's `ROADMAP.md`, "Hallway"). Apps' commands are Hallway's own, and the contract leaves
them alone ("a tool that manages other services may add sub-commands of its own beside these").

- **`hallway service start` and `hallway service stop`**, for the daemon. `start` starts the installed job (its
  definition rewritten first if it's stale, as `restart` does) and waits until the daemon answers as this CLI's
  version (30 s), else prints the last 20 lines of its logs and exits 1. `stop` stops it and waits until nothing
  answers.
- **The daemon's `stop` doesn't disable it.** It stays stopped until `hallway service start` or the next login or
  boot, whichever comes first: `systemctl --user stop` alone; `launchctl bootout` alone (a LaunchAgent in
  `~/Library/LaunchAgents` is loaded again at the next login); on Windows the supervisor's tree and `schtasks /End`,
  with the task left enabled for the next logon. To keep it off, `hallway service uninstall`. This is the service
  managers' own convention, and the contract's (Ed's decision, 4 November 2026). `ServiceManager.stop` takes
  `{ disable: false }` for it; the default stays D41's.
- **An app's `hallway stop` stays durable** (D41): bootout plus `launchctl disable`, `systemctl --user disable`,
  `schtasks /Change /DISABLE`, and `expected: stopped` in its YAML. An app stopped by hand is a statement about that app
  that should survive a reboot; the daemon is the thing that shows you your apps, and a stop of it is usually for a
  moment (an upgrade, a port to free).
- **`hallway service logs [-n N] [-f]`**: the daemon's logs, the last 50 lines by default, as `hallway logs daemon`
  shows them (which stays). `-n` is the short form of `--lines` everywhere. The daemon keeps writing its two files,
  `logs/daemon.out.log` and `logs/daemon.err.log`, rotated by Hallway, rather than the contract's single
  `logs/service.log`: the contract's point is that `logs` reads files the tool writes on every OS, which Hallway's
  already are, and moving them would break `hallway logs daemon`, doctor and the rotation for no gain a reader would
  notice. Revisit if the contract's conformance runner insists on the name.
- **Exit codes:** `service status` exits 0 when the job runs and the daemon answers, **3** when it's installed but
  not running or not answering, **4** when it isn't installed; with `--json` too. `service start`, `stop`, `restart`
  and `logs` exit 4 when there's no job. Before, `service status` exited 0 either way and the others 1. With no
  definition file, a service manager that can't be asked (no systemd user instance: a container) means "not
  installed", not an error.
- **`service status` says more:** `installedVersion` (the `package.json` above the `cli.js` the job runs),
  `runningVersion` (what answers; `version` stays, the same value), `cliVersion`, `port`, `unit` (`file`'s value),
  `log` (the stdout log: the contract's schema has one file) and `logs` (both), and `warnings` (the job's Node or CLI
  gone, the daemon answering as another version than the job runs): every field the contract's
  `schemas/service-status.schema.json` requires.
- **`--json` on `service install`, `uninstall`, `start`, `stop` and `restart`:** one document on stdout, `ok` and
  `action` plus everything `service status --json` has, and per verb `restartedFrom`, `forwarders`, `wasRunning`,
  `wasInstalled`, `error`. What people read goes to stderr. The exit code means what it does without `--json`.
- **`--data-dir <dir>`**, every command's: the data home for that run. It sets `$HALLWAY_HOME` for the process too,
  so a `service install --data-dir …` writes a job that uses the same data home (the job already passes a set
  `$HALLWAY_HOME` on, D42). `$HALLWAY_HOME` stays as it was; nothing is renamed.
- **Not yet:** `service stop` and `restart` refusing with exit 75 while Hallway is busy, `--force`, `/api/busy`,
  `hallway busy`, `hallway update` and doctor's install-method and update checks come with the contract's next wave.
  The contract's first line for `serve` (`Hallway <version>: <url>`, where Hallway prints `Hallway on <url>`) is left
  for when the conformance runner checks it, since scripts wait for today's line. (D75 did the busy check and the
  first line.)
- **Rejected:** making the daemon's `stop` durable like an app's (the contract says otherwise, and `uninstall` is the
  durable off); changing apps' `stop` to match (it would quietly bring back at the next login apps people stopped,
  against `expected: stopped`); a `service logs` that refused without a job but showed `logs daemon`'s files anyway
  (the contract's table gives `logs` exit 4, and the message points at `hallway logs daemon`).

### D75 — The busy check (`/api/busy`, `hallway busy`, exit 75 on `service stop` and `restart`), `runtime.json`, and `serve`'s first line `Hallway <version>: <url>` (2026-11-05; amends D46, D63, D74)

The next part of the CLI contract ([edspencer/cli-contract](https://github.com/edspencer/cli-contract) `SPEC.md` 0.1,
§3 and §4; D74 has the background). The contract's reference code is copied into `server/contract/` whole
(`exit-codes.ts`, `output.ts`, `runtime-file.ts`, `busy-client.ts`), each starting with the header that names its
source and version; the only local change is `.js` import extensions.

- **`<home>/runtime.json` replaces `state/daemon.json`.** The daemon writes `{ pid, port, url, version, startedAt }`
  once it's listening (0600, atomically) and removes it on a clean stop, with the contract's code. It's the CLI's
  second place to look for the daemon, after config.yaml's port, as `daemon.json` was (D46), and the only place
  `busy` looks: an instance that's running wrote it, and guessing a port would ask whatever else listens there. The
  URL is `http://127.0.0.1:<port>`. `state/daemon.json` is no longer written; an older daemon still running after an
  upgrade is still found on config.yaml's port, and has no `/api/busy` anyway. Kept rather than rejected: one file,
  the contract's name and place, not two with the same facts.
- **`GET /api/busy`** answers `{ busy, version, counts: { setup, app } }`: `setup` is 1 while the dashboard's Turn on
  for local domains is running (its job, D65), `app` counts app starts, stops and restarts the daemon is running (the
  dashboard's buttons, the Lost banner's restart and make-it-a-service, D54). Both are in memory, so it's cheap, and
  counts only, so it needs no auth beyond the loopback middleware, until the contract settles its first open question.
  Not counted: `hallway setup`, `hallway start <slug>` and the like in a terminal (their own processes, which a daemon
  restart doesn't touch), the scanner and prober (a restart loses nothing of theirs), and MCP tools (none starts a
  process, D52).
- **`hallway busy [--json]`** exits 0 when it isn't busy, 75 when it is (`Hallway is busy: 1 local-domains setup is
  running.`), 3 when nothing answers, and 1 when something answers but not with a busy answer.
- **`hallway service stop` and `service restart` refuse with exit 75** while the daemon is busy, saying why and how
  to go ahead; **`--force`** prints the same sentence on stderr, prefixed `Overriding:`, and goes ahead. The check runs
  only when the job is installed, so "not installed" (4) wins over busy. `uninstall` doesn't check (the contract:
  removing the service is an explicit act), nor do `install` and `regenerate`, which restart the daemon only onto a
  new version or definition (a later wave's `update` checks first).
- **`serve`'s first line on stdout is `Hallway <version>: <url>`** (it was `Hallway on <url>`), and `Data home: …`
  follows it, as before. The HALLWAY banner (D63's art) moves to **stderr**, written just before, so a person at a
  terminal sees the same thing in the same order while a script reading stdout gets the contract's line first. The
  banner is shown when stderr is a terminal; stdout's colour still follows stdout. Everything else stays where it was,
  after the first line: there's nothing that logs to stdout during startup. A minor change, with a changeset that
  says so, for scripts that waited for the old line; `scripts/smoke-pack.mjs`, `scripts/services-real.mjs` and the
  tests wait for the new one.
- **launchd: a bootout waits until the job is gone.** `launchctl bootout` can return while the job is still exiting,
  and a bootstrap straight after fails with `5: Input/output error` (Paddock's release CI hit this on a real Mac,
  2026-11-05). Hallway already retried the bootstrap for 5 s; now `bootout` also polls `launchctl print` (every
  250 ms, up to 10 s) until it no longer finds the job, so a restart that reloads, a `service stop` then `start`, or a
  remove then install find it gone rather than half there.
- **The conformance runner** (`@edspencer/cli-conformance`, a devDependency) runs in CI against `cli-contract.json`,
  with every check on.
- **Rejected:** keeping the banner first on stdout and printing the line after it (the contract's line must be first,
  and `--quiet` already showed that scripts only want the line); dropping the banner when the contract applies (it's
  for people, and stderr is theirs too); growing `state/daemon.json` instead of the contract's file (a second
  location for the same facts, and the reference code reads `<home>/runtime.json`); counting the CLI's own operations
  through a lock file (a daemon restart doesn't cut them short, which is what busy is for).

### D76 — `hallway update`, `service install --refresh` and `--port`, a reinstall that restarts, and doctor's contract checks (2026-11-05; amends D70, D74)

The CLI contract's `update` and `doctor` ([edspencer/cli-contract](https://github.com/edspencer/cli-contract)
`SPEC.md` 0.2, §1, §3, §5, §6 and §7; D74 has the background). The reference's eight `update` files (`semver.ts`,
`install-method.ts`, `registry.ts`, `lock.ts`, `package-manager.ts`, `update-check.ts`, `health.ts`, `update.ts`)
are copied into `server/contract/` beside D75's, each with its header; the only local change is `.js` import
extensions. Their tests are ported too (`test/contract-*.test.ts`). Hallway's own part is `server/commands/update.ts`:
the reference's `UpdateProduct`, its hooks written against Hallway's service code.

- **`hallway update [--check] [--to <version|tag>] [--yes] [--force] [--json]`**, with `upgrade` a hidden alias, runs
  the reference's §5 sequence unchanged: the lock (`<home>/update.lock`), how it was installed (§6: a checkout, npx's
  cache, `HALLWAY_UPDATE_HINT` or a project's dependency exit 5 with the command to run instead), the registry, the
  writability check, the busy check (D75), the question (`--yes` without a terminal), `npm cache add` for both
  versions, stop, install, the new CLI's `service install --refresh`, the health check for the target version, and the
  rollback (6, or 7 when that fails too). `--check` and the cache it writes, `<home>/update-check.json`, are what
  `service status` repeats. There's no Docker image, so no `HALLWAY_IN_DOCKER`.
- **The hooks are children, not calls.** The reference's `stop` and `refresh` hooks are synchronous and Hallway's
  service manager isn't, so they run Hallway's CLI, as the reference's own fixture does: `stop` is `hallway update-jobs
  pause` (this version's CLI), `refresh` is `<new cli> service install --refresh` and then `<new cli> update-jobs
  resume`. `update-jobs` is internal, like `supervise` and `forward`: not in `--help`. Rejected: changing the
  reference's hooks to async (a local change every later copy would have to carry, for one tool), and running the
  service manager's commands synchronously from `update` (a second implementation of each manager's stop).
- **What runs from the package is stopped before npm runs** (§7). `pause` stops the daemon's job without disabling it
  and, **on Windows, every running job's supervisor**: each scheduled task runs `node <package>/cli.js supervise`
  (D60), and Windows can't replace a file that's loaded. It records what it stopped in `state/update-paused.json`.
  `resume`, run by the new CLI (or, on a rollback, the old one again), rewrites every app's job in its own format
  (`regenerate`: running ones whose definition changed are restarted onto it) and starts the paused ones. On macOS and
  Linux an app's job runs the app, not Hallway, so apps keep running unless their job changes; a macOS forwarder (D65)
  runs Hallway's code but is restarted onto the new version by `service install --refresh` (D70). An app that won't
  come back is reported, and doesn't roll Hallway back. **`update` says so up front**, before its question: which
  apps it will stop and start (Windows), or that apps whose jobs change are restarted.
- **`service install --refresh`** re-renders the daemon's job in this CLI's format, from what the job records, and
  exits 4 when nothing is installed. The job records only its data home (`HALLWAY_HOME`, when it isn't the default);
  so `service install --refresh` and `update`, without `--data-dir`, use the data home the installed job names, not the
  invoking shell's `$HALLWAY_HOME` (`useRecordedHome`, `recordedDataHome`; each manager gained `readEnv`). The port is
  config.yaml's, in that home (D44).
- **`service install --port <n>`** writes `port:` to config.yaml, through the store, where the daemon and the CLI both
  read it. The conformance runner installs that way (`service install --port {port}`). Rejected: putting `--port` in
  the job's command line (config.yaml would disagree with the job, and the CLI looks on config.yaml's port).
- **A reinstall over a running daemon restarts it, whatever its version** (§1: replace a running service, never leave
  it serving; `systemctl --user enable --now` leaves an active unit alone). **This amends D70**, which restarted it only
  when another version was answering: the case that matters is `update`'s rollback, where the refresh runs while the
  failed version may still be up. A first install still starts it once, not twice (systemd's start limit).
- **`service status --json` carries `update`** (`{ latest, updateAvailable, checkedAt }`, from the cache, only when it
  was written for this version and is under a week old), and leaves it out, never null, otherwise; the prose repeats
  the notice on stderr. `status` never asks the registry.
- **`doctor` gains the contract's checks**: `node-engines` (this Node against `engines`), `install-method` (§6; npx's
  cache is a warning), `unit` (the daemon's job runs this install of Hallway, not another), `running-version` (the
  daemon answering is the version its job runs), `port` (the old `daemon` failure when something else holds the
  port), and `update`: it asks the registry, says so on stderr when a newer version is out, and writes the same cache
  (but never creates the data home: doctor stays read-only). `--offline` skips it, and a registry that can't be
  reached is a warning, not a failure. **`doctor --json` now matches the contract's schema**: it carries `version`,
  and an `info` line is `"status": "pass"` with `"info": true` (the schema has no `info`; the dashboard keeps it).
- **Scoped flags** (§1): `--refresh`, `--check`, `--to`, `--offline` exit 2 on any command that can't act on them, as
  every other flag already did (`check()` in `server/args.ts`).
- **The conformance runner goes to ^0.2.0 with every update check on.** Nine run in each CI test job; `update-service`
  and `update-rollback`, which need the real service manager, run in the services job on all three OSes
  (`CI_REAL_SERVICE=1`). Locally they pass against `test/fixtures/fake-systemctl`, which now gives units `HOME`, `USER`
  and `LOGNAME` as systemd's user manager does: without `HOME`, the daemon's `os.homedir()` fell back to the passwd
  entry, and on a test box that's somebody's real home.

### D77 — A clean stop on SIGTERM (and Windows' stop request), a first install that fails leaves nothing behind, doctor's last contract gaps (2026-11-05; amends D60, D75, D76)

The CLI contract's §1, §4, §7 and §8 ([edspencer/cli-contract](https://github.com/edspencer/cli-contract) `SPEC.md`
0.2; D74 has the background), and the reference's fix for a refused first install (cli-contract#7, `d5ddc0e`).

- **`serve` stops cleanly.** D75 accepted a race (work can start between the busy check and the stop), on the
  contract's condition that SIGTERM finishes or records the work under way; until now `serve` had no handler, so a
  stop cut an app's start or a local-domains setup off wherever it was, and left `runtime.json` behind. Now SIGTERM
  and SIGINT (and SIGBREAK, Ctrl-Break, on Windows) run `drain` (`startServer`'s, server/index.ts): the listener
  closes and any request on a kept-alive connection gets a 503 (`Hallway is stopping.`); the work `/api/busy` counts
  (`busyCounts`, the same numbers) gets up to 10 s to finish, well inside launchd's 20 s and systemd's 90 s stop
  timeouts; then everything closes, `runtime.json` is removed (the reference's pid-guarded `removeRuntimeFile`) and it
  exits 0. What's still running after 10 s is named in the log (`stopped (SIGTERM) with 1 app start, stop or restart
  still under way`): recorded, as the contract allows, rather than waited on past the manager's patience. A second
  signal exits at once with 1. The scanner, prober and the rest are timers, so the process exits explicitly once
  everything worth closing is closed.
- **Windows has no SIGTERM** (§7: a clean stop mustn't depend on it). The daemon's job carries `ipcStop: true`; its
  supervisor (D60) runs it with an IPC channel, and the service manager asks for a stop by writing `<label>.stop`
  beside the job file. The supervisor sees it, sends the daemon the message `stop` (the same drain), waits for it to
  exit (killing it after 15 s) and exits itself, without restarting it; the manager waits up to 20 s for the
  supervisor to go, and kills the tree with `taskkill /T /F` only if it's still there, as before. The channel is
  unref'd, so it never keeps the daemon running by itself. Apps' jobs aren't asked: an app is any program, and
  killing its tree is the only stop that reaches an `npm run dev`'s grandchildren. Rejected: a `POST /api/shutdown`
  (a route that stops the daemon, for anything that gets past the loopback checks), and `taskkill` without `/F` (a
  console program with no window never sees the close message).
- **A first install the service manager refuses leaves nothing behind.** `Services.up` wrote the job, then started
  it; when systemd (no user instance) or launchd refused, the unit or plist and its manifest stayed, so `service
  status` called it installed (exit 3, not 4) and the next login tried it again. Now, when the job's file didn't exist
  before and anything from the write on fails, the job is removed (as far as the manager allows, then the file
  whatever) with its manifest, and the error is reported as before. A reinstall keeps its job: that's what's
  installed either way. It's in `up`, so apps' first `service add`, `run` and `start` get it too.
- **doctor's last gaps against §1:** the `unit` check fails, with `hallway service install` as the fix, when the CLI
  the daemon's job runs has gone (`job-program` checks the job's Node, which for the daemon is `program[0]` too, and
  never looked at `cli.js`); `port` passes when the port is free or Hallway's, not only failing when something else
  holds it; `linger`'s fix is `sudo loginctl enable-linger <user>`, said to be run by hand; and a `service-manager`
  failure has a fix for each manager.
- **The reference files from D75** (`busy-client.ts`, `exit-codes.ts`, `output.ts`, `runtime-file.ts`) are unchanged
  in the contract's 0.2, and their headers now say 0.2.

### D78 — `service install --dry-run`, a checkout only with `--from-checkout`, and linger's `sudo` line at install (2026-11-05; amends D61, D76)

The CLI contract's §1 ([edspencer/cli-contract](https://github.com/edspencer/cli-contract) `SPEC.md` 0.2): `install`
must refuse to run from a checkout unless `--from-checkout` is given, and should take `--dry-run`.

- **A source checkout is refused** (`Services.refuseCheckout`), as npx's cache already was (D61), for the same reason:
  the daemon's job would run whatever the checkout last built, and break when it's cleaned, switched to another branch
  or half-rebuilt. "A checkout" is the contract's §6 test, from the reference's `install-method.ts`
  (`findPackageRoot`, `underNodeModules`): the package root above `cli.js` isn't under a `node_modules` (a clone, an
  `npm link`), or there's no package root at all. The message says how to install it, and that `--from-checkout`
  runs the checkout on purpose. **A `--refresh` keeps a job that already runs a checkout** without the flag: the
  choice was made at install, and `update`'s hand-over mustn't undo it (`update` refuses checkouts itself, exit 5).
  Only `service install` asks: `restart`, `start` and `regenerate` rewrite the job from where this CLI is, as before.
  **A behaviour change for scripts:** `hallway service install` from a checkout used to work and now exits 1; CI's
  `services-real.mjs` and `fronted-real.mjs` add `--from-checkout`. The conformance runner installs the packed
  tarball, so it doesn't need it.
- **`--dry-run`** prints the daemon's job as it would be written (the unit, the plist, or on Windows the job file the
  scheduled task's supervisor reads), after the same refusals, and writes nothing: no job, no manifest, no `port:` in
  config.yaml (it says it would set it), and not even the data home (the store is opened read-only, as doctor's is).
  With `--json`: `{ ok, action: "install", dryRun: true, file, unit, port, installed, running }` on stdout.
- **Linger, at install (§7):** on Linux, `install` asks `loginctl show-user <user> -p Linger` and, when it's off, says
  that the daemon stops at logout and prints `sudo loginctl enable-linger <user>` to run once; Hallway never runs it.
  The systemd manager's standing note no longer gives the command without `sudo`, nor says it when lingering is on.
- **Rejected:** refusing checkouts for apps' jobs on Windows (each runs `hallway supervise` from this CLI) — an app's
  `run` or `start` isn't the contract's `install`, and a developer running Hallway from its checkout is its likeliest
  user there; refusing in `restart` and `start` too (they act on a job someone already installed).

### D79 — The app card shows the app's icon, not a door (2026-12-29; amends D23, D55, D66)

The author's request: the app's favicon should be the protagonist of its card instead of the door. The door was the
same drawing on every card, and the one thing that tells apps apart was the smallest thing on it. Three variants were
built and compared on real pages; the author picked A.

- **The card** (`src/components/AppCard.tsx`, was `Door.tsx`): the icon at 64 px on a wash of its own colour, then the
  name (two lines), `repo @ branch`, the address, the uptime bar, and the state with its figures. No door drawing.
- **State still reads three ways.** Its shape sits on the icon's corner (ringed, the triangle too) and again in the
  foot beside its word; colour comes on top. `down`, `stopped` and `unknown` dim the icon; only `down` has a red edge.
- **How large an icon is drawn** (`iconFit`, `shared/icons.ts`): one that fills its square and has at least 64 px
  stands by itself; a bare glyph gets a tile that contrasts with it; a small bitmap stays near its own size on a tile.
  `AppView.thumbSize` (additive) carries the image's real pixels.
- **The favicon lookup picks by real pixels** (`server/thumbs/favicon.ts`), read from the file's header, and keeps
  looking until one has 128 px or scales. `sizes` is only a hint, and often missing or wrong.
- **Generated cards are redrawn** (`server/thumbs/card.ts`): icon or monogram, framework, `repo @ branch`; no door, and
  no name or address, which are printed right under it (nor `repo @ branch` when the dashboard prints that too). `DESIGN` is 3 and is part of the ETag, so cards cached by an
  older version are never served again.
- **The badges' explanations** (`orphaned`, `exposed`) sit above the card's link, so they can be hovered, and hang
  within the card's width.
- **The header at phone width**: the counts keep their shapes and figures and lose their words (still there for screen
  readers), so they no longer run over the name.
- **What stays of the hallway** (D23, D28): the name, the mark, the lamplight, the empty state, the copy.
- **Rejected:** B and C, the other two variants of the same exploration; blowing small icons up to 64 px (a blur);
  drawing brand marks (D66) on generated cards, whose registry lives in the browser (they get a monogram).
