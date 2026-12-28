import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { DROPOFFS, siteLabel } from "../lib/data/dropoffs";
import { RECEIVING_SITES, SITES } from "../lib/data/sites";
import { agoLabel, daysSince, freshness, milesBetween, stockedFridges } from "../lib/fridges";
import { decodeLine, encodeLine, schoolSlug, type SchoolPlans } from "../lib/transit/plans";

const pins = JSON.parse(readFileSync("public/assets/geo/sites.json", "utf8")).sites as {
  name: string;
  lat: number;
  lon: number;
}[];
const pin = (name: string) => pins.find((p) => p.name === name);
const FLATBUSH = "Community Fridge – Flatbush";
const row = (date: string, weightLbs: number, site = FLATBUSH, status = "accepted") => ({
  date,
  weightLbs,
  site,
  status,
});

test("a fridge's last stocked date comes only from verified deliveries to it", () => {
  const list = stockedFridges([
    row("2026-12-01", 10),
    row("2026-12-03", 5),
    row("2026-12-03", 7.5),
    row("2026-12-09", 99, FLATBUSH, "pending"),
    row("2026-12-08", 4, "SPARŚA Greenpoint"),
    row("2026-12-10", 4, "Somewhere we don't know"),
  ]);
  assert.deepEqual(
    list.map((f) => [f.place.slug, f.last, f.lastLbs, f.deliveries]),
    [
      ["sparsa", "2026-12-08", 4, 1],
      ["flatbush", "2026-12-03", 12.5, 3],
    ],
  );
});
test("before the log loads, fridges are listed without a date", () => {
  const list = stockedFridges(null);
  assert.ok(list.length >= 8);
  assert.ok(list.every((f) => f.last === null));
});
test("days are counted on the visitor's calendar and never go negative", () => {
  const lateNight = new Date(2026, 11, 19, 23, 50);
  assert.equal(daysSince("2026-12-19", lateNight), 0);
  assert.equal(daysSince("2026-12-18", new Date(2026, 11, 19, 0, 5)), 1);
  assert.equal(daysSince("2026-12-20", lateNight), 0);
  assert.equal(daysSince("2026-10-31", new Date(2026, 10, 2)), 2); // across a clock change
  assert.deepEqual([0, 1, 5, 14, 59, 75].map(agoLabel), [
    "today",
    "yesterday",
    "5 days ago",
    "2 weeks ago",
    "8 weeks ago",
    "2 months ago",
  ]);
  assert.deepEqual([3, 4, 14, 15].map(freshness), ["fresh", "recent", "recent", "older"]);
});

test("drop-offs, the home map and its pins agree with each other", () => {
  assert.equal(new Set(DROPOFFS.map((d) => d.name)).size, DROPOFFS.length);
  assert.equal(new Set(DROPOFFS.map((d) => d.slug)).size, DROPOFFS.length);
  RECEIVING_SITES.forEach((s) => {
    const d = DROPOFFS.find((x) => x.title === s.name),
      p = pin(s.name);
    assert.ok(d && p, s.name);
    assert.ok(milesBetween(d, p) < 0.05, s.name + " has two different pins");
    assert.equal(d.borough, s.borough);
  });
  SITES.forEach((s) => {
    assert.ok(pin(s.name), s.name);
    s.dropoffs?.forEach((to) =>
      assert.ok(
        RECEIVING_SITES.some((r) => r.name === to),
        to,
      ),
    );
  });
});
test("ICNA's saved name still finds it, but is shown as a food bank", () => {
  const saved = "Community Fridge – Brighton Beach (ICNA Relief)";
  assert.equal(
    stockedFridges([row("2026-12-01", 10, saved)])[0].place.title,
    "ICNA Relief Food Bank",
  );
  assert.equal(siteLabel(saved), "Food Bank – Brighton Beach (ICNA Relief)");
  assert.equal(siteLabel(FLATBUSH), FLATBUSH);
});

test("map lines survive being stored", () => {
  const line: [number, number][] = [
    [40.6328, -73.9524],
    [40.64859, -73.96501],
    [40.6, -74.00001],
  ];
  assert.deepEqual(decodeLine(encodeLine(line)), line);
});
test("every school with a fridge has directions that start and end in the right place", () => {
  SITES.filter((s) => s.status === "active" && s.dropoffs?.length).forEach((school) => {
    const file: SchoolPlans = JSON.parse(
      readFileSync(`lib/data/transit/${schoolSlug(school.name)}.json`, "utf8"),
    );
    assert.equal(file.school, school.name);
    DROPOFFS.forEach((d) => {
      const what = school.name + " to " + d.title,
        plans = file.to[d.slug];
      assert.ok(plans?.length, "No directions from " + what);
      plans.forEach((p) => {
        const path = p.legs.flatMap((l) => (l.kind === "change" ? [] : decodeLine(l.line)));
        const at = ([lat, lon]: [number, number]) => ({ lat, lon });
        assert.ok(milesBetween(at(path[0]), pin(school.name)!) < 0.15, "Bad start: " + what);
        assert.ok(milesBetween(at(path[path.length - 1]), d) < 0.1, "Bad end: " + what);
        for (let i = 1, k = 0; i < p.legs.length; i++) {
          // Each leg picks up where the last one left off.
          const a = p.legs[i - 1],
            b = p.legs[i];
          if (a.kind === "change" || b.kind === "change") continue;
          const end = decodeLine(a.line).pop()!,
            start = decodeLine(b.line)[0];
          k = milesBetween(at(end), at(start));
          assert.ok(k < 0.25, `A gap of ${k.toFixed(2)} mi in ${what}`);
        }
        p.legs.forEach((l) => {
          if (l.kind !== "ride") return;
          // The drawn route runs from the first stop to the last one.
          const line = decodeLine(l.line),
            calls = decodeLine(l.calls);
          assert.ok(milesBetween(at(line[0]), at(calls[0])) < 0.08, "Route start: " + what);
          assert.ok(milesBetween(at(line.pop()!), at(calls.pop()!)) < 0.08, "Route end: " + what);
        });
        const moving = p.legs.reduce((t, l) => t + l.mins, 0);
        assert.ok(p.mins >= moving && p.mins <= moving + 46, "Odd total: " + what);
      });
    });
  });
});
