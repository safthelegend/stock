# Stock The Block

React and TypeScript on Next.js, exported as a static site for GitHub Pages.
The original visual design, public URLs, delivery log and member/admin portal
are preserved. See [code structure](docs/ARCHITECTURE.md).

## Develop

```sh
npm ci
npm run dev
```

Use a current Node.js LTS release. Public data uses the existing Firebase backend.
For local writes and signed-in testing, use the emulators below.

## Check

```sh
npm run check         # route types, TypeScript, lint, unit tests, formatting
npm run unused        # unused files and dependencies
npm run build
npm run test:export   # GitHub Pages routes, assets, domain files and links
npm run preview       # serve out/ at http://127.0.0.1:3110
```

Run `npm run format` after editing. Follow the installed Next.js guides under
`node_modules/next/dist/docs/` when changing framework behavior.

## Test Firebase locally

Requires Java 21 or newer. The pinned Firebase CLI downloads on demand.

```sh
npm run test:rules    # isolated Firestore access tests, then stops the emulator
npm run emulators    # local Auth + Firestore, demo-stock-the-block
```

In a second terminal:

```sh
NEXT_PUBLIC_USE_EMULATORS=true npm run dev
```

Emulators use `127.0.0.1:8180` (Firestore) and `127.0.0.1:9189` (Auth).
They use a demo project, so emulator testing cannot access production services.
`.env.example` documents the optional flag. Keep it false in production builds.

## GitHub Pages

```sh
npm run build
```

Publish **`out/`**, which contains the custom domain, `.nojekyll`, HTML, JavaScript,
media and service worker. Publishing this source branch directly will not build
Next.js. Use GitHub Pages' Actions deployment source and a workflow that uploads
`out/`, or a dedicated branch containing the export. Building locally does not
deploy anything.

Clean URLs such as `/team` and old `/team.html` URLs both resolve to the exported
page. Development redirects old filenames. `/admin` opens `/members#review`.
The site uses static export, so `next start` is not a supported preview command.

Database rules are maintained in `firestore.rules` and deployed separately;
changing that file does not change production. Hardware sources live in
`hardware/`. Sensor `secrets.h` files remain ignored.
