---
title: Thumbnails
description: "The picture on each app card: a favicon by default, opt-in screenshots (hallway thumbs enable), or generated cards."
---

Every app card on the [dashboard](/concepts/dashboard/) carries a picture. Which kind is `thumbnails.mode` in
[`config.yaml`](/reference/config-yaml/):

| `thumbnails.mode` | The card shows |
| --- | --- |
| `favicon` (the default) | The app's own icon, large, on a wash of its colour; if it has none, the mark of a well-known tool, or a monogram on a colour derived from the slug. |
| `screenshot` | A screenshot of the app. An app with no screenshot yet falls back to its favicon. |
| `card` | A generated card for every app: its icon, framework and `repo @ branch`. |

## Favicons

<span class="ms ms--v0">v0</span> The default needs nothing. Hallway fetches each app's favicon (and each bookmark's),
caches it in the data home (`cache/favicons/`), and washes the card with the icon's dominant colour.

It picks the largest icon the app offers. A small one (under 64 pixels) or a bare glyph on a transparent background is
drawn on a tile instead of being stretched, so for the best result give your app an SVG favicon or an
`apple-touch-icon`.

## Screenshots

<span class="ms ms--shipped">v2</span> Screenshots are opt-in, because they need a browser:

```sh
hallway thumbs enable          # install the browser into the data home and turn screenshots on
hallway thumbs refresh         # take them again now (or: hallway thumbs refresh <slug>)
hallway thumbs status          # the mode, whether a browser is installed and its size, how many screenshots
hallway thumbs disable         # turn them off and delete the browser and the screenshots
```

`hallway thumbs enable` installs Chromium's headless shell (about 300 MB) into `cache/browser/` in the
[data home](/reference/data-home/), **never anywhere else**, and sets `thumbnails.mode: screenshot`. Hallway itself
doesn't depend on Playwright or any browser: `npm i -g hallway` downloads none. Run `enable` again after an upgrade
if Hallway says the browser is out of date; it is safe to repeat.

How screenshots behave:

- **Healthy apps only.** Declared apps that are `healthy` get one; bookmarks are never shot.
- **Kept fresh**: a new screenshot when there is none, when the app has restarted (its process ID changed) or its
  address changed, and when the last one is six hours old. `hallway thumbs refresh` (which needs the daemon running)
  takes them now.
- **Light**: one page at a time, in one headless browser that closes after two idle minutes. A page that never goes
  quiet is shot after ten seconds anyway.
- **Private**: screenshots are taken on your machine, stored in `cache/thumbs/`, and never leave it.
- The [detail drawer](/concepts/dashboard/#app-cards) shows the screenshot larger.

`hallway thumbs disable` sets the mode back to `favicon` and deletes `cache/browser/` and `cache/thumbs/`.

## Generated cards

<span class="ms ms--shipped">v2</span> With `thumbnails.mode: card`, every app is drawn as a card: its icon (or
monogram), its framework and `repo @ branch`, on a wash of its colour. The daemon renders it with
fonts bundled in the package, so it looks the same on every machine, and needs no browser.

```yaml
# config.yaml
thumbnails:
  mode: card
```

`card` is a look you choose for every app, not a fallback: in the other modes an app with no favicon keeps its
monogram. The drawer doesn't repeat the card, since it already shows everything a card says.

## From the API

`GET /api/apps/:slug/thumb` serves an app's picture with an ETag (a card as a 640×400 PNG), and each app in
`/api/state` has a `thumbKind` of `favicon`, `screenshot` or `card` saying which it is.
`POST /api/thumbs/refresh` takes new screenshots. See the [HTTP API](/reference/http-api/).
