import type * as Firestore from "firebase/firestore";
import { addedPhoto } from "./data/addedPhotos";
import { firestoreRestBase } from "./firebase-config";

const PUBLIC_LOG_URL = firestoreRestBase + "/publicLog";
const TOTALS_URL = firestoreRestBase + "/publicTotals/log";

/* Firestore can refuse plain requests ("429 Quota exceeded") while the SDK
   still reads fine. Anything without a live listener of its own falls back to
   the SDK, and after one refusal goes straight to it. */
let refused = false;

function failed(what: string, status: number): Error {
  if (status === 429) refused = true;
  return new Error(what + " " + status);
}

async function orSdk<T>(
  plain: () => Promise<T>,
  viaSdk: (fs: typeof Firestore, db: Firestore.Firestore) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  let cause: unknown = new Error("plain requests were refused");
  if (!refused) {
    try {
      return await plain();
    } catch (err) {
      if (signal?.aborted) throw err;
      cause = err;
    }
  }
  try {
    const [fs, fb] = await Promise.all([import("firebase/firestore"), import("./firebase")]);
    const result = await viaSdk(fs, fb.getDb());
    if (!signal?.aborted) return result;
  } catch {
    /* report why the plain request failed */
  }
  throw cause;
}

/** A temperature reading: t = time in ms, c = °C. */
export interface TempReading {
  t: number;
  c: number;
}

/** One row of publicLog. Fields are whatever the admin's portal published;
    the common ones are typed, the rest are reachable by key. */
export interface PublicLogRow {
  /** Firestore document id */
  id: string;
  [field: string]: unknown;
}

type FsValue = {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
  nullValue?: null;
  arrayValue?: { values?: FsValue[] };
  mapValue?: { fields?: Record<string, FsValue> };
};

/** Decodes a Firestore REST value (strings, numbers, booleans, lists, maps). */
function decodeValue(f: FsValue | undefined): unknown {
  if (!f) return undefined;
  if ("stringValue" in f) return f.stringValue;
  if ("integerValue" in f) return Number(f.integerValue);
  if ("doubleValue" in f) return f.doubleValue;
  if ("booleanValue" in f) return f.booleanValue;
  if ("arrayValue" in f) return (f.arrayValue!.values || []).map(decodeValue);
  if ("mapValue" in f) {
    const o: Record<string, unknown> = {},
      m = f.mapValue!.fields || {};
    Object.keys(m).forEach((k) => {
      o[k] = decodeValue(m[k]);
    });
    return o;
  }
  return undefined;
}

type FsDocument = { name: string; fields?: Record<string, FsValue> };
function decodeRow(d: FsDocument): PublicLogRow {
  const f = d.fields || {},
    row: PublicLogRow = { id: d.name.split("/").pop() || "" };
  Object.keys(f).forEach((k) => {
    row[k] = decodeValue(f[k]);
  });
  return row;
}

/** Every publicLog row (follows pagination, 300 a page, no HTTP cache). */
async function fetchPublicLog(signal?: AbortSignal): Promise<PublicLogRow[]> {
  const rows: PublicLogRow[] = [];
  let token: string | null = null;
  do {
    const url: string =
      PUBLIC_LOG_URL + "?pageSize=300" + (token ? "&pageToken=" + encodeURIComponent(token) : "");
    const r = await fetch(url, { cache: "no-store", signal });
    if (!r.ok) throw failed("publicLog", r.status);
    const j: {
      documents?: FsDocument[];
      nextPageToken?: string;
    } = await r.json();
    rows.push(...(j.documents || []).map(decodeRow));
    token = j.nextPageToken || null;
  } while (token);
  return rows;
}

/** Every publicLog row, for pages without a live listener. */
export function readPublicLog(signal?: AbortSignal): Promise<PublicLogRow[]> {
  return orSdk(
    () => fetchPublicLog(signal),
    async (fs, db) => {
      const snap = await fs.getDocsFromServer(fs.collection(db, "publicLog"));
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    },
    signal,
  );
}

/** How many rows readNewestRows asks for: enough that a few deliveries still
    waiting for review can't hide the newest verified one. */
const NEWEST = 20;

/** The newest publicLog rows by date, so the home page needn't load them all. */
export function readNewestRows(signal?: AbortSignal): Promise<PublicLogRow[]> {
  return orSdk(
    async () => {
      const r = await fetch(firestoreRestBase + ":runQuery", {
        method: "POST",
        cache: "no-store",
        signal,
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: "publicLog" }],
            orderBy: [{ field: { fieldPath: "date" }, direction: "DESCENDING" }],
            limit: NEWEST,
          },
        }),
      });
      if (!r.ok) throw failed("publicLog query", r.status);
      const found: { document?: FsDocument }[] = await r.json();
      return found.flatMap((f) => (f.document ? [decodeRow(f.document)] : []));
    },
    async (fs, db) => {
      const snap = await fs.getDocsFromServer(
        fs.query(fs.collection(db, "publicLog"), fs.orderBy("date", "desc"), fs.limit(NEWEST)),
      );
      return snap.docs.map((d) => ({ ...d.data(), id: d.id }));
    },
    signal,
  );
}

interface Watcher<T> {
  /** The value, on the first load and again on each change. `live` is false
      when it came from the one-off request, so won't update by itself. */
  onValue: (value: T, live: boolean) => void;
  /** The live connection isn't available. A value already shown still stands. */
  onLost: () => void;
}

/** How long the live connection gets before a plain request stands in for it. */
const LIVE_WAIT_MS = 3000;

/** A public value kept live. Each document loaded counts against Firestore's
    daily quota, so this loads it once: from the live listener, with one plain
    request only if the listener fails or is slow. Returns a stop function. */
function watchLive<T>(
  listen: (
    fs: typeof Firestore,
    db: Firestore.Firestore,
    next: (value: T) => void,
    fail: (err: unknown) => void,
  ) => () => void,
  plain: (signal: AbortSignal) => Promise<T>,
  { onValue, onLost }: Watcher<T>,
): () => void {
  const ac = new AbortController();
  let stopped = false,
    live = false,
    lost = false,
    asked = false,
    unsub: (() => void) | null = null;

  const standIn = () => {
    if (stopped || live || asked) return;
    asked = true;
    clearTimeout(slow);
    plain(ac.signal)
      .then((value) => {
        if (!stopped && !live) onValue(value, false);
      })
      .catch((err) => {
        if (stopped || live) return;
        console.warn("Public log, plain request:", err?.message || err);
        onLost();
      });
  };
  const lose = (err: unknown) => {
    if (stopped || lost) return;
    lost = true;
    console.warn("Public log, live connection:", err);
    if (live) onLost();
    else standIn();
  };
  const slow = setTimeout(standIn, LIVE_WAIT_MS);

  Promise.all([import("firebase/firestore"), import("./firebase")])
    .then(([fs, fb]) => {
      if (stopped) return;
      unsub = listen(
        fs,
        fb.getDb(),
        (value) => {
          if (stopped) return;
          live = true;
          clearTimeout(slow);
          ac.abort();
          onValue(value, true);
        },
        lose,
      );
    })
    .catch(lose);

  return () => {
    stopped = true;
    clearTimeout(slow);
    ac.abort();
    unsub?.();
  };
}

/** Every publicLog row, kept live (see watchLive). */
export function watchPublicLog(watcher: Watcher<PublicLogRow[]>): () => void {
  return watchLive(
    (fs, db, next, fail) =>
      fs.onSnapshot(
        fs.collection(db, "publicLog"),
        (snap) => {
          // Offline, the SDK first reports an empty copy from its own cache.
          if (snap.metadata.fromCache && snap.empty) return;
          next(snap.docs.map((d) => ({ ...d.data(), id: d.id })));
        },
        fail,
      ),
    fetchPublicLog,
    watcher,
  );
}

/* ---------- the totals ----------
   publicTotals/log holds the two numbers the home and tracking pages show, so
   they load one document instead of every delivery. Admins' portals keep it in
   step (lib/portal/publicLogSync.ts). Where it doesn't exist yet, the totals
   are added up from the whole log. */

/** Verified deliveries: how many, and their pounds together. */
export interface PublicTotals {
  lbs: number;
  count: number;
}

/** The totals of some publicLog rows. Only accepted deliveries count. */
export function totalsOf(rows: Record<string, unknown>[]): PublicTotals {
  const ok = rows.filter(
    (r) =>
      r.status === "accepted" &&
      typeof r.date === "string" &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
      typeof r.weightLbs === "number" &&
      typeof r.foods === "number",
  );
  return {
    lbs: Math.round(ok.reduce((t, r) => t + (r.weightLbs as number), 0) * 10) / 10,
    count: ok.length,
  };
}

function asTotals(d: Record<string, unknown> | undefined): PublicTotals | null {
  return d && typeof d.lbs === "number" && typeof d.count === "number"
    ? { lbs: d.lbs, count: d.count }
    : null;
}

/** The totals document, or null if there isn't one (or it isn't public yet). */
async function fetchTotals(signal?: AbortSignal): Promise<PublicTotals | null> {
  const r = await fetch(TOTALS_URL, { cache: "no-store", signal });
  if (r.status === 404 || r.status === 403) return null;
  if (!r.ok) throw failed("publicTotals", r.status);
  const j: { fields?: Record<string, FsValue> } = await r.json();
  return asTotals({ lbs: decodeValue(j.fields?.lbs), count: decodeValue(j.fields?.count) });
}

/** The totals, kept live. */
export function watchPublicTotals({ onValue, onLost }: Watcher<PublicTotals>): () => void {
  let stopLog: (() => void) | null = null;
  const stopTotals = watchLive<PublicTotals | null>(
    (fs, db, next, fail) =>
      fs.onSnapshot(
        fs.doc(db, "publicTotals", "log"),
        { includeMetadataChanges: true }, // so "not there" is reported once the server says so
        (snap) => {
          if (snap.metadata.fromCache && !snap.exists()) return;
          next(asTotals(snap.data()));
        },
        fail,
      ),
    fetchTotals,
    {
      onValue: (totals, live) => {
        if (totals) onValue(totals, live);
        else {
          stopTotals();
          stopLog = watchPublicLog({ onValue: (rows, l) => onValue(totalsOf(rows), l), onLost });
        }
      },
      onLost,
    },
  );
  return () => {
    stopTotals();
    stopLog?.();
  };
}

/** The totals, once, for pages without a live listener. */
export async function readPublicTotals(signal?: AbortSignal): Promise<PublicTotals> {
  const totals = await orSdk(
    () => fetchTotals(signal),
    async (fs, db) =>
      asTotals((await fs.getDocFromServer(fs.doc(db, "publicTotals", "log"))).data()),
    signal,
  );
  return totals || totalsOf(await readPublicLog(signal));
}

async function plainPhoto(id: string, signal?: AbortSignal): Promise<string | null> {
  const url = PUBLIC_LOG_URL.replace(/publicLog$/, "publicPhotos") + "/" + encodeURIComponent(id);
  const r = await fetch(url, { signal });
  if (r.status === 404) return null;
  if (!r.ok) throw failed("publicPhotos", r.status);
  const j: { fields?: { dataUrl?: { stringValue?: string } } } = await r.json();
  return (j.fields && j.fields.dataUrl && j.fields.dataUrl.stringValue) || null;
}

/** A delivery's public photo: publicPhotos/{id} as a data URL, the address of
    one added later (lib/data/addedPhotos.ts), or null. */
export function fetchPublicPhoto(id: string, signal?: AbortSignal): Promise<string | null> {
  const added = addedPhoto(id);
  if (added) return Promise.resolve(added);
  return orSdk(
    () => plainPhoto(id, signal),
    async (fs, db) => {
      const photo = await fs.getDocFromServer(fs.doc(db, "publicPhotos", id));
      return (photo.data()?.dataUrl as string | undefined) || null;
    },
    signal,
  );
}
