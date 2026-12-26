import type { Delivery } from "@/lib/portal/deliveries";
import { matchesSearch, nextInQueue, publicLogState } from "@/lib/portal/review";
import assert from "node:assert/strict";
import test from "node:test";

const delivery: Delivery = {
  id: "a",
  memberUid: "m",
  memberEmail: "priya@example.test",
  date: "2026-12-07",
  boxId: "STB-7K3Q9M",
  fromSchool: "Midwood High School",
  toSite: "Community Fridge – Flatbush",
  weightLbs: 12,
  items: [{ name: "Milk cartons", qty: "" }],
  status: "pending",
};

test("review search matches every word across fields, in any order", () => {
  for (const search of ["", "7k3q", "flatbush midwood", "milk", "Dec 7", "2026-12", "priya k"])
    assert.equal(matchesSearch(delivery, "Priya K", search), true, search);
  assert.equal(matchesSearch(delivery, "Priya K", "midwood bushwick"), false);
});

test("a decision moves on to the delivery below, or the one above at the end", () => {
  assert.equal(nextInQueue(["a", "b", "c"], "a"), "b");
  assert.equal(nextInQueue(["a", "b", "c"], "c"), "b");
  assert.equal(nextInQueue(["a"], "a"), null);
  assert.equal(nextInQueue(["a"], "gone"), null);
});

test("the public log line follows the status and the account", () => {
  assert.equal(publicLogState("pending", false).on, true);
  assert.equal(publicLogState("pending", true).on, false);
  assert.equal(publicLogState("accepted", true).on, true);
  assert.equal(publicLogState("rejected", false).on, false);
});
