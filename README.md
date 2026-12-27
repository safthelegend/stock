# Stock The Block

The website for [stocktheblock.com](https://stocktheblock.com): a student-run
program that moves sealed, unopened school lunch leftovers to community fridges
and food pantries, with every delivery on a public log.

Built with React and TypeScript on Next.js, exported as a static site and
hosted on GitHub Pages. Deliveries, sign-in and the member/admin portal use
Firebase. See [code structure](docs/ARCHITECTURE.md) for how it fits together.

## Run it locally

Use Node.js 20 or newer (CI uses 24).

```sh
npm ci
npm run dev           # http://localhost:3000
```

Public pages read the real delivery log. To test signing in or saving
deliveries without touching production, use the [emulators](#test-firebase-locally).

## Updating content

Most content is typed data in `lib/data/`. Counts on the site (schools,
delivery sites, partners) are worked out from these lists, so there is no
number to update by hand.

| To change                    | Edit                                                                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Partner schools              | `SITES` in `lib/data/sites.ts`, then add its pin to `public/assets/geo/sites.json`                                                            |
| Fridges and pantries         | `DROPOFFS` in `lib/data/dropoffs.ts`, `RECEIVING_SITES` in `lib/data/sites.ts`, the pin as above, then [directions](#directions-to-fridges)   |
| Policy page                  | `lib/data/policy.ts`                                                                                                                          |
| Team members                 | `lib/data/team.ts`                                                                                                                            |
| Partner organizations, press | `lib/data/partners.ts`                                                                                                                        |
| School and partner logos     | Add the file to `artwork/logos/schools/` (or `endorsements/`) and run `python3 tools/emblems.py` (or `python3 tools/emblems.py endorsements`) |

`npx tsx tools/geocode.mjs` can look up pin coordinates for every school in
`SITES` (dry run by default, `--write` to save).

## Directions to fridges

The Find a Fridge page (`/fridges`) lists every drop-off with a verified
delivery, straight from the public log, so there is nothing to update when a
delivery is made. The steps in the member portal's Directions tab are made ahead
of time from the MTA's timetables:

```sh
npm run transit                 # uses the latest Wednesday's timetable
npm run transit -- 2027-01-13   # or a normal school-day Wednesday you choose
```

Run it after adding a school or drop-off, and when the MTA changes its
timetables (buses change around January, April, June and September). It needs
`unzip`, downloads about 50 MB to your temp folder, and takes around 15 minutes
the first time because it looks up walking directions one at a time. Read the
routes it prints before committing `lib/data/transit/`.

Don't make the site call the MTA's servers from the browser: its
[data terms](https://www.mta.info/developers/terms-and-conditions) only allow
sharing the data from our own server, which is why the results are saved here.

## Check before pushing

```sh
npm run check         # route types, TypeScript, lint, unit tests, formatting
npm run unused        # unused files, dependencies and exports
npm run build         # static export to out/
npm run test:export   # every page, asset and link in out/ exists
npm run preview       # serve out/ at http://127.0.0.1:3110
```

`npm run format` fixes formatting. The same checks run on GitHub for every push
and pull request.

## Test Firebase locally

Needs Java 21 or newer. The pinned Firebase CLI downloads on demand.

```sh
npm run test:rules    # Firestore security-rule tests in a throwaway emulator
npm run emulators     # local Auth + Firestore (demo-stock-the-block)
npm run seed:emulators
```

Then, in a second terminal:

```sh
NEXT_PUBLIC_USE_EMULATORS=true npm run dev
```

The emulators use a demo project, so nothing here can reach production.
Never set `NEXT_PUBLIC_USE_EMULATORS=true` for a production build.

## Deploying

`.github/workflows/pages.yml` builds and checks the site on every push. Pushes
to `main` are also deployed to GitHub Pages. Branches and pull requests are
only checked, never deployed.

This needs **Settings → Pages → Build and deployment → Source** set to
**GitHub Actions**. Under "Deploy from a branch", GitHub would serve the source
files as they are, and the site would break.

Firestore rules in `firestore.rules` are deployed separately, by someone with
access to the Firebase project:

```sh
npx firebase-tools deploy --only firestore:rules --project stock-the-block
```

Pushing a rules change to GitHub does not change production on its own.

## Schools and hauls

The portal's Schools tab reads `schools`, `schoolStaff` and `hauls` from
Firestore. People's contacts live only there, never in this repo. When there
are no schools yet, an admin sees a button to load them from a file.

`.github/workflows/reminders.yml` emails people the morning of their haul, and
backups the evening before if it's short. It stays off until two repository
secrets exist: `FIREBASE_SERVICE_ACCOUNT` (a service account key's JSON) and
`GMAIL_APP_PASSWORD` (an app password for stockingtheblock@gmail.com). Its logs
are public, so it prints only counts.

## Good to know

- `/team` and the old `/team.html` both work, so older links keep working.
  `/admin` opens the member portal's review tab.
- `public/sw.js` is the service worker. It always fetches map data fresh; bump
  `VERSION` in it if a release must clear visitors' cached files.
- Sensor firmware and CAD files for the temperature logger are in `hardware/`.
  Keep Wi-Fi details in `hardware/temperature_sensor/secrets.h` (copied from
  `secrets.example.h`); it is never committed.
