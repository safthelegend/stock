import type { KitArtKey } from "@/lib/data/kitArt";
import type { PaletteItem } from "@/lib/data/palette";
import type { IconName } from "@/lib/stb/icons";

/* Content of the Getting Started page (/getting-started). */

/** A run of text; "unverified" runs are marked as planned / not yet true. */
export type Run = string | { unverified: string };

export interface GsStep {
  num: string;
  title: string;
  body: string;
  /** the text shown when the row is opened */
  detail: Run[];
  icon: IconName;
}

export const GS_STEPS: GsStep[] = [
  {
    num: "01",
    title: "See what's left after lunch",
    body: "Sealed items only, nothing served or opened: the same standard as every other Stock The Block box.",
    detail: [
      "Go around at the end of a lunch period and see what's left: unopened milk, sealed snack packs, whole fruit nobody picked up. If nothing is left in usable form, there is nothing yet to build a route around.",
    ],
    icon: "package",
  },
  {
    num: "02",
    title: "Find a receiving partner",
    body: "A food pantry or food bank in your borough, within walking distance.",
    detail: [
      "Same-afternoon delivery only works on foot, inside one borough, so look for a pantry a student team can walk to and still make their bus. There is no cross-borough transport.",
    ],
    icon: "handshake",
  },
  {
    num: "03",
    title: "Get a temperature logger",
    body: "Most schools won't build this themselves. The intent is that they coordinate with a shared fleet and an existing route.",
    detail: [
      {
        unverified:
          "The fleet is designed around roughly three shared logger units rotating across routes, not one per box, with runs that go out without a unit checked against a thermal model built from logged runs on that route.",
      },
      " ",
      { unverified: "That model does not exist yet; there are no logged runs to build it from." },
      " If you are joining an existing route, ask about borrowing fleet time before building your own.",
    ],
    icon: "cpu",
  },
  {
    num: "04",
    title: "Recruit a small student team",
    body: "Two or three students who can commit to walking the route on a fixed day, every time it's scheduled.",
    detail: [
      "Routes are walked in pairs and take under thirty minutes. The team needs to be reliable, not large. One missed pickup teaches a partner site not to count on you.",
    ],
    icon: "users",
  },
  {
    num: "05",
    title: "Start logging on Track the Box",
    body: "Every delivery posts in real time: date, origin, destination, pounds. That log is what makes the rest of this checkable.",
    detail: [
      "Entries post within minutes of drop-off and are never edited; corrections append as new lines. There is no separate reporting step: logging the delivery is the delivery. ",
      { unverified: "Track the Box, the public log, is planned and not yet published." },
    ],
    icon: "clipboard-check",
  },
];

export interface KitItem {
  key: KitArtKey;
  /** the cover tag and the "What you'll need" name */
  name: string;
  /** "What you'll need" text */
  need: string;
  /** cover placement (--x, --y, --w, --r) */
  pos: { x: number; y: number; w: number; r: string };
}

export const GS_KIT: KitItem[] = [
  {
    key: "people",
    name: "People",
    need: "Two or three students on the same slot every week, not whoever is free that day.",
    pos: { x: 13, y: 46, w: 21, r: "-8deg" },
  },
  {
    key: "route",
    name: "A route",
    need: "Under thirty minutes out and back, inside your own borough, so the team still makes their bus.",
    pos: { x: 21, y: 11, w: 22, r: "-6deg" },
  },
  {
    key: "site",
    name: "A partner site",
    need: "A food pantry or food bank within that walk, with capacity for same-day perishable food.",
    pos: { x: 80, y: 9, w: 21, r: "4deg" },
  },
  {
    key: "logger",
    name: "The logger",
    need: "Borrowed time on an existing fleet, or the firmware repo if you're building your own.",
    pos: { x: 87, y: 46, w: 21, r: "7deg" },
  },
];

/** The firmware readme download (a data: URL, as on the old page). */
export const FIRMWARE_README_URL =
  "data:text/markdown;charset=utf-8;base64,IyBTdG9jayBUaGUgQmxvY2s6IExvZ2dlciBGaXJtd2FyZSAoT3ZlcnZpZXcpCgpUaGlzIGRvY3VtZW50IGRlc2NyaWJlcyB0aGUgbG9nZ2VyIHVuaXQncyBzdGF0ZSBtYWNoaW5lIGFyY2hpdGVjdHVyZSBhdAp0aGUgbGV2ZWwgYWxyZWFkeSBlc3RhYmxpc2hlZCB1bmRlciAidGhlIGluc3RydW1lbnRzIiBvbiB0aGUgc2l0ZS4gSXQgaXMgYQpkZXNjcmlwdGlvbiBvZiBpbnRlbmRlZCBiZWhhdmlvciwgbm90IHNvdXJjZSBjb2RlLiBUaGUgYWN0dWFsIGZpcm13YXJlCnNvdXJjZSBsaXZlcyBpbiB0aGUgc3R1ZGVudCBidWlsZCB0ZWFtJ3Mgb3duIHJlcG9zaXRvcnkuCgpbTGluayB0byBmaXJtd2FyZSByZXBvOiBpbnNlcnQgb25jZSBjcmVhdGVkXQoKIyMgSGFyZHdhcmUgKGFzIGRlc2NyaWJlZCB1bmRlciAidGhlIGluc3RydW1lbnRzIikKCi0gRVNQMzItQzMgU3VwZXJNaW5pIGJvYXJkCi0gRFMxOEIyMCB0ZW1wZXJhdHVyZSBwcm9iZQotIFRQNDA1NiBjaGFyZ2UgbW9kdWxlCi0gTGlQbyBjZWxsCi0gUHJpbnRlZCBlbmNsb3N1cmUKLSBObyBsb2NhdGlvbiBzZW5zb3IuIFRoZSBsb2cgbWFrZXMgbm8gY2xhaW0gYWJvdXQgd2hlcmUgYSBib3ggd2FzLgoKUExBTk5FRCwgTk9UIFlFVCBJTiBQTEFDRS4gVGhlIGludGVuZGVkIGRlc2lnbiBpcyBhIHNtYWxsIHNoYXJlZCBzZXQgb2YKbG9nZ2VyIHVuaXRzLCBvbiB0aGUgb3JkZXIgb2YgdGhyZWUsIHJvdGF0aW5nIGFjcm9zcyByb3V0ZXMgcmF0aGVyIHRoYW4Kb25lIHBlcm1hbmVudGx5IGFzc2lnbmVkIHBlciBib3gsIHdpdGggYSBydW4gdGhhdCBnb2VzIG91dCB3aXRob3V0IGFuCmF2YWlsYWJsZSB1bml0IHZhbGlkYXRlZCBhZ2FpbnN0IGEgdGhlcm1hbCBtb2RlbCBidWlsdCBmcm9tIGxvZ2dlZCBydW5zCm9uIHRoZSBzYW1lIHJvdXRlIChzZWUgInRoZSBpbnN0cnVtZW50cyIgb24gdGhlIHNpdGUpLiBOZWl0aGVyIHRoZSBmbGVldApub3IgdGhhdCBtb2RlbCBleGlzdHMgeWV0OiB0aGVyZSBhcmUgbm8gbG9nZ2VkIHJ1bnMgdG8gYnVpbGQgYSBtb2RlbApmcm9tLiBVbnRpbCB0aGVyZSBhcmUsIGEgcnVuIHdpdGhvdXQgYSB1bml0IGhhcyBubyB0ZW1wZXJhdHVyZSByZWNvcmQsCmFuZCB0aGUgbWFuaWZlc3QgbGluZSBzYXlzIGV4YWN0bHkgdGhhdCByYXRoZXIgdGhhbiBpbXBseWluZyBvbmUuCgojIyBTdGF0ZSBtYWNoaW5lCgoqKkJPT1QqKjogUG93ZXItb24gLyByZXNldC4gUnVucyBhIHNlbGYtY2hlY2ssIHRoZW4gbW92ZXMgdG8gSURMRS4KCioqSURMRSoqOiBQb3dlcmVkIGFuZCByZWFkeSwgbm90IHlldCBhdHRhY2hlZCB0byBhIGJveC4gV2FpdGluZyBmb3IgYQpwYWNrLW91dCBldmVudCB0byBiZWdpbiBsb2dnaW5nLgoKKipBUk1FRCoqOiBBdHRhY2hlZCB0byBhIHBhY2tlZCBib3gsIHdhaXRpbmcgZm9yIHRoZSByb3V0ZSB0byBiZWdpbi4KVGhpcyBpcyB0aGUgInBhY2tlZCwgYWJvdXQgdG8gbGVhdmUgdGhlIGJ1aWxkaW5nIiBzdGF0ZS4KCioqTE9HR0lORyoqOiBBY3RpdmVseSByZWNvcmRpbmcgdGVtcGVyYXR1cmUgcmVhZGluZ3MgYWdhaW5zdCB0aGUKZGFuZ2VyLXpvbmUgdGhyZXNob2xkIChzYWZlIGF0IG9yIGJlbG93IDQxwrBGLCBwZXIgInRoZSBpbnN0cnVtZW50cyIpIGZvciB0aGUKZHVyYXRpb24gb2YgdGhlIHJvdXRlLCBmcm9tIHBhY2stb3V0IHRvIGhhbmQtb2ZmLgoKKipDTE9TRUQqKjogUm91dGUgY29tcGxldGUsIGRlbGl2ZXJ5IGNvbmZpcm1lZCBieSB0aGUgcmVjZWl2aW5nIHNpdGUuClRoZSBsb2cgZm9yIHRoaXMgcnVuIGlzIGZpbmFsaXplZCBhbmQgZG9lcyBub3QgY2hhbmdlIGFmdGVyIHRoaXMgcG9pbnQuCkNvcnJlY3Rpb25zIGFwcGVuZCBhcyBuZXcgbWFuaWZlc3QgbGluZXMgcmF0aGVyIHRoYW4gZWRpdGluZyBoaXN0b3J5LApjb25zaXN0ZW50IHdpdGggaG93IFRyYWNrIHRoZSBCb3ggaGFuZGxlcyB0aGUgcHVibGljIGxvZy4KCioqRkFVTFQqKjogU29tZXRoaW5nIGluIHRoZSBhYm92ZSBmYWlsZWQ6IHByb2JlIGRpc2Nvbm5lY3RlZCwgYmF0dGVyeQpjcml0aWNhbCwgb3IgYSByZWFkaW5nIG91dHNpZGUgYSBwbGF1c2libGUgcmFuZ2UuIEEgRkFVTFQgcnVuIGlzIGZsYWdnZWQKcmF0aGVyIHRoYW4gdHJ1c3RlZC4gVGhlIGludGVuZGVkIGZhbGxiYWNrIGlzIHRoZSByb3V0ZS1sZXZlbCB0aGVybWFsCm1vZGVsIGRlc2NyaWJlZCBhYm92ZTsgdW50aWwgdGhhdCBtb2RlbCBleGlzdHMsIGEgRkFVTFQgcnVuIHNpbXBseSBoYXMKbm8gdXNhYmxlIHRlbXBlcmF0dXJlIHJlY29yZCBhbmQgaXMgZmxhZ2dlZCBhcyBzdWNoLgoKIyMgV2hhdCB0aGlzIGRvY3VtZW50IGlzIG5vdAoKVGhpcyBpcyBub3QgdGhlIGZpcm13YXJlIHNvdXJjZS4gSXQgZGVzY3JpYmVzIHRoZSBpbnRlbmRlZCBzdGF0ZXMgYW5kCnRoZSByZWFzb25pbmcgYmVoaW5kIHRoZW0gc28gYSBuZXcgY29udHJpYnV0b3IgdW5kZXJzdGFuZHMgd2hhdCB0aGUKdW5pdCBpcyBzdXBwb3NlZCB0byBkbyBiZWZvcmUgcmVhZGluZyB0aGUgYWN0dWFsIGNvZGUuIENhbGlicmF0aW9uCmNvbnN0YW50cywgZXhhY3QgdGltaW5nLCBhbmQgdGhlIHJlYWwgLmlubyAvIEMrKyBzb3VyY2UgYXJlIG1haW50YWluZWQKaW4gdGhlIGZpcm13YXJlIHJlcG8gbGlua2VkIGFib3ZlIG9uY2UgaXQgZXhpc3RzLiBEbyBub3QgdHJlYXQgdGhpcwpkb2N1bWVudCBhcyBhdXRob3JpdGF0aXZlIGZvciBpbXBsZW1lbnRhdGlvbiBkZXRhaWxzLgo=";

/** The intake checklist: shown in the card, downloaded and copied as-is. */
export const INTAKE_CHECKLIST =
  "STOCK THE BLOCK: INTAKE WORKFLOW\nFor pantry staff and volunteers, at delivery\n\nWhen a delivery arrives, work through this checklist before signing\noff. Do not close out the manifest line until all four are confirmed.\n\n  1. CONFIRM THE BOX ID\n     Match the box ID on the delivery to the corresponding line on the\n     delivery manifest. If there's no matching line, don't accept the\n     box as a normal delivery. Flag it instead.\n\n  2. CONFIRM THE COLD-CHAIN LOG\n     Check the box's temperature log from the logger unit. The load\n     needs to have stayed at or below 41°F throughout, the same \"in\n     range\" threshold used on the site's cold-chain readout. If any\n     reading is above 41°F, the box is \"danger zone,\" not \"in range.\"\n     Flag it and use your own judgment (and your health department's\n     guidance) before distributing that food.\n\n     If a run arrives with no logger unit, it arrives with no\n     temperature record. The route-model fallback described elsewhere on\n     the site is planned and not yet built, so there is currently\n     nothing to check against. Treat the box as unverified and use your\n     own judgment before distributing it.\n\n  3. CONFIRM THE COUNT / WEIGHT\n     Check that the item count or weight in front of you matches what\n     was logged before the box left the school. Note any discrepancy;\n     don't silently correct the manifest number to match what arrived.\n\n  4. SIGN TO CLOSE OUT THE MANIFEST LINE\n     Once 1–3 are confirmed, sign to close out the line. This is what\n     moves the delivery from \"en route\" to \"received\" on the public\n     log. Corrections after this point append as new lines rather than\n     editing the closed entry, so the record doesn't get quietly changed\n     after the fact.\n\nIf something doesn't check out (box ID doesn't match, temperature log\nshows a danger-zone reading, count is off) don't sign it off as a\nclean delivery. Flag it. The whole point of the public log is that it's\ncheckable; a flagged delivery is more useful than a clean-looking one\nthat wasn't actually clean.";

/** This page's own command palette entries (DEFAULT_PALETTE comes first). */
export const GS_PALETTE: PaletteItem[] = [
  {
    kind: "section",
    label: "The sequence: five things in order",
    href: "#sequence",
    keywords: "steps order checklist",
  },
  {
    kind: "section",
    label: "Pickup cadence",
    href: "#cadence",
    keywords: "weekly daily schedule frequency",
  },
  {
    kind: "section",
    label: "What you'll need",
    href: "#needs",
    keywords: "people route partner logger",
  },
  {
    kind: "section",
    label: "Source documents",
    href: "#documents",
    keywords: "templates documents copy download",
  },
  { kind: "section", label: "Get involved", href: "#join-cta", keywords: "contact signup" },
  {
    kind: "section",
    label: "School sites",
    href: "#sites",
    keywords: "schools delivering partner in talks planned",
  },
  {
    kind: "section",
    label: "Open tech spec",
    href: "#tech-spec",
    keywords: "hardware logger diagram build esp32",
  },
];
