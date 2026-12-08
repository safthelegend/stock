import type { Delivery } from "./deliveries";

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
