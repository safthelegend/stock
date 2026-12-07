# Architecture: Stock The Block in React

All public pages and the member/admin portal are React/TypeScript on Next.js
16 (App Router, static export). The legacy HTML wrapper has been removed.
The `/style-guide` route demonstrates shared components and is noindex.

## 1. Folder conventions

- `app/<route>/page.tsx`: server page and metadata.
- `components/<area>/`: interactive client components.
- `components/site/`: shared navigation, footer, effects, mascot and boxes.
- `lib/stb/`: typed shared effects and helpers; `lib/data/`: content.
- `styles/source/`: original shared stylesheets, edited directly.
- `app/<route>/*.css`: page-specific styles, passed to `PageSetup`.
- `public/assets/`: static images, fonts, videos and map data.

Read relevant installed guides in `node_modules/next/dist/docs/` before
changing Next.js APIs. `npm run build` exports to `out/` for static hosting.

## 2. Page setup

Render `PageSetup` first, then navigation, page content, footer and effects.
Keep metadata on the server page and browser interactions in client components.
See `app/team/page.tsx` for an example.

## 3. CSS: preserve the original cascade

`PageSetup` reads only the shared sheets requested by the page and emits
one page-owned `<style data-page-styles>` in the original order:

`leaflet → markercluster → site → mainpage → scenes → page css → design → cardboard → portal → lateCss`.

Normal specificity and `!important` work exactly as in the original site.
Do not split these sheets into cascade layers: that changes precedence
between specific page selectors and generic shared selectors. React removes
the style element when the page unmounts, preventing cross-page leaks.
No global CSS imports or generated styles are needed. The tradeoff is that
shared CSS is included in each page's HTML and navigation payload.

Use `css` for styles originally before design/cardboard and `lateCss` for
styles originally after them. Shared source and Leaflet asset URLs use
absolute `/assets/...` paths. `PageAttrs` sets body classes and attributes
before paint, and cleans them up during client navigation.

## 4. JSX conversion rules

* `class` → `className`, `for` → `htmlFor`, `tabindex` → `tabIndex`,
  `stroke-width` → `strokeWidth` (all hyphenated SVG/HTML attrs camelCase,
  except `data-*` and `aria-*`, which stay as they are).
* `style="max-width:640px; margin-bottom:40px"` →
  `style={{ maxWidth: "640px", marginBottom: "40px" }}`. Custom properties:
  `style={{ "--i": 0 } as React.CSSProperties}`.
* `data-*` attributes stay exactly (`data-reveal`, `data-mask`, `data-line`,
  `data-degf="41"`, `data-box`…); the effects and CSS find them by these.
  Boolean data attributes: `data-reveal=""`.
* Entities: `&amp;` → `&`, `&nbsp;` → `{" "}`, `&rsquo;` → `’`.
  Whitespace between inline elements matters: keep `{" "}` where the HTML
  had a line break between two inline elements.
* Inline SVG: convert to JSX by hand; long decorative SVG may use a
  `dangerouslySetInnerHTML` on its own wrapper (this is how Mascot/Box work).
* `<noscript>` fallbacks are not needed.

## 5. Navigation and cleanup

Use `SiteLink` for internal page links and normal anchors for same-page
fragments, files, and external URLs. Every page is React; there is no HTML
wrapper or filesystem route detection. URLs use `/team`, `/log`, etc.

Every effect must clean up listeners, animation frames, timers, observers,
Firestore subscriptions, and requests. Client navigation keeps the document
alive. Read browser state in effects rather than during SSR or first render.

## 6. Shared components (`components/site`)

| Component | Props | Notes |
|---|---|---|
| `<PageSetup>` | `sheets, css?, lateCss?, bodyClass?, bodyAttrs?, htmlAttrs?` | First in every page. See section 3. |
| `<Nav>` | `current?: NavKey` (`"home" \| "tracking" \| "why" \| "log" \| "team" \| "partners" \| "machine-learning" \| "work-with-us" \| "members" \| "getting-started" \| "privacy" \| "roles"`), `variant?: "site" \| "portal"` | `nav.bar#nav` + `p#themeStatus`. `.on` after 100 px scroll, phone burger menu (Escape, outside click, closes at ≥701 px), "Visit Portal" when `localStorage stb-member === "1"`, `aria-current="page"` on `current` (`"home"` marks the brand). `variant="portal"`: the members' short bar (always `.on`, "Public site", theme switch, no burger). |
| `<Footer>` | `current?, peek? = true, variant?: "site" \| "portal"` | `footer.site-foot` with the green `foot-peek` box. `peek={false}` for machine-learning, privacy, roles (they had none). `variant="portal"` = members' `footer.p-foot`. |
| `<ThemeToggle onChange?>` | `onChange?: (t: Theme) => void` | `button#themeToggle`. Already inside `<Nav>`; standalone only for pages without Nav. |
| `<SiteEffects>` | `all?, reveals?, scrollFx?, progress?, anchors?, sectionHighlight?, units?, offline?, smoothScroll? = true, frameWatch? = true, palette?, extra?: PaletteItem[]` | Put LAST. `all` = every option. See table below. |
| `<CommandPalette extra? replace?>` | | Cmd/Ctrl+K. Normally via `<SiteEffects palette extra>`. |
| `<Mascot>` | `state?, glasses?, bare?, faceless?, fill?, blink?, breathe?, informative?, label?, solid?, className?, as? = "span", style?, id?` | `.mascot-slot` + svg. Changing `state` repaints with the original transitions. Other props are read once. |
| `<CardboardBox>` | `as? = "span", tone?: "green", acc?, flag?, items?, open?, face?: "happy"\|"wow"\|"lost", label?, boxClassName?, faceOnly?, tint?, ink?, ref?` + any wrapper attribute (`className`, `id`, `aria-hidden`, `data-tier`, `onClick`…) | Replaces every `[data-box]` slot. `acc`/`items` take `"tophat bowtie"` or arrays. `open`/`face` changes animate. `ref` → `CardboardBoxHandle { svg, flaps(open), burst(ms?), hop(), setFace(face) }`. |
| `<BoxFace>` | `tint?, ink?, tone?, label?, className?, svgClassName?` | Small avatar (`svg.bx-mini`) in a span; server-safe. |
| `<ProcessScene>` | `name: "collect"\|"pack"\|"walk"\|"post", polished?, lid?, className?, style?, as?` | `polished` = tracking page's cardboard version (`.postcard` wrapper); `lid` loops the box lid with the 6 s scene. Scenes animate where CSS sets `--play: running`. |
| `<Icon>` | `name: IconName, size? = 20, className? = "step-icon"` | Lucide-style icon; server-safe. |
| `<EmblemStrip>` | `className? = "emblem-track", emblems?` | `[data-emblems]` carousel; static under reduced motion. |
| `<TempChart>` | `readings: {t, c}[], className? = "tchart"` | Draws after mount (time zone), redraws on resize. |
| `<UnitToggle>` | `className?` | lbs/°F ↔ kg/°C switch (no old page showed it). |
| `<SiteLink>` | `href` + `<a>` attrs | See section 5. |

### `<SiteEffects>` options (what each old page called)

| Option | Old call | Pages |
|---|---|---|
| `reveals` | `STB.initReveals()` + rAF tick | getting-started, team, why |
| `scrollFx` | `STB.initScrollFx()` | team, why, (home) |
| `progress` | `STB.initProgress()` | getting-started, log, privacy, team, tracking, why, work-with-us |
| `anchors` | `STB.initAnchors()` | getting-started, team, tracking, why, work-with-us |
| `sectionHighlight` | `STB.initSectionHighlight()` | getting-started, team, tracking, why |
| `units` | `STB.initUnits()` | getting-started, team, why, tracking, (home) |
| `offline` | `STB.initOffline()` (+ `/sw.js`) | getting-started, log, privacy, team, tracking, why, work-with-us |
| `palette` / `extra` | `STB.initPalette([...])` | getting-started, log, team, tracking, why, work-with-us, home |
| `smoothScroll` (on) | `initSmoothScroll()` (every page) | all |
| `frameWatch` (on) | lite-mode frame watcher | all |

The palette always lists `DEFAULT_PALETTE` (`lib/data/palette.ts`, the union
of the old lists). Pass only the page's own sections as `extra`, e.g.
getting-started: `extra={[{ kind: "section", label: "Pickup cadence", href: "#cadence", keywords: "weekly daily schedule frequency" }, …]}`.

The effects scan the DOM once on mount. For content you render later
(e.g. rows after a fetch), call the helper yourself in your effect:
`renderUnits(el)` for `[data-degf]`/`[data-lbs]`, `initAnchors(el)` /
`initReveals(el)` (keep and call their cleanups). Better: render final
text directly with `formatDegF(41)` / `formatLbs(12)`.

## 7. Library API (`lib/`)

All modules are SSR-safe to import. Functions marked *client* touch the DOM:
call them in effects or handlers only.

* `lib/stb/motion.ts`: `isLite()`, `isReduced()`, `isMobile()`,
  `motionFactor()` (old `f`), `EXP`, `PRO`, `clamp01`, `sub`, `easeOut`,
  `easeInOut`, `SCRUB_LENGTH_VH`, `MID_SCRUB_LENGTH_VH`, `REVEAL_ON_SCROLL`,
  `getVar(name, el?)`, `startLite()`, `goLite()`, `onMotionChange(fn)`,
  `watchFrames()`, `LITE_KEY`. Read `isReduced()` when you need it (it can
  become true later); in render use `useMotion()` from `lib/stb/useMotion.ts`
  → `{ reduced, lite, mob, f }` (no-motion defaults on the server and first
  render).
* `lib/stb/theme.ts`: `THEMES`, `THEME_LABEL`, `currentTheme()`,
  `storedTheme()`, `setTheme(t)`, `nextTheme()`, `onThemeChange(fn) → off`
  (use this to repaint canvases on theme change), `THEME_BOOT_SCRIPT`.
  `useTheme()` in `lib/stb/useTheme.ts` (null until hydrated).
* `lib/stb/icons.ts`: `ICONS`, `IconName`, `iconSVG(name, size)`.
* `lib/stb/mascot.ts`: `mascotSVG(state, opts)`, `mascotSolidSVG`,
  `paintMascot(svg, state)` *client*, `sceneMascot`, tables `MASCOT_EYES`,
  `MASCOT_SMILE`, `MASCOT_LID`, `MASCOT_LEAN`, and `CM_FACE`, `CM_COAT`,
  `cmFaceUV` (the 3D box's lab-coat face/coat).
* `lib/stb/box.ts`: `box(opts)`, `boxFace(opts)`, `FACES`, `FRIDGE`; *client*:
  `svgOf`, `boxFlaps`, `boxBurst`, `boxHop`, `boxSetFace`, `boxStop`,
  `sceneLid(el, key) → stop`.
* `lib/stb/scenes.ts`: `processScene(key, { polished?, id? })`,
  `sceneInner`, `SCENE_KEYS`.
* `lib/stb/effects.ts` *client*: `initReveals`, `startReveals`,
  `initScrollFx`, `initProgress`, `initSectionHighlight`, `initAnchors`,
  `renderUnits`, `unitMode`, `formatLbs`, `formatDegF`, `initOffline`,
  `registerServiceWorker`, `initSmoothScroll`, `getSmoothScroll()`
  (`.glideTo(el)`). Each `init*` returns a cleanup.
* `lib/stb/palette.ts`: `fuzzy`, `searchPalette`.
* `lib/stb/siteState.ts`: the one school filter shared by the home list and
  the map: `getSiteState()`, `setSiteState(patch)`, `onSiteState(fn) → off`,
  `matchesSiteState(site, state?)`, `resetSiteState()`. React:
  `const [state, setState] = useSiteState()` (`lib/stb/useSiteState.ts`).
  List UI: `SITES.filter((s) => matchesSiteState(s, state))`; map (Leaflet):
  `useEffect(() => onSiteState(redraw), [])`.
* `lib/stb/tempchart.ts`: `SAFE_MAX_F`, `toF`, `fmtF`, `fmtClock`, `clean`,
  `summary`, `describe`, `chartModel`; *client*: `drawChart`,
  `createChartElement(temps)` (call `.dispose()`).
* `lib/data/sites.ts`: `SITES`, `SITE_STATUS`, `SITES_ALL_NOTE`,
  `RECEIVING_SITES`, `RECEIVING_SITE`, `BOROUGHS`, `statusLabel(key)`, types.
* `lib/data/emblems.ts`: `EMBLEMS` (logos are absolute `/assets/...`),
  `logoVar(e)` → the `--logo` value.
* `lib/data/gallery.ts`: `GALLERY`. `lib/data/palette.ts`: `DEFAULT_PALETTE`, `PaletteItem`.
* `lib/publicLog.ts`: `fetchPublicLog(signal?) → PublicLogRow[]`,
  `fetchPublicPhoto(id, signal?) → string | null`, `PUBLIC_LOG_URL`,
  `decodeValue`, `TempReading`.
* `lib/firebase.ts` *client*: `getFirebaseApp()`, `getDb()`,
  `firebaseConfig`. Import Firestore functions from `"firebase/firestore"`.
  No Analytics.
* `lib/firebase-auth.ts`: **portal/admin only** — `getAuthLazy()` loads
  `firebase/auth` on demand. Public pages must never import it.
* `lib/routes.ts` (server only): `isReactRoute(href)`.
* Leaflet: `leaflet`, `leaflet.markercluster` and their types are installed
  (import them inside an effect: `const L = (await import("leaflet")).default`).
  Their CSS is the `"leaflet"`/`"markercluster"` sheets.

## 8. Old API → new

### `site.js` (`window.STB`)

| Old | New |
|---|---|
| `STB.$`, `STB.$$` | refs / `querySelector` inside effects |
| `STB.reduced`, `STB.lite`, `STB.mob`, `STB.f` | `isReduced()`, `isLite()`, `isMobile()`, `motionFactor()` (`lib/stb/motion`); `useMotion()` in render |
| `STB.EXP`, `STB.PRO`, `clamp01`, `sub`, `easeOut`, `easeInOut` | same names, `lib/stb/motion` |
| `STB.SCRUB_LENGTH_VH`, `MID_SCRUB_LENGTH_VH`, `revealOnScroll` | `SCRUB_LENGTH_VH`, `MID_SCRUB_LENGTH_VH`, `REVEAL_ON_SCROLL` (`lib/stb/motion`) |
| `STB.ICONS`, `iconSVG`, `initIcons` / `[data-icon]` | `ICONS`, `iconSVG` (`lib/stb/icons`); `<Icon name>` in place of `data-icon` |
| `STB.mascotSVG`, `paintMascot`, `MASCOT_*`, `initMascotSlots` / `.mascot-slot` | `lib/stb/mascot`; `<Mascot state …>` in place of `.mascot-slot` (`data-glasses` → `glasses`, `data-bare` → `bare`, …) |
| `STB.processScene(key)` | `processScene(key)` (`lib/stb/scenes`) / `<ProcessScene name>` |
| `STB.THEMES`, `currentTheme`, `storedTheme`, `getVar`, `initTheme(onChange)` | `lib/stb/theme` (+ `getVar` in motion); `<ThemeToggle onChange>` (inside `<Nav>`); `onThemeChange(fn)` |
| `STB.initNav()`, phone menu, "Visit Portal" | `<Nav current>` |
| `STB.initReveals()` → `{shot, tick}` | `<SiteEffects reveals>`; `initReveals(root)` (`lib/stb/effects`) |
| `STB.initScrollFx`, `initProgress`, `initSectionHighlight`, `initAnchors`, `initOffline` | `<SiteEffects scrollFx progress sectionHighlight anchors offline>`; functions in `lib/stb/effects` |
| `STB.initUnits`, `renderUnits`, `unitMode` | `<SiteEffects units>`, `renderUnits(root)`, `unitMode()`, `formatDegF`, `formatLbs`; `<UnitToggle>` |
| `STB.initPalette(items)` | `<SiteEffects palette extra={pageItems}>` / `<CommandPalette>` |
| `STB.initSmoothScroll()` | automatic in `<SiteEffects>`; `getSmoothScroll()?.glideTo(el)` |
| frame watcher | automatic (`watchFrames()`) |
| `STB.SITES`, `SITE_STATUS`, `RECEIVING_SITE(S)`, `BOROUGHS` | `lib/data/sites` |
| `STB.siteState`, `onSiteState`, `matchesSiteState` | `lib/stb/siteState` (`useSiteState()` in `lib/stb/useSiteState`) |
| `STB.initSites()` | home page builds the list UI from `SITES` + `useSiteState()` |
| `STB.EMBLEMS`, `initEmblems` / `[data-emblems]` | `EMBLEMS` (`lib/data/emblems`), `<EmblemStrip>` |
| `STB.GALLERY`, `initGallery` | `GALLERY` (`lib/data/gallery`); gallery UI: home page agent |
| `STB.fetchPublicLog`, `fetchPublicPhoto` | `lib/publicLog` |
| `STB.initScrollScrub`, `createMascotBox`, `initHeroBox`, `initMidBox`, BOX/MID | not ported here (home page / ML page agents), using `lib/stb/motion` + `CM_FACE`/`CM_COAT` |
| `window.STB_FIREBASE` / `stb-firebase-ready` | `getDb()` (`lib/firebase`), `getAuthLazy()` (`lib/firebase-auth`) |
| `window.STBTemp.*` (`tempchart.js`) | `lib/stb/tempchart`; `.chart(temps)` → `<TempChart readings>` or `createChartElement` |

### `box.js`

| Old | New |
|---|---|
| `STB.box(opts)` | `box(opts)` (`lib/stb/box`) / `<CardboardBox …>` |
| `STB.boxFace(opts)` | `boxFace(opts)` / `<BoxFace>` / `<CardboardBox faceOnly>` |
| `STB.initBoxes` / `[data-box]` | `<CardboardBox>`: `data-tone` → `tone`, `data-acc` → `acc`, `data-flag` → `flag`, `data-items` → `items`, `data-open` → `open`, `data-face` → `face`, `data-label` → `label`, `data-box-class` → `boxClassName`, `data-face-only` → `faceOnly`, `data-tint` → `tint`, `data-ink` → `ink`; the wrapper's class/id/aria-* stay as props |
| `STB.boxFlaps(el, open)`, `boxBurst`, `boxHop`, `boxSetFace` | same functions (`lib/stb/box`), or the `CardboardBox` ref handle / `open` & `face` props |
| `STB.polishScene(svg)` | `processScene(key, { polished: true })` / `<ProcessScene polished>` |
| `STB.sceneLid(el, key)` | `sceneLid` (`lib/stb/box`) / `<ProcessScene polished lid>` |
| `FRIDGE` | `FRIDGE` (`lib/stb/box`) |

## 9. Service worker and offline

`public/sw.js` is a small worker: network-first for navigations (offline:
cached copy, else the cached home page), cache-first for `/_next/static/`
and `/assets/`, versioned cache (`VERSION`) with cleanup on activate. It is
registered by `<SiteEffects offline>` in production builds only (never in
`next dev`). Bump `VERSION` when changing the worker.

## 10. Checks before you hand a page back

1. `npx tsc --noEmit` and `npm run build` pass.
2. Compare with the original static site in light, dark and stock themes, at
   phone and desktop widths, and with `?lite=1`.
3. Navigate away and back with `next/link` (e.g. via `/style-guide`): no
   console errors, no leftover listeners, progress bar / palette / offline
   banner exist once.
