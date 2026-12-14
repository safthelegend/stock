import { SITES, type Borough } from "@/lib/data/sites";
import type { LazyAuth } from "@/lib/firebase-auth";
import type { TempReading } from "@/lib/stb/tempchart";
import type { User } from "firebase/auth";
import type { Firestore, Timestamp } from "firebase/firestore";

export type Role = "member" | "admin" | "sensor" | "rejected" | null;
export type Status = "pending" | "accepted" | "rejected";

/** Signed in and let in: { db, authClient (auth), user, role, verified }. */
export interface PortalContext {
  db: Firestore;
  authClient: LazyAuth;
  user: User;
  role: Role;
  verified: boolean;
}

export interface Item {
  name: string;
  qty: string;
}

/** deliveries/{id} as read (serverTimestamps: "estimate"), plus its id. */
export interface Delivery {
  id: string;
  memberUid: string;
  memberEmail: string;
  date: string;
  boxId?: string;
  fromSchool: string;
  toSite: string;
  weightLbs: number;
  items?: Item[];
  notes?: string;
  crew?: string;
  temps?: TempReading[];
  tempsPublic?: boolean;
  hasPhoto?: boolean;
  photoCount?: number;
  photoPublic?: boolean;
  status: Status;
  reviewNote?: string;
  reviewedBy?: string;
  reviewedAt?: Timestamp;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

/** What the delivery fields read() returns (the editable part of a delivery). */
export interface DeliveryData {
  date: string;
  boxId: string;
  fromSchool: string;
  toSite: string;
  weightLbs: number;
  items: Item[];
  notes: string;
  crew: string;
}

/* A hint for the public pages: while this note exists, their "Sign in"
   button says "Visit Portal" instead (Nav). It's only a hint; the real
   check always happens here, when the portal loads. */

/* ---------- partners ----------
   The only places a delivery can come from or go to. The form offers these
   and nothing else, so every delivery names a partner the same way and the
   totals add up per school and per fridge.

   Schools come from SITES (lib/data/sites), the same list the map uses:
   only the ones marked "active" (delivering).
   Drop-off sites live here. Add one by adding a line; the name is what gets
   saved with each delivery, so don't rename one that's been used. */
export interface Dropoff {
  name: string;
  address: string;
  borough: Borough;
  org: string;
  host?: string;
}
export const DROPOFFS: Dropoff[] = [
  // One Love Community Fridge: onelovecommunityfridge.org/fridges
  {
    name: "Community Fridge – Bed-Stuy (Lewis Ave)",
    address: "173 Lewis Ave, Brooklyn, NY 11221",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "Cafe Botani",
  },
  {
    name: "Community Fridge – Bed-Stuy (Tompkins Ave)",
    address: "343 Tompkins Ave, Brooklyn, NY 11216",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "Sincerely Tommy",
  },
  {
    name: "Community Fridge – Bed-Stuy (Gates Ave)",
    address: "477 Gates Ave, Brooklyn, NY 11216",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "Little Grenjai",
  },
  {
    name: "Community Fridge – Bushwick",
    address: "219 McKibbin St, Brooklyn, NY 11206",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "Sure We Can",
  },
  {
    name: "Community Fridge – East Williamsburg",
    address: "65 Scholes St, Brooklyn, NY 11206",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "HAVEN Boxing",
  },
  {
    name: "Community Fridge – Flatbush",
    address: "1596 Church Ave, Brooklyn, NY 11226",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "B’ShERT",
  },
  {
    name: "Community Fridge – Gowanus",
    address: "303 Bond St, Brooklyn, NY 11231",
    borough: "Brooklyn",
    org: "One Love Community Fridge",
    host: "Van Alen Institute",
  },
  {
    name: "Community Fridge – Upper West Side",
    address: "801 Amsterdam Ave, New York, NY 10025",
    borough: "Manhattan",
    org: "One Love Community Fridge",
    host: "Ryan Health",
  },
  // Essex Market
  {
    name: "Community Fridge – Lower East Side (Essex Market)",
    address: "220 Broome St, New York, NY 10002",
    borough: "Manhattan",
    org: "Essex Market Community Fridge",
  },
  // Classon Community Fridge (Brooklyn Tech delivers here)
  {
    name: "Community Fridge – Prospect Heights (Classon)",
    address: "543 Grand Ave, Brooklyn, NY 11238",
    borough: "Brooklyn",
    org: "Classon Community Fridge",
  },
  // The Friendly Fridge BX (Bronx Science delivers here)
  {
    name: "Community Fridge – Riverdale (The Friendly Fridge BX)",
    address: "4670 Manhattan College Pkwy, Bronx, NY 10471",
    borough: "Bronx",
    org: "The Friendly Fridge BX",
  },
  // Woodside Ave fridge (Cardozo and Aviation deliver here)
  {
    name: "Community Fridge – Elmhurst (Woodside Ave)",
    address: "77-02 Woodside Ave, Queens, NY 11373",
    borough: "Queens",
    org: "Woodside Ave Community Fridge",
  },
  // Astoria: Al-Hikmah Mosque (across 31st Ave from Bryant) and Steinway St
  {
    name: "Community Fridge – Astoria (Al-Hikmah Mosque)",
    address: "48-01 31st Ave, Astoria, NY 11103",
    borough: "Queens",
    org: "Al-Hikmah Mosque",
  },
  {
    name: "Community Fridge – Steinway",
    address: "25-82 Steinway St, Astoria, NY 11103",
    borough: "Queens",
    org: "Steinway Community Fridge",
  },
  // Brighton Beach, near Rachel Carson
  {
    name: "Community Fridge – Brighton Beach (ICNA Relief)",
    address: "281 Neptune Ave, Brooklyn, NY 11235",
    borough: "Brooklyn",
    org: "ICNA Relief",
  },
  // Flatbush, on Rogers Ave just off Church Ave
  {
    name: "Rogers Avenue Community Fridge",
    address: "830 Rogers Ave, Brooklyn, NY 11226",
    borough: "Brooklyn",
    org: "Rogers Avenue Community Fridge",
  },
  // Food pantry run by MUNA Social Services at Masjid Ar-Rayyan, Jamaica
  {
    name: "MUNA Center of Jamaica, Masjid Ar-Rayyan",
    address: "196-43 Foothill Ave, Jamaica, NY 11423",
    borough: "Queens",
    org: "MUNA Center of Jamaica",
  },
  // North Brooklyn Mutual Aid's fridges: nbkma.substack.com
  {
    name: "SPARŚA Greenpoint",
    address: "1066 Manhattan Ave, Brooklyn, NY 11222",
    borough: "Brooklyn",
    org: "North Brooklyn Mutual Aid",
  },
  {
    name: "Greenpoint Library",
    address: "107 Norman Ave, Brooklyn, NY 11222",
    borough: "Brooklyn",
    org: "North Brooklyn Mutual Aid",
  },
  {
    name: "Cooper Park Community Center",
    address: "76 Kingsland Ave, Brooklyn, NY 11211",
    borough: "Brooklyn",
    org: "North Brooklyn Mutual Aid",
  },
  {
    name: "Leonard Library",
    address: "81 Devoe St, Brooklyn, NY 11211",
    borough: "Brooklyn",
    org: "North Brooklyn Mutual Aid",
  },
];
const BOROUGH_ORDER = [
  "Manhattan",
  "Brooklyn",
  "Queens",
  "Bronx",
  "Staten Island",
  "Nassau County",
];
const byBorough = (a: { borough: string; name: string }, b: { borough: string; name: string }) =>
  BOROUGH_ORDER.indexOf(a.borough) - BOROUGH_ORDER.indexOf(b.borough) ||
  a.name.localeCompare(b.name);

/** One option of a pick-from-list field. */
export interface ComboOption {
  name: string;
  group: string;
  meta?: string;
  search?: string;
  detail?: string;
}

export function schools(): ComboOption[] {
  return SITES.filter((s) => s.status === "active")
    .slice()
    .sort(byBorough)
    .map((s) => ({ name: s.name, group: s.borough, meta: s.borough }));
}
export function dropoffs(): ComboOption[] {
  return DROPOFFS.slice()
    .sort(byBorough)
    .map((s) => ({
      name: s.name,
      group: s.borough,
      meta: s.address,
      search: s.address + " " + s.org + " " + (s.host || ""),
      detail: s.address + " · " + s.org + (s.host ? ", hosted by " + s.host : ""),
    }));
}
export function findDropoff(name: string): Dropoff | null {
  return DROPOFFS.find((s) => s.name === name) || null;
}

/* ---------- box IDs ----------
   Every delivery gets one, made here instead of typed, so they all look the
   same: STB- and six characters, like STB-7K3Q9M. The characters skip I, L,
   O and U, which are easy to misread on a handwritten label. */
const ID_CHARS = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
export function newBoxId(): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  return "STB-" + Array.from(bytes, (b) => ID_CHARS[b & 31]).join("");
}

/* ---------- small helpers ---------- */

// "Sajid Rahman" -> "SR"; no name -> first letter of the email.
export function initials(user: { displayName?: string | null; email?: string | null }): string {
  const name = (user.displayName || "").trim();
  if (name)
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0])
      .join("")
      .toUpperCase();
  return ((user.email || "?")[0] || "?").toUpperCase();
}

export function today(): string {
  const d = new Date();
  const pad = (x: number) => String(x).padStart(2, "0");
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}

export function fmtTime(ts: unknown): string {
  const t = ts as { toDate?: () => Date } | null | undefined;
  if (!t || !t.toDate) return "just now";
  return t.toDate().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtDate(iso: string | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export const STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for review",
  accepted: "Accepted",
  rejected: "Rejected",
};

export const roleLabel = (role: Role) =>
  role === "admin" ? "Admin" : role === "member" ? "Member" : "Not verified";

export const toMillis = (ts: Timestamp | undefined | null) =>
  ts && typeof ts.toMillis === "function" ? ts.toMillis() : 0;

/* ---------- photo: shrink before upload ----------
   Photos go into Firestore as text (a "data URL"), not into Cloud Storage,
   because Storage now needs a billing account. A Firestore document caps at
   1 MB, so the photo is resized and re-compressed in the browser until it
   fits under ~850 KB. */
const MAX_CHARS = 850000;
export async function compressImage(file: File): Promise<string> {
  if (!file.type.startsWith("image/")) throw new Error("That file isn't an image.");
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Couldn't read that image. Try a JPG or PNG."));
      i.src = url;
    });
    let side = 1400,
      quality = 0.75;
    for (let tries = 0; tries < 6; tries++) {
      const k = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const data = c.toDataURL("image/jpeg", quality);
      if (data.length <= MAX_CHARS) return data;
      side = Math.round(side * 0.8);
      quality = Math.max(0.45, quality - 0.08);
    }
    throw new Error("That photo is too detailed to shrink enough. Try another one.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

/* ---------- more than one photo ----------
   Up to MAX_PHOTOS photos, one Firestore document each. The first keeps the
   delivery's own id; the rest are "<id>_2", "<id>_3"... The same ids are
   used in publicPhotos. photoCount(d): older deliveries only say hasPhoto. */
export const MAX_PHOTOS = 4;
export const photoDocId = (id: string, i: number) => (i === 0 ? id : id + "_" + (i + 1));
export const photoCount = (d: { hasPhoto?: boolean; photoCount?: number }) =>
  !d.hasPhoto ? 0 : Number(d.photoCount) || 1;

/* ---------- the public log's copy of a delivery ----------
   date, weight, how many foods, status, the school it came from with that
   school's borough, the fridge it went to, and the temperature log once an
   admin has chosen to publish it (tempsPublic). With full === false, only
   the first four, for the older database rules that don't accept the rest.
   Whether it has a public photo is added by an admin's portal (ReviewTab).
   The fields must match firestore.rules, publicLog. */
export interface PublicEntry {
  date: string;
  weightLbs: number;
  foods: number;
  status: Status;
  region?: string;
  school?: string;
  site?: string;
  temps?: TempReading[];
  photo?: boolean;
  photos?: number;
}
function regionOf(school: string | undefined): string | null {
  const s = SITES.find((x) => x.name === school);
  return s ? s.borough : null;
}
export function publicEntry(
  d: {
    date: string;
    weightLbs: number;
    items?: Item[];
    status: Status;
    fromSchool?: string;
    toSite?: string;
    tempsPublic?: boolean;
    temps?: TempReading[];
  },
  full?: boolean,
): PublicEntry | null {
  if (d.status !== "pending" && d.status !== "accepted") return null;
  const e: PublicEntry = {
    date: d.date,
    weightLbs: d.weightLbs,
    foods: (d.items || []).length,
    status: d.status,
  };
  if (full === false) return e;
  const region = regionOf(d.fromSchool);
  if (region) e.region = region;
  if (d.fromSchool) e.school = d.fromSchool;
  if (d.toSite) e.site = d.toSite;
  if (d.tempsPublic && d.temps && d.temps.length) e.temps = d.temps;
  return e;
}

/** Firestore error code, if any. */
export const errCode = (err: unknown): string | undefined =>
  err && typeof err === "object" && "code" in err
    ? String((err as { code: unknown }).code)
    : undefined;
export const errMessage = (err: unknown): string =>
  err instanceof Error ? err.message : String(err);
