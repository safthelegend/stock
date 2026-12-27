/* The portal's Schools tab: what each school's page holds, and the drop-off
   days people sign up for. All of it lives in Firestore (schools, schoolStaff
   and dropDays in firestore.rules) and none of it in this repo, which is
   public: it has people's names, emails and phone numbers. */

export const CONFIRMED = ["They told us", "Listed online", "Need to ask"] as const;
export type Confirmed = (typeof CONFIRMED)[number];

/** A fridge or pantry this school brings food to. */
export interface Place {
  name: string;
  backup: boolean;
  /** "Fridge", "Pantry"... */
  kind: string;
  address: string;
  /** when a box can be dropped off, in words */
  when: string;
  confirmed: Confirmed;
  contact: string;
  email: string;
  phone: string;
  notes: string;
}
export interface Person {
  name: string;
  role: string;
  email: string;
  phone: string;
}
/** schools/{id}. The id is also its logo: /assets/schools/stocky/{id}.png */
export interface School {
  id: string;
  name: string;
  order: number;
  address: string;
  notes: string;
  leads: Person[];
  places: Place[];
}
/** dropDays/{id}: one trip, and who's going. `people` is uid -> name. */
export interface DropDay {
  id: string;
  school: string;
  date: string;
  time: string;
  place: string;
  need: number;
  people: Record<string, string>;
  notes: string;
  createdBy: string;
}

export const MAX_ROWS = 12;
export const MAX_DAYS = 60;

const text = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const list = (v: unknown) =>
  (Array.isArray(v) ? v : [])
    .filter((x): x is Record<string, unknown> => !!x && typeof x === "object")
    .slice(0, MAX_ROWS);

export const person = (v: Record<string, unknown> = {}): Person => ({
  name: text(v.name, 80),
  role: text(v.role, 80),
  email: text(v.email, 120),
  phone: text(v.phone, 40),
});
export const place = (v: Record<string, unknown> = {}): Place => ({
  name: text(v.name, 80),
  backup: v.backup === true,
  kind: text(v.kind, 40),
  address: text(v.address, 160),
  when: text(v.when, 160),
  confirmed: CONFIRMED.find((c) => c === v.confirmed) || "Need to ask",
  contact: text(v.contact, 80),
  email: text(v.email, 120),
  phone: text(v.phone, 40),
  notes: text(v.notes),
});

/** A clean school from whatever was stored, typed or loaded from a file. */
export function school(id: string, v: Record<string, unknown>): School {
  return {
    id,
    name: text(v.name, 80) || id,
    order: typeof v.order === "number" && Number.isFinite(v.order) ? v.order : 999,
    address: text(v.address, 160),
    notes: text(v.notes, 500),
    leads: list(v.leads)
      .map(person)
      .filter((p) => p.name),
    places: list(v.places)
      .map(place)
      .filter((p) => p.name),
  };
}
export const staffOf = (v: unknown): Person[] =>
  list(v)
    .map(person)
    .filter((p) => p.name || p.role);

const SCHOOL_ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export interface SchoolFile {
  school: School;
  staff: Person[];
}
/** The file an admin loads the first time: { schools: [{ id, name, staff, ... }] } */
export function readSchoolFile(json: string): SchoolFile[] {
  const data = JSON.parse(json) as { schools?: unknown };
  const rows = Array.isArray(data?.schools) ? data.schools : [];
  const out = rows.map((r: Record<string, unknown>) => {
    const id = text(r?.id, 40);
    if (!SCHOOL_ID.test(id)) throw new Error("A school in this file has no usable id.");
    return { school: school(id, r), staff: staffOf(r.staff) };
  });
  if (!out.length) throw new Error("There are no schools in this file.");
  if (new Set(out.map((x) => x.school.id)).size !== out.length)
    throw new Error("Two schools in this file have the same id.");
  return out;
}

const iso = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
};
/** Every date from `from` to `to` that falls on one of `weekdays` (0 = Sunday). */
export function datesBetween(from: string, to: string, weekdays: number[]): string[] {
  const out: string[] = [];
  if (!from || !to || to < from) return out;
  const [y, m, d] = from.split("-").map(Number);
  // Noon, so a clock change can't skip or repeat a day.
  for (let i = 0; out.length <= MAX_DAYS && i < 400; i++) {
    const at = new Date(y, m - 1, d + i, 12);
    if (iso(at) > to) break;
    if (weekdays.includes(at.getDay())) out.push(iso(at));
  }
  return out;
}

/** "15:15" -> "3:15 PM" */
export function clock(time: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(time);
  if (!m) return "";
  const h = Number(m[1]);
  return (h % 12 || 12) + ":" + m[2] + (h < 12 ? " AM" : " PM");
}
export const byDay = (a: DropDay, b: DropDay) =>
  a.date.localeCompare(b.date) || a.time.localeCompare(b.time) || a.id.localeCompare(b.id);
export const spotsLeft = (d: DropDay) => Math.max(0, d.need - Object.keys(d.people).length);
