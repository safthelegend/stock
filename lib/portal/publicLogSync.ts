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
    /* The school and region fields need the updated firestore.rules. Until
       they're published, a write with them is refused, so this falls back to
       leaving them out and stops asking for them. Temperatures ride along. */
    withRegion: true,
    /* photosOff stops copying photos if the database refuses (rules not
       published yet). */
    photosOff: false,
    /* What publicTotals/log says now: null if it isn't there, undefined until
       it has loaded (or if the database won't share it), and then it's left
       alone. */
    totals: undefined as PublicTotals | null | undefined,
    alive: true,
  };
  // How many public photos a public log entry says it has.
  const pubCount = (e: PublicEntry | null | undefined) => (!e || !e.photo ? 0 : e.photos || 1);
  const sameEntry = (a: PublicEntry | undefined, b: PublicEntry) =>
    !!a &&
    !!b &&
    a.date === b.date &&
    a.weightLbs === b.weightLbs &&
    a.foods === b.foods &&
    a.status === b.status &&
    (!state.withRegion ||
      ((a.region || null) === (b.region || null) &&
        (a.school || null) === (b.school || null) &&
        (a.site || null) === (b.site || null) &&
        pubCount(a) === pubCount(b) &&
        JSON.stringify(a.temps || null) === JSON.stringify(b.temps || null)));
  /* Photos: an accepted delivery's photo is copied to publicPhotos (which
       anyone can read) unless an admin turned it off, and its public log
       entry says photo: true. Turning it off, or the delivery leaving
       "accepted", removes the copy. */
  const photoWanted = (d: Delivery) =>
    state.withRegion &&
    !state.photosOff &&
    d.status === "accepted" &&
    !!d.hasPhoto &&
    d.photoPublic !== false;
  const sVerified = (uid: string) => state.rolesState !== "ok" || state.verified.has(uid);

  /* The home page's totals, written after the entries they add up. On its own:
     a refusal here (rules not published yet) mustn't stop the log. */
  async function syncTotals(entries: PublicEntry[]): Promise<void> {
    const had = state.totals,
      now = totalsOf(entries.map((e) => ({ ...e })));
    if (!state.alive || had === undefined) return;
    if (had && had.lbs === now.lbs && had.count === now.count) return;
    try {
      await setDoc(doc(db, "publicTotals", "log"), { ...now, updatedAt: serverTimestamp() });
    } catch (err) {
      if (errCode(err) === "permission-denied") state.totals = undefined;
      console.error("Couldn't update the public totals:", err);
    }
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
        all = state.all;
      /* Copy any newly public photos first, in order, so an entry never
           says it has a photo before the picture is there. One at a time:
           each is up to about 900 KB. hasPublic counts, by delivery id, how
           many of its photos are public. */
      const hasPublic: Record<string, number> = {};
      Object.keys(pub).forEach((id) => {
        if (pub[id].photo) hasPublic[id] = pubCount(pub[id]);
      });
      copying: for (const d of all) {
        if (!state.alive) return;
        if (!photoWanted(d)) continue;
        for (let i = hasPublic[d.id] || 0; i < photoCount(d); i++) {
          try {
            const snap = await getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
            if (!state.alive) return;
            if (!snap.exists()) break;
            await setDoc(doc(db, "publicPhotos", photoDocId(d.id, i)), {
              dataUrl: snap.data().dataUrl,
            });
            hasPublic[d.id] = i + 1;
          } catch (err) {
            if (errCode(err) === "permission-denied") {
              state.photosOff = true;
              break copying;
            }
            console.error("Couldn't publish a delivery photo:", err);
            break;
          }
        }
      }

      /* An unverified account's waiting deliveries stay off until it's
           verified. Accepted ones always stay on. */
      const want: Record<string, PublicEntry> = {};
      all.forEach((d) => {
        if (d.status === "pending" && !sVerified(d.memberUid)) return;
        const e = publicEntry(d, state.withRegion);
        if (!e) return;
        const n = photoWanted(d) ? hasPublic[d.id] || 0 : 0;
        if (n) e.photo = true;
        if (n > 1) e.photos = n;
        want[d.id] = e;
      });
      const ops: { id: string; value?: PublicEntry | null; photoGone?: boolean }[] = [];
      Object.keys(want).forEach((id) => {
        if (!sameEntry(pub[id], want[id])) ops.push({ id, value: want[id] });
      });
      Object.keys(pub).forEach((id) => {
        if (!want[id]) ops.push({ id, value: null });
      });
      // Photos no longer wanted come down with their entry's update.
      Object.keys(pub).forEach((id) => {
        for (let i = pubCount(want[id]); i < pubCount(pub[id]); i++)
          ops.push({ id: photoDocId(id, i), photoGone: true });
      });
      /* Small batches: the rules look up each entry's delivery (and maybe
           its first and last public photo) to check the entry matches it,
           and Firestore allows only 20 such lookups in one batch. Six
           entries is at most 19 (three each, plus the admin's role). */
      const BATCH = 6;
      for (let i = 0; i < ops.length; i += BATCH) {
        const b = writeBatch(db);
        ops.slice(i, i + BATCH).forEach((op) => {
          if (op.photoGone) {
            b.delete(doc(db, "publicPhotos", op.id));
            return;
          }
          const ref = doc(db, "publicLog", op.id);
          if (op.value) b.set(ref, op.value);
          else b.delete(ref);
        });
        if (!state.alive) return;
        await b.commit();
      }
      await syncTotals(Object.values(want));
    } catch (err) {
      if (errCode(err) === "permission-denied" && state.withRegion) {
        state.withRegion = false;
        state.syncAgain = true;
      } else console.error("Couldn't update the public delivery log:", err);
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
