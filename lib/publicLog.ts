/* ============================================================================
   Public delivery log over plain HTTPS (site.js fetchPublicLog /
   fetchPublicPhoto). No SDK, no sign-in: publicLog is public to read
   (firestore.rules). Pages show these numbers first, then (optionally) a
   Firestore listener from lib/firebase.ts keeps them live.
   ============================================================================ */
export const PUBLIC_LOG_URL =
  "https://firestore.googleapis.com/v1/projects/stock-the-block/databases/(default)/documents/publicLog";

/** A temperature reading: t = time in ms, c = °C. */
export interface TempReading { t: number; c: number }

/** One row of publicLog. Fields are whatever the admin's portal published;
    the common ones are typed, the rest are reachable by key. */
export interface PublicLogRow {
  /** Firestore document id */
  id: string;
  [field: string]: unknown;
}

type FsValue = {
  stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean;
  timestampValue?: string; nullValue?: null;
  arrayValue?: { values?: FsValue[] }; mapValue?: { fields?: Record<string, FsValue> };
};

/** Decodes a Firestore REST value (strings, numbers, booleans, lists, maps). */
export function decodeValue(f: FsValue | undefined): unknown {
  if (!f) return undefined;
  if ("stringValue" in f) return f.stringValue;
  if ("integerValue" in f) return Number(f.integerValue);
  if ("doubleValue" in f) return f.doubleValue;
  if ("booleanValue" in f) return f.booleanValue;
  if ("arrayValue" in f) return (f.arrayValue!.values || []).map(decodeValue);
  if ("mapValue" in f) {
    const o: Record<string, unknown> = {}, m = f.mapValue!.fields || {};
    Object.keys(m).forEach((k) => { o[k] = decodeValue(m[k]); });
    return o;
  }
  return undefined;
}

/** Every publicLog row (follows pagination, 300 a page, no HTTP cache). */
export async function fetchPublicLog(signal?: AbortSignal): Promise<PublicLogRow[]> {
  const rows: PublicLogRow[] = [];
  let token: string | null = null;
  do {
    const url: string = PUBLIC_LOG_URL + "?pageSize=300" + (token ? "&pageToken=" + encodeURIComponent(token) : "");
    const r = await fetch(url, { cache: "no-store", signal });
    if (!r.ok) throw new Error("publicLog " + r.status);
    const j: { documents?: { name: string; fields?: Record<string, FsValue> }[]; nextPageToken?: string } = await r.json();
    (j.documents || []).forEach((d) => {
      const f = d.fields || {}, row: PublicLogRow = { id: d.name.split("/").pop() || "" };
      Object.keys(f).forEach((k) => { row[k] = decodeValue(f[k]); });
      rows.push(row);
    });
    token = j.nextPageToken || null;
  } while (token);
  return rows;
}

/** A delivery's public photo (publicPhotos/{id}) as a data URL, or null. */
export async function fetchPublicPhoto(id: string, signal?: AbortSignal): Promise<string | null> {
  const url = PUBLIC_LOG_URL.replace(/publicLog$/, "publicPhotos") + "/" + encodeURIComponent(id);
  const r = await fetch(url, { signal });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error("publicPhotos " + r.status);
  const j: { fields?: { dataUrl?: { stringValue?: string } } } = await r.json();
  return (j.fields && j.fields.dataUrl && j.fields.dataUrl.stringValue) || null;
}
