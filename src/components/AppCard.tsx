// An app card (docs/05-ui.md, "App card"; D79): the app's icon large on a wash of its own colour, its state as a shape
// on the icon's corner and again as a shape and a word in the foot, and its name, address and last 24 hours between.
// A screenshot or a generated card takes the icon's place when there is one (D55). The whole card opens the app; the
// copy, direct-address and details buttons sit above that link.
import { useState, type CSSProperties } from 'react';
import type { AppView } from '../../shared/api';
import { thumbUrl } from '../api';
import { type BrandEntry, matchBrand } from '../lib/brands';
import { monogram, paintVar } from '../lib/colour';
import { ORPHANED_HINT, displayUrl, exposedHint, millis, percent } from '../lib/format';
import { STATE_META, type ShownState, shownState, subtitle } from '../lib/status';
import { StateMark } from './StateMark';
import { TipBadge } from './Tip';
import { type IconLook, isGlyph, useIconLook } from './Tile';
import { UptimeBar } from './UptimeBar';
import { CopyIcon, MoreIcon } from './icons';

export interface AppCardProps {
  app: AppView;
  /** Is anything checking health? Without a prober every app is "not checked", in its own colours. */
  checking: boolean;
  onCopy(url: string, what: string): void;
  onDetails(slug: string): void;
}

/**
 * The uptime bar sits above the card's link so its bars can be hovered; a click on it still opens the app, as a click
 * anywhere else on the card does (with the same modifier keys, so ⌘-click is still a new tab).
 */
function passThrough(e: React.MouseEvent) {
  const link = (e.currentTarget as HTMLElement).closest('.hw-card')?.querySelector<HTMLElement>('.hw-card-link');
  link?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: e.metaKey, ctrlKey: e.ctrlKey, shiftKey: e.shiftKey, button: e.button }));
}

export function AppCard({ app, checking, onCopy, onDetails }: AppCardProps) {
  const state = shownState(app);
  const thumb = app.thumb ? thumbUrl(app.slug, app.thumb) : null;
  const kind = thumb ? (app.thumbKind ?? 'favicon') : null;
  const favicon = kind === 'favicon' ? thumb : null;
  const look = useIconLook(favicon, app.thumbSize ?? null);
  const id = app.identity;
  // no favicon and no explicit custom icon: a registry match (D66) stands in for the monogram
  const brand = thumb
    ? null
    : matchBrand({ icon: app.config?.icon ?? null, process: id?.process ?? null, command: id?.command ?? null, supervisorLabel: id?.supervisor?.label ?? null, name: app.name, slug: app.slug, port: app.config?.port ?? null });
  const error = app.problems.find((p) => p.severity === 'error');
  const warnings = app.problems.filter((p) => p.severity === 'warning').length;
  const port = app.config?.port ?? null;
  const sub = subtitle(app);
  const unchecked = !checking && state === 'unknown';
  const h = app.health;
  const stats = [h.uptime24h !== null ? percent(h.uptime24h) : null, h.latencyP50 !== null ? millis(h.latencyP50) : h.latencyMs !== null ? millis(h.latencyMs) : null].filter(Boolean).join(' · ');
  const expected = app.config?.expected;
  const glyph = isGlyph(app.config?.icon) ? app.config!.icon : null;
  const style = { '--hue': look?.colour ?? brand?.hex ?? paintVar(app.slug) } as CSSProperties;
  const label = `${app.name}${sub ? `, ${sub}` : ''}: ${unchecked ? 'not checked' : STATE_META[state].label}${app.url ? `, ${displayUrl(app.url)}` : ''}`;
  const picture = kind === 'screenshot' || kind === 'card' ? thumb : null;

  return (
    <article className={`hw-card hw-card--${unchecked ? 'unchecked' : state}${app.url ? '' : ' hw-card--nourl'}${picture ? ' hw-card--picture' : ''}`} style={style} data-slug={app.slug}>
      {app.url ? (
        <a className="hw-card-link" href={app.url} data-nav="app" data-url={app.url} data-slug={app.slug} aria-label={label} title={`${app.name}: ${STATE_META[state].says}`} />
      ) : (
        <button type="button" className="hw-card-link" data-nav="app" data-slug={app.slug} aria-label={`${label}. Its file has an error: show details`} title={app.name} onClick={() => onDetails(app.slug)} />
      )}
      <div className="hw-card-stage" aria-hidden="true">
        {picture ? <img className="hw-card-picture" src={picture} alt="" decoding="async" /> : <AppIcon name={app.name} src={favicon} look={look} brand={brand} glyph={glyph} />}
        <StateBadge state={state} />
      </div>
      <h3 className="hw-card-name">{app.name}</h3>
      {sub && (
        <div className={`hw-card-sub${id?.label ? ' hw-card-sub--label' : ''}`} title={sub}>
          {sub}
        </div>
      )}
      <div className="hw-card-addr">
        <span className="hw-card-url">{app.url ? displayUrl(app.url) : 'no address yet'}</span>
        {/* fronted mode: the hostname is the address; the port is the way round the proxy */}
        {app.url && app.directUrl && app.directUrl !== app.url && (
          <a className="hw-card-direct" href={app.directUrl} aria-label={`${app.name} on ${displayUrl(app.directUrl)}, not through the proxy`} title={`Straight to the app, not through the proxy: ${displayUrl(app.directUrl)}`}>
            :{port}
          </a>
        )}
        {app.url && (
          <button type="button" className="hw-icon-btn hw-card-copy" onClick={() => onCopy(app.url!, app.name)} aria-label={`Copy ${displayUrl(app.url)}`} title="Copy the address (c)">
            <CopyIcon />
          </button>
        )}
      </div>
      <UptimeBar history={app.history} label={`${app.name}, last 24 hours`} onClick={passThrough} />
      <div className="hw-card-foot">
        <StateMark state={state} label={unchecked ? 'not checked' : undefined} />
        <span className="hw-card-stats">{stats || (expected && expected !== 'running' && expected !== state ? expected : '')}</span>
      </div>
      {error && (
        <p className="hw-card-error" role="note">
          <span className="hw-card-error-where">
            {error.file}
            {error.line ? `:${error.line}` : ''}
          </span>{' '}
          {error.message}
          {app.config ? <span className="hw-card-error-note"> Showing the last good version.</span> : null}
        </p>
      )}
      <Badges app={app} warnings={warnings} />
      <button type="button" className="hw-icon-btn hw-card-more" onClick={() => onDetails(app.slug)} aria-label={`Details for ${app.name}`} title="Details (i)">
        <MoreIcon />
      </button>
    </article>
  );
}

/**
 * The app's icon. A favicon that fills its square is drawn as itself; a small one, or a bare glyph, sits on a tile
 * (shared/icons.ts, `iconFit`). A brand mark, an emoji or a monogram gets a plate in the app's colour, so an app
 * without a favicon still looks like an app.
 */
function AppIcon({ name, src, look, brand, glyph }: { name: string; src: string | null; look: IconLook | null | undefined; brand: BrandEntry | null; glyph: string | null }) {
  const [broken, setBroken] = useState<string | null>(null);
  // not measured yet: an empty space for a moment, rather than an icon that changes size
  if (src && look === undefined) return <span className="hw-card-icon" />;
  if (src && look && broken !== src)
    return (
      <span className={`hw-card-icon${look.fit.tile ? ` hw-card-icon--${look.fit.tile}` : ''}`}>
        <img src={src} alt="" width={look.fit.size} height={look.fit.size} decoding="async" onError={() => setBroken(src)} />
      </span>
    );
  return (
    <span className="hw-card-icon hw-card-icon--dark">
      {brand ? (
        <svg className="hw-card-brand" viewBox="0 0 24 24">
          <path d={brand.path} />
        </svg>
      ) : (
        <span className={glyph ? 'hw-card-glyph' : 'hw-card-mono'}>{glyph ?? monogram(name)}</span>
      )}
    </span>
  );
}

/** The state's shape (● ▲ ■ ○ ◌ ◐, as StateMark writes it) on the icon's corner, ringed so it reads on any icon. */
function StateBadge({ state }: { state: ShownState }) {
  const shape =
    state === 'unhealthy' ? <path d="M12 5 20 18.5H4Z" /> : state === 'down' ? <rect x="5" y="5" width="14" height="14" rx="2" /> : <circle cx="12" cy="12" r={state === 'healthy' ? 7.5 : 6.5} />;
  return (
    <svg className={`hw-card-badge hw-state--${state}`} viewBox="0 0 24 24" width="24" height="24">
      <g className="hw-card-badge-ring">{shape}</g>
      <g className={state === 'healthy' || state === 'unhealthy' || state === 'down' ? 'hw-card-badge-solid' : 'hw-card-badge-line'}>{shape}</g>
      {state === 'starting' && <path className="hw-card-badge-solid" d="M12 5.5a6.5 6.5 0 0 0 0 13Z" />}
    </svg>
  );
}

function Badges({ app, warnings }: { app: AppView; warnings: number }) {
  const id = app.identity;
  const out: { key: string; text: string; tone?: 'warn' | 'alarm'; title: string; tip?: boolean }[] = [];
  // an error is shown in full on the card; warnings get a badge
  if (warnings && !app.problems.some((p) => p.severity === 'error')) out.push({ key: 'warn', text: `${warnings} warning${warnings === 1 ? '' : 's'}`, tone: 'warn', title: app.problems.map((p) => p.message).join('\n') });
  if (id?.orphaned && !app.managed) out.push({ key: 'orphaned', text: 'orphaned', title: ORPHANED_HINT, tip: true });
  if (id?.exposed) out.push({ key: 'exposed', text: 'exposed', tone: 'warn', title: exposedHint(id.bindAddress, app.config?.port), tip: true });
  if (app.managed) out.push({ key: 'managed', text: 'managed', title: 'Kept running by Hallway as a service' });
  if (app.source === 'discovered') out.push({ key: 'source', text: `discovered: ${app.adapter ?? 'adapter'}`, title: 'Read from another tool; edit it there' });
  if (!out.length) return null;
  return (
    <ul className="hw-badges" aria-label="Notes">
      {out.map((b) =>
        b.tip ? (
          <li key={b.key}>
            <TipBadge text={b.text} tone={b.tone} tip={b.title} />
          </li>
        ) : (
          <li key={b.key} className={`hw-badge${b.tone ? ` hw-badge--${b.tone}` : ''}`} title={b.title}>
            {b.text}
          </li>
        ),
      )}
    </ul>
  );
}
