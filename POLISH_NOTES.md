# Polish notes

Work on the `polish` branch, started December 26, 2026. Nothing here is pushed, merged or live.

## Plan

Work through the list in order, one commit per task, so any one can be undone with
`git revert <commit>`. Build, type check, lint, tests and the export check run before each commit.

## Problems found before starting

- **Home:** the hero uses the logo box, not the open box. The headline is long and in two colors.
- **Team:** on a phone, "Executive Board" and "Representatives" run into each other under the shelf.
  Group headings come in two colors and three sizes.
- **Partners:** a "Partner" or "Press" label sits above every row, repeating the section heading.
- **Team Roles (/roles):** no page links to it. It can only be found through search.
- **Machine Learning:** looked like a big empty gap in the screenshot, but that space is where
  scrolling opens the box. Not a bug, left alone.
- **Getting Started:** the "People" picture is two tiny overlapping boxes.
- **Menu:** eight links plus Sign in. Work With Us isn't in the footer.
- **404 page:** the heading isn't in the site's font.

## Already done before this branch

- Task 2: apple, banana and milk use the exact SVG (all 17 paths, colors and sizes checked against
  the code that was sent). The code slot in the new message held only placeholder text.
- Task 7: the section background is already warm off-white (`#faf5e9`), with its own dark mode.
- Task 8: Our Why has a worried face, and Machine Learning has no "Scroll".

## What changed, and how to undo it

Each line is one commit. `git revert <commit>` undoes just that one, newest first if several.

- `af9caac` Hero: the open box stands on the ticket, with matching outlines.
- `a164843` New hero headline, one-color headlines, four-link menu, bigger Team labels, People drawing.
- `4f0db58` Home: the box's trip down the page, the delivery receipt, one outline color everywhere.
- `69b784c` Team cards drawn as boxes. Map: real names, fridge pins, new key.
- `257a820` Map button, plain total on Tracking, bigger Team Roles title.
- `fa682d4` Policy: donating is required. New footer, 404 page, Team Roles page, button press, blink.
- `52d37b0` Link preview image, and a preview page with two more tracker ideas.
- `d87ca2c` The box is drawn flat everywhere, with one outline. Mascot moods on the preview page.
- `f1c66eb` One unneeded thing taken off each page.
- `a0bcbc9` Policy: a section on how donating gets enforced.
- `4cfbcac` Team page on tablets.
- `1e7645a` Friendlier empty states, larger delivery photos, bolder phone menu, solid menu bar. Fixes
  the Deliveries cover saying "Up to date" and "Loading" forever when the log can't load.

- `c5dbf12` The vibe-coded tells, taken out (list below).

## Vibe-coded tells

Looked up what people point to online, then checked every page. Taken out: the Inter font, pill badges
and meaningless status dots, small labels over headings, 01 to 05 numbering, the reading progress
bar, custom wheel scrolling, fade-in headings, numbers that count up, the see-through menu bar, extra
tight headline spacing, copy-link icons on headings, and slogan writing. Getting Started no longer
says the public log is "planned and not yet published", and Our Why no longer says we stay inside one
borough, because the log shows a Queens school delivering to Manhattan.

## Decisions

- The receipt's box shows the real total on a line from 0 to the next milestone (3,939 of 4,000).
- The receipt says "From" and "To", like the shipping label on Deliveries.
- The Latest delivery section keeps the photo, much larger, and says the rest in one sentence.
- The box only follows the dashed line on screens 1,260px and wider with motion allowed. Everyone
  else sees the box standing at each stop.
- The map's speed buttons are gone. Its "what if" warning is shorter but still on the map.
- New wording that should be checked: "Then it's free for anyone.", "Open the door and take what you
  need.", "Help fill the next one."
- Team Roles is now in the footer, so every page can be reached.

## Tested

Build, types, lint, 23 unit tests and the export check pass. Every page was looked at in light and
dark, at 375px and 1440px, with no sideways scroll or page errors. Scrolling the home page ran at
about 60 frames a second in a test browser. Checked the receipt with no connection, and with a new
delivery arriving. Not tested: real phones, Safari, a screen reader, or the database rules (unchanged).

## The preview page

`/preview` isn't linked from anywhere, isn't in the sitemap and tells search engines to skip it. It
has the three tracker ideas and the six mascot moods. Nothing on it is used elsewhere yet.

## Skipped

- The box wall, which was taken out earlier on request.
- The sign-in page and the privacy wording, which were off limits.
- Outside links could not be opened from here, so only links inside the site were checked.

## Questions

1. Do the enforcement steps match the bill? The policy page now says every building reports, the city
   publishes it each year, and a school that isn't donating gets a deadline. The draft in Drive still
   says taking part is voluntary.
2. What are the real fridge hours?
3. Is it 15 fridges, or 14 fridges and a pantry?
4. Was the first delivery September 30 (the log) or October 1 (the News 12 blurb)?
