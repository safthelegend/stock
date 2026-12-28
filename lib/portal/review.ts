import { siteLabel } from "@/lib/data/dropoffs";
import { fmtDate, type Delivery } from "./deliveries";

export interface Person {
  name?: string;
  email?: string;
  createdAt?: { toMillis(): number; toDate?: () => Date };
}
export interface Waiting {
  uid: string;
  name: string;
  email: string;
  createdAt?: Person["createdAt"];
  deliveries: number;
  /** turned away by an admin, who can still change their mind */
  rejected?: boolean;
}
export type RolesState = "loading" | "ok" | "off";

export function waitingMembers(
  deliveries: Delivery[],
  people: Record<string, Person>,
  verified: Set<string>,
  rejected: Set<string>,
  rolesState: RolesState,
): Waiting[] {
  if (rolesState !== "ok") return [];
  const waiting = new Map<string, Waiting>();
  const decided = (uid: string) => verified.has(uid) || rejected.has(uid);
  for (const [uid, person] of Object.entries(people)) {
    if (!decided(uid))
      waiting.set(uid, {
        uid,
        name: person.name || "",
        email: person.email || "",
        createdAt: person.createdAt,
        deliveries: 0,
      });
  }
  for (const delivery of deliveries) {
    if (decided(delivery.memberUid)) continue;
    let person = waiting.get(delivery.memberUid);
    if (!person) {
      person = { uid: delivery.memberUid, name: "", email: delivery.memberEmail, deliveries: 0 };
      waiting.set(person.uid, person);
    }
    if (delivery.status !== "rejected") person.deliveries++;
  }
  return [...waiting.values()].sort(
    (a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0),
  );
}

/** Accounts an admin rejected, by name, so a mistake can be put right. */
export function rejectedMembers(
  deliveries: Delivery[],
  people: Record<string, Person>,
  rejected: Set<string>,
): Waiting[] {
  return [...rejected]
    .map((uid) => {
      const own = deliveries.filter((delivery) => delivery.memberUid === uid);
      return {
        uid,
        name: people[uid]?.name || "",
        email: people[uid]?.email || own[0]?.memberEmail || "",
        createdAt: people[uid]?.createdAt,
        deliveries: own.length,
        rejected: true,
      };
    })
    .sort((a, b) => (a.name || a.email).localeCompare(b.name || b.email));
}

/** Where a delivery stands on the public log, in words for the admin. */
export function publicLogState(
  status: Delivery["status"],
  held: boolean,
): { on: boolean; text: string } {
  if (status === "rejected") return { on: false, text: "Not on the public log." };
  if (status === "accepted")
    return { on: true, text: "On the public log, and counted in the site's totals." };
  return held
    ? { on: false, text: "Off the public log until this account is verified." }
    : { on: true, text: "On the public log as waiting. Not counted in the totals yet." };
}

/** Review's search box: every word has to appear somewhere in the delivery. */
export function matchesSearch(delivery: Delivery, memberName: string, search: string): boolean {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const text = [
    delivery.boxId,
    delivery.fromSchool,
    delivery.toSite,
    siteLabel(delivery.toSite),
    delivery.memberEmail,
    memberName,
    delivery.crew,
    delivery.date,
    fmtDate(delivery.date),
    ...(delivery.items || []).map((item) => item.name),
  ]
    .join(" ")
    .toLowerCase();
  return words.every((word) => text.includes(word));
}

/** After a decision, the delivery to show next: the one below, or else the one above. */
export function nextInQueue(ids: string[], id: string): string | null {
  const at = ids.indexOf(id);
  return at < 0 ? null : (ids[at + 1] ?? ids[at - 1] ?? null);
}
