# Stock The Block (React / Next.js)

All site pages, the delivery log, interactive map, member portal and admin
review are React/TypeScript components on Next.js 16. The original HTML
wrapper and standalone browser scripts have been removed.

## Run

```sh
npm ci
npm run dev
npm run typecheck
npm run build
```

The production build writes `out/`, including `CNAME` and `.nojekyll`, for
GitHub Pages or another static host. Clean URLs such as `/team` export as
`team.html`; old `.html` links still work. Development redirects old URLs.
`/admin` redirects to `/members#review`.

## Maintain

Read `docs/ARCHITECTURE.md` for component APIs and styling conventions.
`PageSetup` assembles each page's CSS in its original order, preserving
specificity without styles leaking across client navigation. Edit shared
styles in `styles/source/`; there is no generated CSS step. `/style-guide`
provides a noindex component preview.

- `app/`, `components/`, `lib/`: React pages, interaction and data helpers.
- `public/`: media, map data, icons and the offline service worker.
- `firestore.rules`: existing Firebase rules; deployment remains manual.
- `temperature_sensor/`, `CAD/`, `Sensor_Connection_Checker/`: hardware files.

Public data reads use the existing Firestore backend. Authentication loads
only in the portal. Signed-in delivery submission and admin review require
real member/admin access; never write test data into production.

The original device screenshots are preserved in
`docs/reference/device-screenshots/`. Build output and dependencies are ignored
by Git. Sensor `secrets.h` files remain ignored.

GitHub Pages must publish the generated `out/` directory through a build
workflow or deployment branch. Publishing this source branch directly will
not run Next.js. `next start` is not used with a static export.
