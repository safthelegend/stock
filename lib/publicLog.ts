import type * as Firestore from "firebase/firestore";
import { firestoreRestBase } from "./firebase-config";

const PUBLIC_LOG_URL = firestoreRestBase + "/publicLog";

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
      documents?: { name: string; fields?: Record<string, FsValue> }[];
      nextPageToken?: string;
    } = await r.json();
    (j.documents || []).forEach((d) => {
      const f = d.fields || {},
        row: PublicLogRow = { id: d.name.split("/").pop() || "" };
      Object.keys(f).forEach((k) => {
        row[k] = decodeValue(f[k]);
      });
      rows.push(row);
    });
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

interface LogWatcher {
  /** Every row, on the first load and again on each change. `live` is false
      when they came from the one-off request, so won't update by themselves. */
  onRows: (rows: PublicLogRow[], live: boolean) => void;
  /** The live connection isn't available. Rows already shown still stand. */
  onLost: () => void;
}

/** How long the live connection gets before a plain request stands in for it. */
const LIVE_WAIT_MS = 3000;

/** Every publicLog row, kept live. Each row loaded counts against Firestore's
    daily quota, so this reads the log once: from the live listener, with one
    plain request only if the listener fails or is slow. Returns a stop function. */
export function watchPublicLog({ onRows, onLost }: LogWatcher): () => void {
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
    fetchPublicLog(ac.signal)
      .then((rows) => {
        if (!stopped && !live) onRows(rows, false);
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
      unsub = fs.onSnapshot(
        fs.collection(fb.getDb(), "publicLog"),
        (snap) => {
          // Offline, the SDK first reports an empty copy from its own cache.
          if (stopped || (snap.metadata.fromCache && snap.empty)) return;
          live = true;
          clearTimeout(slow);
          ac.abort();
          onRows(
            snap.docs.map((d) => ({ ...d.data(), id: d.id })),
            true,
          );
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

async function plainPhoto(id: string, signal?: AbortSignal): Promise<string | null> {
  const url = PUBLIC_LOG_URL.replace(/publicLog$/, "publicPhotos") + "/" + encodeURIComponent(id);
  const r = await fetch(url, { signal });
  if (r.status === 404) return null;
  if (!r.ok) throw failed("publicPhotos", r.status);
  const j: { fields?: { dataUrl?: { stringValue?: string } } } = await r.json();
  return (j.fields && j.fields.dataUrl && j.fields.dataUrl.stringValue) || null;
}

/** A delivery's public photo (publicPhotos/{id}) as a data URL, or null. */
export function fetchPublicPhoto(id: string, signal?: AbortSignal): Promise<string | null> {
  return orSdk(
    () => plainPhoto(id, signal),
    async (fs, db) => {
      const photo = await fs.getDocFromServer(fs.doc(db, "publicPhotos", id));
      return (photo.data()?.dataUrl as string | undefined) || null;
    },
    signal,
  );
}
