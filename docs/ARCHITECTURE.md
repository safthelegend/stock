# Code structure

| Folder                                      | Responsibility                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------- |
| `app/`                                      | Routes, metadata, page composition and page styles                               |
| `components/site/`                          | Shared navigation, footer, palette, theme controls and artwork                   |
| `components/home/`, `components/log/`, etc. | UI grouped by feature                                                            |
| `components/portal/`                        | Portal screens, form controls and session hooks                                  |
| `lib/data/`                                 | Typed site content and lists                                                     |
| `lib/portal/`                               | Delivery models, review calculations and public-log synchronization              |
| `lib/map/`                                  | Home map's timeline and the small places map (Leaflet controllers)               |
| `lib/transit/`                              | Format of the ready-made directions in `lib/data/transit/`                       |
| `lib/home/`                                 | Home-page content, cold-chain chart and mascot renderers                         |
| `lib/stb/`                                  | Shared motion, geometry, themes and effects                                      |
| `lib/hooks/`                                | General React hooks                                                              |
| `styles/source/`                            | Shared stylesheets                                                               |
| `public/`                                   | Deployed media, map data, icons and service worker                               |
| `artwork/`                                  | Original school and partner logos; `tools/emblems.py` builds the site's versions |
| `hardware/`                                 | Sensor sketches and CAD sources; excluded from the web export                    |
| `tools/`                                    | Asset and transit-direction builders, static preview, export checks              |
| `tests/`                                    | Domain regression tests and isolated Firestore rules tests                       |

## React boundaries

Pages are server components; browser interaction belongs in small client components.
The portal separates its gate screens, dashboard, session hook, review cards and
write feedback. Shared domain code does not import UI components.

Leaflet and canvas/SVG animation use imperative renderers because those APIs own
their drawing surfaces. Each renderer has an explicit mount/cleanup lifecycle;
React owns the surrounding content, controls and state. Keeping DOM work inside
those renderers avoids mixing it into page composition.

Use meaningful names and short functions. Keep comments for constraints that code
cannot explain, such as public-data privacy or older database-schema fallbacks.

## Styling

`PageSetup` assembles each route's styles in the original order:

`leaflet → site → mainpage → scenes → page css → design → map → cardboard → portal → lateCss`.

The route owns its style element. React removes it on navigation, so styles from
another page do not leak. Keeping ordinary specificity preserves the live site's
look. Shared CSS repeats in route payloads; that is a deliberate compatibility
tradeoff. Do not reintroduce separate cascade layers for individual sheets.

## Data and privacy

`lib/firebase-config.ts` holds the public Firebase web configuration.
`lib/publicLog.ts` reads only public records. The home and tracking pages show
only totals, so they load one document, `publicTotals/log`, which an admin's
portal keeps in step (`lib/portal/publicLogSync.ts`); if it is missing they add
up the whole log. The home page's latest delivery asks for the newest few rows (`readNewestRows`). The log page uses `watchPublicLog` (a live listener) and Find a
Fridge uses `readPublicLog` (one REST request). Each falls back to the other's method. Every row loaded counts against
Firestore's daily quota, so load the log once per page. Authentication loads
lazily in the portal.

Files in `lib/data/transit/` ship with the site. Only the portal links to them,
but like any static file they are not secret, so keep them to public addresses.

The portal saves private deliveries and photos. The admin synchronizer publishes
only permitted public fields and approved photos/temperatures. `firestore.rules`
is the access-control boundary; hiding a UI control is not authorization.

`NEXT_PUBLIC_USE_EMULATORS=true` selects the local demo project and emulator URLs.
It is false by default. Never enable it in the production build.

## Conventions and checks

Use TypeScript strict mode, functional React components, cleanup for every
subscription/timer/observer, and stable effect dependencies. Internal navigation
uses `SiteLink`/Next links; downloads and external URLs use ordinary anchors.
Prettier owns formatting, ESLint checks React/Next patterns, and Knip checks for
unused files, dependencies and exports. Tests protect behavior rather than snapshots of
implementation details. See the README for commands.

## Offline and caching

`public/sw.js` (registered in production only) serves pages network-first,
`/_next/static/` and most of `/assets/` cache-first, and `/assets/geo/`
network-first so new schools and fridges appear on the map immediately.
Bump its `VERSION` to clear every visitor's cache on the next visit.
