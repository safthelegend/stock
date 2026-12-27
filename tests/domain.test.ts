import assert from "node:assert/strict";
import test from "node:test";
import {
  lastPassed,
  latestDelivery,
  nextGoal,
  verifiedTotal,
  wellFormed,
} from "../components/log/logData";
import { model } from "../components/log/trendModel";
import type { PaletteItem } from "../lib/data/palette";
import { classOf, lerpCount, partners, TL } from "../lib/map/model";
import { newBoxId, photoCount, photoDocId, publicEntry } from "../lib/portal/deliveries";
import { totalsOf } from "../lib/publicLog";
import { searchPalette } from "../lib/stb/palette";
import { chartModel, clean, summary } from "../lib/stb/tempchart";

const accepted = {
  id: "one",
  date: "2026-12-01",
  weightLbs: 12.5,
  foods: 2,
  status: "accepted" as const,
};
const pending = { ...accepted, id: "two", weightLbs: 100, status: "pending" as const };

test("pending deliveries never count toward verified totals or trend", () => {
  assert.equal(verifiedTotal([accepted, pending]), 12.5);
  const trend = model([accepted, pending], 0);
  assert.equal(trend?.total, 12.5);
  assert.equal(trend?.count, 1);
});
test("trend groups deliveries on the same day and sorts their dates", () => {
  const trend = model(
    [{ ...accepted, date: "2026-12-02", weightLbs: 5 }, accepted, { ...accepted, id: "three" }],
    0,
  )!;
  assert.deepEqual(
    trend.pts.map((p) => p.v),
    [0, 25, 30],
  );
});
test("next milestone is strictly greater than the total", () => {
  for (const total of [0, 49, 50, 1000, 10000, 25000, 1000000]) {
    assert.ok(nextGoal(total) > total);
    assert.ok(lastPassed(total) === null || lastPassed(total)! <= total);
  }
});
test("milestones go up by 1,000 lbs once the first 500 are passed", () => {
  assert.deepEqual(
    [0, 499, 500, 999.9, 1000, 3632, 10000].map(nextGoal),
    [50, 500, 1000, 1000, 2000, 4000, 11000],
  );
  assert.deepEqual([49, 500, 1000, 3632].map(lastPassed), [null, 500, 1000, 3000]);
});
test("malformed public rows cannot poison totals or chart dates", () => {
  const rows = [
    accepted,
    { ...accepted, weightLbs: Infinity },
    { ...accepted, weightLbs: NaN },
    { ...accepted, date: "2026-02-31" },
    { ...accepted, weightLbs: -1 },
  ];
  assert.deepEqual(wellFormed(rows), [accepted]);
});
test("rejected deliveries do not produce public entries", () => {
  assert.equal(publicEntry({ ...accepted, status: "rejected" }), null);
});
test("public entries omit private notes, member identities, and unpublished temperatures", () => {
  const delivery = {
    ...accepted,
    memberUid: "private",
    memberEmail: "private@example.test",
    notes: "private",
    items: [{ name: "Milk", qty: "2" }],
    temps: [{ t: 1, c: 4 }],
    tempsPublic: false,
  };
  const entry = publicEntry(delivery)!;
  assert.deepEqual(Object.keys(entry).sort(), ["date", "foods", "status", "weightLbs"]);
  assert.deepEqual(publicEntry({ ...delivery, tempsPublic: true })?.temps, delivery.temps);
});
test("legacy public schema fallback remains available", () => {
  const entry = publicEntry(
    {
      ...accepted,
      fromSchool: "Stuyvesant High School",
      toSite: "Fridge",
      temps: [{ t: 1, c: 4 }],
      tempsPublic: true,
    },
    false,
  )!;
  assert.deepEqual(Object.keys(entry).sort(), ["date", "foods", "status", "weightLbs"]);
});
test("multi-photo document IDs retain the existing database convention", () => {
  assert.equal(photoDocId("abc", 0), "abc");
  assert.equal(photoDocId("abc", 1), "abc_2");
  assert.equal(photoDocId("abc", 3), "abc_4");
  assert.equal(photoCount({ hasPhoto: true }), 1);
  assert.equal(photoCount({ hasPhoto: true, photoCount: 4 }), 4);
});
test("new box IDs contain six unambiguous characters", () => {
  for (let i = 0; i < 100; i++) assert.match(newBoxId(), /^STB-[0-9A-HJKMNP-TV-Z]{6}$/);
});
test("temperature cleanup rejects bad readings and preserves chronological order", () => {
  assert.deepEqual(clean([{ t: 2, c: 5 }, null, { t: NaN, c: 3 }, { t: 1, c: 4 }]), [
    { t: 1, c: 4 },
    { t: 2, c: 5 },
  ]);
  assert.equal(
    summary([
      { t: 1, c: 5 },
      { t: 2, c: 6 },
    ])?.over,
    1,
  );
  assert.equal(summary([]), null);
});
test("temperature chart geometry is valid at phone and desktop sizes", () => {
  for (const width of [240, 390, 900]) {
    const chart = chartModel(
      [
        { t: 1000, c: 4 },
        { t: 2000, c: 6 },
      ],
      width,
    )!;
    assert.ok(!/NaN|Infinity/.test(chart.path));
    assert.equal(chart.dots.length, 2);
  }
});
test("palette search supports keywords and preserves empty-query order", () => {
  const items: PaletteItem[] = [
    { kind: "page", label: "Our team", href: "/team", keywords: "volunteers" },
    { kind: "page", label: "Tracking", href: "/tracking" },
  ];
  assert.deepEqual(
    searchPalette(items, "").map((r) => r.it),
    items,
  );
  assert.equal(searchPalette(items, "volunteer")[0].it.href, "/team");
  assert.equal(searchPalette(items, "zzzz").length, 0);
});
test("map no-data and category boundaries match the legend", () => {
  assert.deepEqual([null, 0, 9, 10, 39, 40].map(classOf), [-1, 0, 0, 1, 3, 4]);
  assert.equal(lerpCount(-1, 0, 100, 5, 10), 5);
  assert.equal(lerpCount(101, 0, 100, 5, 10), 10);
});
test("the map separates current partners from the hypothetical projection", () => {
  assert.ok(partners().every((p) => p.status === "active"));
  assert.ok(TL.ACT3A > TL.TODAY);
  assert.ok(TL.END > TL.ACT4);
});
test("public totals count accepted, well-formed deliveries and round to a tenth", () => {
  const bad = { ...accepted, date: "soon" };
  assert.deepEqual(
    totalsOf([
      { ...accepted, weightLbs: 0.1 },
      { ...accepted, weightLbs: 0.2 },
    ]),
    {
      lbs: 0.3,
      count: 2,
    },
  );
  assert.deepEqual(totalsOf([{ ...accepted }, { ...pending }, bad]), { lbs: 12.5, count: 1 });
});

test("the latest delivery is the newest verified one, with a photo if that day has one", () => {
  const row = (id: string, date: string, extra = {}) => ({
    id,
    date,
    weightLbs: 10,
    foods: 1,
    status: "accepted" as const,
    ...extra,
  });
  const rows = [
    row("old", "2026-12-20", { photo: true }),
    row("plain", "2026-12-23", { school: "A" }),
    row("photo", "2026-12-23", { school: "B", photo: true }),
    row("waiting", "2026-12-24", { status: "pending" as const }),
  ];
  assert.equal(latestDelivery(rows)?.id, "photo");
  assert.equal(latestDelivery([]), undefined);
});

test("a photo added after a delivery was saved counts as its photo", () => {
  const row = { date: "2026-12-23", weightLbs: 23, foods: 3, status: "accepted" };
  const [added, plain] = wellFormed([
    { ...row, id: "3gXghp7hfnAARnvt07EI" },
    { ...row, id: "constructor" },
  ]);
  assert.equal(added.photo, true);
  assert.equal(plain.photo, undefined);
});
