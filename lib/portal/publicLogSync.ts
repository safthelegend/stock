import { totalsOf, type PublicTotals } from "@/lib/publicLog";
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  writeBatch,
  type Firestore,
} from "firebase/firestore";
import {
  errCode,
  photoCount,
  photoDocId,
  publicEntry,
  type Delivery,
  type PublicEntry,
} from "./deliveries";
import type { RolesState } from "./review";

/** What to write for one delivery, all in one batch. */
interface Change {
  id: string;
  /** Its new entry, null to remove it, or undefined to leave it as it is. */
  entry?: PublicEntry | null;
  /** Its public photos from this one up to that one come down. */
  photos: [from: number, to: number];
}

/** Publishes only changed public fields and admin-approved photos. */
export function createPublicLogSync(db: Firestore) {
  const state = {
    all: [] as Delivery[],
    loaded: false,
    pub: null as Record<string, PublicEntry> | null,
    rolesState: "loading" as RolesState,
    verified: new Set<string>(),
    syncing: false,
    syncAgain: false,
    /* What publicTotals/log says now: null if it isn't there, undefined until
       it has loaded (or if the database won't share it), and then it's left
       alone. */
    totals: undefined as PublicTotals | null | undefined,
    alive: true,
  };

  /* ---------- refused writes ----------
     Firestore shows a write locally, then takes it back if the rules refuse
     it. Both reach the portal's listeners, which sync again, so trying a
     refused write again each time would never end. These remember, by delivery
     id, the delivery and roles (see basis) a write was refused for; it's tried
     again only once those change, or on a reload.
     refusedEntry: "extras" means the entry was accepted without its optional
     fields (school, region, site, photos, temperatures), "all" that it wasn't
     accepted at all. */
  const refusedEntry = new Map<string, { basis: string; what: "extras" | "all" }>();
  const refusedPhoto = new Map<string, string>();
  let refusedTotals: string | null = null;

  // Taken before a write is tried: either can change while it's on its way.
  const roles = () => JSON.stringify([state.rolesState, [...state.verified].sort()]);
  const basis = (d: Delivery | undefined, r = roles()) => JSON.stringify(d || null) + r;
  const entryRefusal = (id: string, d: Delivery | undefined) => {
    const r = refusedEntry.get(id);
    return r && r.basis === basis(d) ? r.what : null;
  };

  // How many public photos a public log entry says it has.
  const pubCount = (e: PublicEntry | null | undefined) => (!e || !e.photo ? 0 : e.photos || 1);
  const sameBasics = (a: PublicEntry | undefined, b: PublicEntry) =>
    !!a &&
    a.date === b.date &&
    a.weightLbs === b.weightLbs &&
    a.foods === b.foods &&
    a.status === b.status;
  const sameEntry = (a: PublicEntry | undefined, b: PublicEntry) =>
    !!a &&
    sameBasics(a, b) &&
    (a.region || null) === (b.region || null) &&
    (a.school || null) === (b.school || null) &&
    (a.site || null) === (b.site || null) &&
    pubCount(a) === pubCount(b) &&
    JSON.stringify(a.temps || null) === JSON.stringify(b.temps || null);
  /* Photos: an accepted delivery's photo is copied to publicPhotos (which
       anyone can read) unless an admin turned it off, and its public log
       entry says photo: true. Turning it off, or the delivery leaving
       "accepted", removes the copy. */
  const photoWanted = (d: Delivery) =>
    d.status === "accepted" && !!d.hasPhoto && d.photoPublic !== false;
  const sVerified = (uid: string) => state.rolesState !== "ok" || state.verified.has(uid);

  /* The home page's totals, written after the entries they add up. On its own:
     a refusal here (rules not published yet) mustn't stop the log. */
  async function syncTotals(entries: PublicEntry[]): Promise<void> {
    const had = state.totals,
      now = totalsOf(entries.map((e) => ({ ...e })));
    if (!state.alive || had === undefined) return;
    if (had && had.lbs === now.lbs && had.count === now.count) return;
    const attempt = JSON.stringify(now) + roles();
    if (refusedTotals === attempt) return;
    try {
      await setDoc(doc(db, "publicTotals", "log"), { ...now, updatedAt: serverTimestamp() });
      refusedTotals = null;
    } catch (err) {
      refusedTotals = attempt;
      if (state.alive) state.totals = had;
      console.error("Couldn't update the public totals:", err);
    }
  }

  /** Copies newly public photos, in order, so an entry never says it has a
      photo before the picture is there. One at a time: each is up to about
      900 KB. Returns how many of the delivery's photos are public. */
  async function copyPhotos(d: Delivery, have: number): Promise<number> {
    const tryingFor = basis(d);
    if (refusedPhoto.get(d.id) === tryingFor) return have;
    for (let i = have; i < photoCount(d); i++) {
      try {
        const snap = await getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
        if (!state.alive || !snap.exists()) return i;
        await setDoc(doc(db, "publicPhotos", photoDocId(d.id, i)), {
          dataUrl: snap.data().dataUrl,
        });
      } catch (err) {
        if (errCode(err) === "permission-denied") refusedPhoto.set(d.id, tryingFor);
        console.error("Couldn't publish a delivery photo:", err);
        return i;
      }
    }
    return Math.max(have, photoCount(d));
  }

  async function syncPublicLog(): Promise<void> {
    if (!state.alive || !state.pub || !state.loaded || state.rolesState === "loading") return;
    if (state.syncing) {
      state.syncAgain = true;
      return;
    }
    state.syncing = true;
    try {
      const pub = state.pub,
        rolesNow = roles();
      const byId = new Map(state.all.map((d) => [d.id, d]));
      // What the public log holds, updated as writes are accepted.
      const published = { ...pub };

      /** Writes some changes in one batch. False if it was refused. */
      const write = async (changes: Change[]): Promise<boolean> => {
        try {
          const b = writeBatch(db);
          changes.forEach(({ id, entry, photos: [from, to] }) => {
            const ref = doc(db, "publicLog", id);
            if (entry) b.set(ref, entry);
            else if (entry === null) b.delete(ref);
            for (let i = from; i < to; i++) b.delete(doc(db, "publicPhotos", photoDocId(id, i)));
          });
          await b.commit();
        } catch (err) {
          console.error(
            "Couldn't update the public delivery log (" +
              changes.map((c) => c.id).join(", ") +
              "):",
            err,
          );
          /* Firestore is about to take these back; the next sync may start
             before its listener says so. */
          if (state.alive && state.pub) {
            const back = { ...state.pub };
            changes.forEach(({ id }) => {
              if (published[id]) back[id] = published[id];
              else delete back[id];
            });
            state.pub = back;
          }
          return false;
        }
        changes.forEach(({ id, entry }) => {
          if (entry) published[id] = entry;
          else if (entry === null) delete published[id];
        });
        return true;
      };

      /** After a delivery's change was refused on its own: tries the entry
          without its optional fields, or else leaves it as it was. */
      const fallBack = async ({ id, entry, photos: [, copied] }: Change) => {
        const d = byId.get(id),
          refusedFor = basis(d, rolesNow);
        const basic = entry && d ? publicEntry(d, false) : null;
        if (basic) {
          const same = !!published[id] && sameEntry(published[id], basic);
          if (await write([{ id, entry: same ? undefined : basic, photos: [0, copied] }])) {
            refusedEntry.set(id, { basis: refusedFor, what: "extras" });
            return;
          }
        }
        refusedEntry.set(id, { basis: refusedFor, what: "all" });
        // Photos copied for the refused entry mustn't stay up without it.
        const kept = pubCount(published[id]);
        if (state.alive && kept < copied) await write([{ id, photos: [kept, copied] }]);
      };

      const changes: Change[] = [];
      for (const d of byId.values()) {
        const refused = entryRefusal(d.id, d);
        if (refused === "all") continue;
        /* An unverified account's waiting deliveries stay off until it's
             verified. Accepted ones always stay on. */
        const hidden = d.status === "pending" && !sVerified(d.memberUid);
        const entry = hidden ? null : publicEntry(d, !refused);
        const had = pubCount(pub[d.id]);
        if (!entry) {
          if (pub[d.id]) changes.push({ id: d.id, entry: null, photos: [0, had] });
          continue;
        }
        if (refused) {
          /* Another admin's portal may have got the whole entry accepted, so
             only the basics have to match. */
          if (!sameBasics(pub[d.id], entry)) changes.push({ id: d.id, entry, photos: [0, had] });
          continue;
        }
        const have = photoWanted(d) ? await copyPhotos(d, had) : 0;
        if (!state.alive) return;
        if (have) entry.photo = true;
        if (have > 1) entry.photos = have;
        // Photos no longer wanted come down with their entry's update.
        if (!sameEntry(pub[d.id], entry))
          changes.push({ id: d.id, entry, photos: [have, Math.max(have, had)] });
      }
      Object.keys(pub).forEach((id) => {
        if (!byId.has(id) && !entryRefusal(id, undefined))
          changes.push({ id, entry: null, photos: [0, pubCount(pub[id])] });
      });

      /* Small batches: the rules look up each entry's delivery (and maybe
           its first and last public photo) to check the entry matches it,
           and Firestore allows only 20 such lookups in one batch. Six
           entries is at most 19 (three each, plus the admin's role).
           One refused entry refuses its whole batch, so then each is tried
           by itself. */
      const BATCH = 6;
      for (let i = 0; i < changes.length; i += BATCH) {
        const batch = changes.slice(i, i + BATCH);
        if (!state.alive) return;
        if (await write(batch)) continue;
        for (const change of batch) {
          if (!state.alive) return;
          if (batch.length > 1 && (await write([change]))) continue;
          if (!state.alive) return;
          await fallBack(change);
        }
      }
      await syncTotals(Object.values(published));
    } catch (err) {
      console.error("Couldn't update the public delivery log:", err);
    } finally {
      state.syncing = false;
      if (state.syncAgain) {
        state.syncAgain = false;
        syncPublicLog();
      }
    }
  }

  return {
    state,
    sync: syncPublicLog,
    stop: () => {
      state.alive = false;
    },
  };
}
