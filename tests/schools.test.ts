import assert from "node:assert/strict";
import test from "node:test";
import {
  clock,
  datesBetween,
  MAX_DAYS,
  readSchoolFile,
  school,
  spotsLeft,
  type DropDay,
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
  const day = { need: 1, people: { a: "A", b: "B" } } as unknown as DropDay;
  assert.equal(spotsLeft(day), 0);
});
