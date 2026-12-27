import assert from "node:assert/strict";
import test from "node:test";
import { remindersFor, roundAt } from "../lib/portal/reminders";
import {
  calendarFile,
  clock,
  datesBetween,
  MAX_DAYS,
  readSchoolFile,
  school,
  spotsLeft,
  type Haul,
} from "../lib/portal/schools";

test("repeating days land only on the chosen weekdays, ends included", () => {
  assert.deepEqual(datesBetween("2027-01-04", "2027-01-15", [3, 5]), [
    "2027-01-06",
    "2027-01-08",
    "2027-01-13",
    "2027-01-15",
  ]);
  assert.deepEqual(datesBetween("2027-01-15", "2027-01-04", [1]), []);
  // Across the clock change on Mar 14, 2027.
  assert.deepEqual(datesBetween("2027-03-12", "2027-03-15", [1, 5]), ["2027-03-12", "2027-03-15"]);
  assert.ok(datesBetween("2027-01-01", "2027-12-31", [1, 2, 3, 4, 5]).length > MAX_DAYS);
});

test("times read the way people say them", () => {
  assert.deepEqual(["15:30", "00:05", "12:00", ""].map(clock), [
    "3:30 PM",
    "12:05 AM",
    "12:00 PM",
    "",
  ]);
});

test("a school file is cleaned, and a bad one is refused", () => {
  const [row] = readSchoolFile(
    JSON.stringify({
      schools: [
        {
          id: "stuy",
          name: " Stuy ",
          places: [{ name: "Fridge", confirmed: "sure" }, {}],
          staff: [{ role: "Principal" }],
        },
      ],
    }),
  );
  assert.equal(row.school.name, "Stuy");
  assert.equal(row.school.places.length, 1);
  assert.equal(row.school.places[0].confirmed, "Need to ask");
  assert.equal(row.staff[0].role, "Principal");
  assert.throws(() => readSchoolFile("{}"));
  assert.throws(() => readSchoolFile('{"schools":[{"id":"../x"}]}'));
  assert.throws(() => readSchoolFile('{"schools":[{"id":"a"},{"id":"a"}]}'));
  assert.equal(school("x", {}).order, 999);
});

test("spots left never goes below zero", () => {
  const day = { need: 1, people: { a: "A", b: "B" } } as unknown as Haul;
  assert.equal(spotsLeft(day), 0);
});

const trip: Haul = {
  id: "h",
  school: "stuy",
  date: "2027-01-04",
  time: "15:45",
  place: "Fridge, LES",
  need: 2,
  people: { a: "Ana", b: "Ben" },
  backups: { c: "Cy" },
  notes: "",
  createdBy: "lead",
};

test("the calendar file alerts at 7 the evening before and 7 that morning", () => {
  const file = calendarFile(trip, "Stuy", "", new Date("2026-12-27T02:00:00.123Z"));
  assert.match(file, /DTSTART:20270104T154500\r\n/);
  assert.match(file, /DTSTAMP:20261227T020000Z/);
  assert.match(file, /SUMMARY:Stuy haul to Fridge\\, LES/);
  assert.deepEqual(file.match(/PT\d+M/g), ["PT1245M", "PT525M"]);
});

test("reminders go to the right people for the round", () => {
  const to = (h: Haul, round: "morning" | "evening") =>
    remindersFor(h, "Stuy", round).map((r) => r.uid);
  assert.deepEqual(to(trip, "morning"), ["a", "b", "c"]);
  assert.deepEqual(to(trip, "evening"), []);
  const short = { ...trip, people: { a: "Ana" } };
  assert.deepEqual(to(short, "evening"), ["c"]);
  assert.deepEqual(to({ ...short, backups: {} }, "evening"), ["lead"]);
  assert.match(remindersFor(short, "Stuy", "morning")[1].subject, /needs you today/);
  assert.match(remindersFor(trip, "Stuy", "morning")[0].text, /going with Ben\./);
});

test("the round follows New York's clock in winter and summer", () => {
  const at = (iso: string) => roundAt(new Date(iso));
  assert.deepEqual(at("2027-01-04T11:20:00Z"), { round: "morning", date: "2027-01-04" });
  assert.equal(at("2027-01-04T10:20:00Z"), null);
  assert.deepEqual(at("2027-06-01T10:20:00Z"), { round: "morning", date: "2027-06-01" });
  assert.deepEqual(at("2027-01-04T00:20:00Z"), { round: "evening", date: "2027-01-04" });
  assert.deepEqual(at("2027-05-31T23:20:00Z"), { round: "evening", date: "2027-06-01" });
  assert.equal(at("2027-01-03T23:20:00Z"), null);
});
