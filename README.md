# @stream-arcade/tags

The StreamArcade head tags (analytics and co.) as a React component. Without props it loads
the tags every StreamArcade app shares; the list and the consent can be overridden.

The shared list lives in `defaultTags` in [src/core.ts](src/core.ts). Add a tag there once
and every app gets it with the next release.

## Installation

```sh
pnpm add github:Stream-Arcade/tags#v1.1.3
```

`dist/` is committed, so installing needs no build step. Peer dependency: `react >= 18`.

## Usage

Render it once, anywhere in the app. It renders nothing and writes into the `<head>`:

```tsx
import { Tags } from '@stream-arcade/tags';

<Tags app="geogrid" consent={{ analytics: hasConsent }} disabled={import.meta.env.DEV} />;
```

`app` is the app's id (the game id, or `homepage`). Analytics sends it with every event.

Every page gets a meta tag with the version of this package, with or without consent, and
the tags are inserted right after it. To check what a page runs, look for it in the `<head>`:

```html
<meta name="app-tag" content="v1.1.3" />
<script data-sat-id="posthog">…</script>
```

To have it in the page source too (View Source, `curl`), add the Vite plugin; it writes the
meta into `index.html` at build. Without it, `<Tags />` adds the meta in the browser.

```ts
// vite.config.ts
import { tagsVersionMeta } from '@stream-arcade/tags/vite';

export default defineConfig({ plugins: [react(), tagsVersionMeta()] });
```

## PostHog

Every app loads PostHog through `defaultTags` once the visitor allows `analytics`. All apps
share one PostHog project and, being on one origin, one visitor id, so a visitor's way from
the homepage into the games is one journey. Pageviews, clicks and session replays come
without any code.

The events all games share have helpers, so every game sends the same names and
properties (listed in `infra/docs/analytics.md`):

```ts
import {
  gameAbandoned,
  gameFinished,
  gameStarted,
  lobbyCreated,
  lobbyJoined,
  shareClicked,
} from '@stream-arcade/tags';

lobbyCreated();
lobbyJoined({ players: 3 });
gameStarted({ mode: 'solo', players: 1, variant: 'blitz' });
gameFinished({ score: 4200, won: true }); // adds duration_s and the start's properties
gameAbandoned(); // only if a game runs: call it when the game view goes away
shareClicked({ content: 'invite', target: 'clipboard' });
```

A game still running when the tab closes is sent as `game_abandoned` by beacon.

Anything else, and the signed-in player:

```ts
import { identify, resetIdentity, track } from '@stream-arcade/tags';

track('hint_used', { stage: 2 }); // snake_case, no personal data in properties
identify(user.id); // after sign-in and on every load while signed in
resetIdentity(); // on sign-out
```

All of them do nothing without consent and on the server.

Withdrawing the consent opts PostHog out (`revoke` of the tag), allowing it again opts it back
in, without a reload.

The project key and host are read from `.env` **when this package is built** and baked into
`dist/`; the apps need no PostHog configuration. Without them `defaultTags` has no PostHog
and the build warns.

| Variable               | Value                                                        |
| ---------------------- | ------------------------------------------------------------ |
| `VITE_POSTHOG_KEY`     | project token (`phc_…`), public by design                    |
| `VITE_POSTHOG_HOST`    | `/ingest` (the platform's proxy) or `https://eu.i.posthog.com` |
| `VITE_POSTHOG_UI_HOST` | `https://eu.posthog.com`, needed when the host is the proxy  |

## Consent

Every tag has a `category`: `'necessary'` (default), `'analytics'` or `'marketing'`.
Necessary tags always load. The others only load once `consent` allows their category:

```tsx
<Tags />                                  // necessary tags only
<Tags consent={{ analytics: true }} />    // plus analytics
<Tags consent />                          // everything
```

When consent is withdrawn the tags are removed from the `<head>`. A script that already ran
keeps running until the next page load.

## Overriding the tags

```tsx
import { Tags, defaultTags, plausible } from '@stream-arcade/tags';

<Tags
  tags={[...defaultTags, ...plausible('streamarcade.example')]} // replaces the list
  extra={[
    // on top of the list
    { id: 'verify', element: 'meta', attrs: { name: 'google-site-verification', content: '…' } },
    { id: 'my-script', element: 'script', category: 'marketing', attrs: { src: '/x.js', defer: true } },
    { id: 'my-inline', element: 'script', content: 'window.myFlag = true;' },
    // `revoke` runs when the tag is taken out again, e.g. after consent was withdrawn
    { id: 'my-sdk', element: 'script', category: 'analytics', content: 'mySdk.start()', revoke: 'mySdk.stop()' },
  ]}
  disabled={import.meta.env.DEV} // loads nothing
/>;
```

A tag is `{ id, element, category?, attrs?, content?, revoke? }` with `element` being `'script'`,
`'meta'` or `'link'`. The `id` must be unique; a tag whose id is already in the document is
not inserted again.

Presets return ready-made tags and take `{ category }` to change the consent category
(default `'analytics'`):

| Preset                                   | Loads                |
| ---------------------------------------- | -------------------- |
| `googleTagManager('GTM-XXXXXXX')`        | Google Tag Manager   |
| `googleAnalytics('G-XXXXXXXXXX')`        | Google Analytics 4   |
| `plausible('domain', { src })`           | Plausible            |
| `posthog('phc_…', { apiHost, uiHost })`  | PostHog              |

## Without React

`@stream-arcade/tags/core` has the same list and helpers without importing React:

```ts
import { applyTags, defaultTags, tagsToHtml } from '@stream-arcade/tags/core';

const remove = applyTags(defaultTags, { analytics: true }); // browser
const html = tagsToHtml(defaultTags); // server: paste into the <head> of index.html
```

Tags rendered by the server are recognized by their `data-sat-id` attribute, so `<Tags />`
does not load them a second time.

## Development

```sh
pnpm install
cp .env.example .env   # fill in the PostHog values, see above
pnpm build             # writes dist/ – commit it, it's what consumers install
```

Release: bump the version in `package.json`, run `pnpm build`, commit, then `git tag vX.Y.Z` and push the tag.
