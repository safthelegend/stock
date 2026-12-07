"use client";
/* ============================================================================
   The Review tab (admins only; port of assets/admin.js).
   Every delivery, live. Filter by status, look at the photo, accept or reject
   with a note, fix mistakes, or delete. Also where new accounts are verified:
   anyone can sign in and log deliveries, but theirs wait here, off the public
   log, until an admin verifies them. And it keeps the public log
   (publicLog, publicPhotos) in step with deliveries (syncPublicLog).
   ============================================================================ */
import { useEffect, useRef, useState } from "react";
import {
  collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, updateDoc, writeBatch,
  type DocumentData,
} from "firebase/firestore";
import DeliveryDetails from "./DeliveryDetails";
import DeliveryFields, { type FieldsHandle } from "./DeliveryFields";
import {
  errCode, errMessage, fmtTime, initials, photoCount, photoDocId, publicEntry,
  type Delivery, type DeliveryData, type PortalCtx, type PublicEntry,
} from "./shared";
import { NO_MSG, StatusPill, type Say } from "./ui";

type Filter = "pending" | "accepted" | "rejected" | "all";
const TABS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Waiting" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

interface Person { name?: string; email?: string; createdAt?: { toMillis(): number; toDate?: () => Date } }
interface Waiting { uid: string; name: string; email: string; createdAt?: Person["createdAt"]; deliveries: number }
type RolesState = "loading" | "ok" | "off";

/* ---------- writes ---------- */
/** Runs a write for one card/row: buttons disabled, "Saving…", then the result. */
function useRun() {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Say>(NO_MSG);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  async function run(fn: () => Promise<unknown>, okText: string): Promise<boolean> {
    setBusy(true);
    setMsg({ text: "Saving…", kind: "" });
    let ok = false;
    try {
      await fn();
      ok = true;
      if (alive.current) setMsg({ text: okText, kind: "ok" });
    } catch (err) {
      console.error(err);
      if (alive.current) setMsg({ text: errCode(err) === "permission-denied" ? "The database refused this change. Check the rules and your admin role." : "Couldn't save: " + errMessage(err), kind: "err" });
    } finally {
      if (alive.current) setBusy(false);
    }
    return ok;
  }
  return { busy, msg, setMsg, run };
}
const MsgP = ({ msg }: { msg: Say }) => <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">{msg.text}</p>;

function askVerify(email?: string) {
  return confirm("Verify " + (email || "this account") + "?\n\nThey become a member. Their deliveries move into review and show on the public delivery log as waiting.");
}

export default function ReviewTab({ ctx, hidden, onPending }: { ctx: PortalCtx; hidden: boolean; onPending: (n: number) => void }) {
  const { db, user } = ctx;
  const [all, setAll] = useState<Delivery[]>([]);           // every delivery, newest first
  const [loaded, setLoaded] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});   // reviewer notes being typed, by delivery id
  const draftsRef = useRef(drafts);
  draftsRef.current = drafts;
  const photos = useRef<Record<string, string[]>>({});    // loaded photos, by delivery id
  const [editing, setEditing] = useState<string | null>(null);
  /* Who's verified: every account with a role (roles/{uid}). "loading" until
     the list arrives; "off" if the database won't share it (older rules),
     and then everyone counts as verified, as before. */
  const [verified, setVerified] = useState<Set<string>>(new Set());
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [rolesState, setRolesState] = useState<RolesState>("loading");
  const [people, setPeople] = useState<Record<string, Person>>({});
  const isVerified = (uid: string) => rolesState !== "ok" || verified.has(uid);

  /* ---------- the public log ----------
     publicLog holds a trimmed copy of every pending or accepted delivery
     (publicEntry). Members add their own entry when they log a delivery;
     from then on it's kept in step here, from the admin's side: accepting,
     editing, rejecting or deleting a delivery changes or removes its entry,
     and deliveries logged before the public log existed get one. Only the
     differences are written, so once it's in step this writes nothing. */
  const S = useRef({
    all: [] as Delivery[], loaded: false, pub: null as Record<string, PublicEntry> | null,
    rolesState: "loading" as RolesState, verified: new Set<string>(),
    syncing: false, syncAgain: false,
    /* The school and region fields need the updated firestore.rules. Until
       they're published, a write with them is refused, so this falls back to
       leaving them out and stops asking for them. Temperatures ride along. */
    withRegion: true,
    /* photosOff stops copying photos if the database refuses (rules not
       published yet). */
    photosOff: false,
    alive: true,
  });

  useEffect(() => {
    const s = S.current;
    s.alive = true;
    // How many public photos a public log entry says it has.
    const pubCount = (e: PublicEntry | null | undefined) => (!e || !e.photo ? 0 : (e.photos || 1));
    const sameEntry = (a: PublicEntry | undefined, b: PublicEntry) => !!a && !!b && a.date === b.date && a.weightLbs === b.weightLbs && a.foods === b.foods && a.status === b.status &&
      (!s.withRegion || ((a.region || null) === (b.region || null) && (a.school || null) === (b.school || null) &&
        (a.site || null) === (b.site || null) && pubCount(a) === pubCount(b) &&
        JSON.stringify(a.temps || null) === JSON.stringify(b.temps || null)));
    /* Photos: an accepted delivery's photo is copied to publicPhotos (which
       anyone can read) unless an admin turned it off, and its public log
       entry says photo: true. Turning it off, or the delivery leaving
       "accepted", removes the copy. */
    const photoWanted = (d: Delivery) => s.withRegion && !s.photosOff && d.status === "accepted" && !!d.hasPhoto && d.photoPublic !== false;
    const sVerified = (uid: string) => s.rolesState !== "ok" || s.verified.has(uid);

    async function syncPublicLog(): Promise<void> {
      if (!s.alive || !s.pub || !s.loaded || s.rolesState === "loading") return;
      if (s.syncing) { s.syncAgain = true; return; }
      s.syncing = true;
      try {
        const pub = s.pub, all = s.all;
        /* Copy any newly public photos first, in order, so an entry never
           says it has a photo before the picture is there. One at a time:
           each is up to about 900 KB. hasPublic counts, by delivery id, how
           many of its photos are public. */
        const hasPublic: Record<string, number> = {};
        Object.keys(pub).forEach((id) => { if (pub[id].photo) hasPublic[id] = pubCount(pub[id]); });
        copying: for (const d of all) {
          if (!photoWanted(d)) continue;
          for (let i = hasPublic[d.id] || 0; i < photoCount(d); i++) {
            try {
              const snap = await getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
              if (!snap.exists()) break;
              await setDoc(doc(db, "publicPhotos", photoDocId(d.id, i)), { dataUrl: snap.data().dataUrl });
              hasPublic[d.id] = i + 1;
            } catch (err) {
              if (errCode(err) === "permission-denied") { s.photosOff = true; break copying; }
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
          const e = publicEntry(d, s.withRegion); if (!e) return;
          const n = photoWanted(d) ? hasPublic[d.id] || 0 : 0;
          if (n) e.photo = true;
          if (n > 1) e.photos = n;
          want[d.id] = e;
        });
        const ops: { id: string; value?: PublicEntry | null; photoGone?: boolean }[] = [];
        Object.keys(want).forEach((id) => { if (!sameEntry(pub[id], want[id])) ops.push({ id, value: want[id] }); });
        Object.keys(pub).forEach((id) => { if (!want[id]) ops.push({ id, value: null }); });
        // Photos no longer wanted come down with their entry's update.
        Object.keys(pub).forEach((id) => {
          for (let i = pubCount(want[id]); i < pubCount(pub[id]); i++) ops.push({ id: photoDocId(id, i), photoGone: true });
        });
        /* Small batches: the rules look up each entry's delivery (and maybe
           its first and last public photo) to check the entry matches it,
           and Firestore allows only 20 such lookups in one batch. Six
           entries is at most 19 (three each, plus the admin's role). */
        const BATCH = 6;
        for (let i = 0; i < ops.length; i += BATCH) {
          const b = writeBatch(db);
          ops.slice(i, i + BATCH).forEach((op) => {
            if (op.photoGone) { b.delete(doc(db, "publicPhotos", op.id)); return; }
            const ref = doc(db, "publicLog", op.id);
            if (op.value) b.set(ref, op.value); else b.delete(ref);
          });
          await b.commit();
        }
      } catch (err) {
        if (errCode(err) === "permission-denied" && s.withRegion) { s.withRegion = false; s.syncAgain = true; }
        else console.error("Couldn't update the public delivery log:", err);
      } finally {
        s.syncing = false;
        if (s.syncAgain) { s.syncAgain = false; syncPublicLog(); }
      }
    }

    const stop = onSnapshot(query(collection(db, "deliveries"), orderBy("createdAt", "desc")), (snap) => {
      const rows = snap.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }) as Delivery);
      s.all = rows; s.loaded = true;
      setAll(rows); setLoaded(true); setLoadErr("");
      setEditing((e) => (e && !rows.some((d) => d.id === e) ? null : e));
      syncPublicLog();
    }, (err) => {
      console.error(err);
      setLoadErr("Couldn't load deliveries: " + errCode(err));
    });
    const stopPub = onSnapshot(collection(db, "publicLog"), (snap) => {
      const pub: Record<string, PublicEntry> = {};
      snap.docs.forEach((d) => { pub[d.id] = d.data() as PublicEntry; });
      s.pub = pub;
      syncPublicLog();
    }, (err) => console.error("Couldn't read the public delivery log:", err));
    const stopRoles = onSnapshot(collection(db, "roles"), (snap) => {
      const v = new Set(snap.docs.filter((d) => ["member", "admin"].includes((d.data() as DocumentData).role)).map((d) => d.id));
      const r = new Set(snap.docs.filter((d) => (d.data() as DocumentData).role === "rejected").map((d) => d.id));
      s.verified = v; s.rolesState = "ok";
      setVerified(v); setRejected(r); setRolesState("ok");
      syncPublicLog();
    }, () => { s.rolesState = "off"; setRolesState("off"); syncPublicLog(); });
    const stopPeople = onSnapshot(collection(db, "members"), (snap) => {
      const p: Record<string, Person> = {};
      snap.docs.forEach((d) => { p[d.id] = d.data({ serverTimestamps: "estimate" }) as Person; });
      setPeople(p);
    }, () => { setPeople({}); });
    return () => {
      stop(); stopPub(); stopRoles(); stopPeople();
      s.alive = false; s.all = []; s.pub = null; s.loaded = false;
      s.verified = new Set(); s.rolesState = "loading";
    };
  }, [db]);

  /* ---------- new accounts to verify ----------
     Everyone who has opened the portal but isn't verified, plus anyone whose
     delivery is waiting without a profile (they signed up before profiles
     were saved). Rejected accounts aren't listed. Newest first. */
  function waitingPeople(): Waiting[] {
    if (rolesState !== "ok") return [];
    const out: Record<string, Omit<Waiting, "deliveries">> = {};
    const decided = (uid: string) => verified.has(uid) || rejected.has(uid);
    Object.keys(people).forEach((uid) => { if (!decided(uid)) out[uid] = { uid, name: people[uid].name || "", email: people[uid].email || "", createdAt: people[uid].createdAt }; });
    all.forEach((d) => { if (!decided(d.memberUid) && !out[d.memberUid]) out[d.memberUid] = { uid: d.memberUid, name: "", email: d.memberEmail }; });
    const n = (uid: string) => all.filter((d) => d.memberUid === uid && d.status !== "rejected").length;
    return Object.values(out).map((p) => ({ ...p, deliveries: n(p.uid) }))
      .sort((a, b) => (b.createdAt ? b.createdAt.toMillis() : 0) - (a.createdAt ? a.createdAt.toMillis() : 0));
  }
  const waiting = waitingPeople();
  const count = (k: Filter) => (k === "all" ? all.length : all.filter((d) => d.status === k).length);
  const pendingTotal = loaded ? count("pending") + waiting.length : 0;
  const onPendingRef = useRef(onPending);
  onPendingRef.current = onPending;
  useEffect(() => { if (loaded) onPendingRef.current(pendingTotal); }, [loaded, pendingTotal]);
  useEffect(() => () => onPendingRef.current(0), []);

  /* ---------- the writes ---------- */
  function setStatus(d: Delivery, status: Delivery["status"]) {
    const draft = draftsRef.current[d.id];
    const note = (draft !== undefined ? draft : d.reviewNote || "").trim().slice(0, 1000);
    return updateDoc(doc(db, "deliveries", d.id), {
      status,
      reviewNote: note,
      reviewedBy: user.email,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    }).then(() => { setDrafts((ds) => { const n = { ...ds }; delete n[d.id]; return n; }); });
  }
  // Verifies an account: gives it the member role. Admin rights are only
  // ever given by hand in the Firebase console.
  function verify(uid: string) {
    return setDoc(doc(db, "roles", uid), { role: "member", verifiedBy: user.email, verifiedAt: serverTimestamp() });
  }
  /* Rejects an account: role "rejected", so it can't log deliveries any more,
     and every delivery it still has waiting is rejected with a note. Not
     permanent: verifying the account later makes it a member. */
  async function rejectAccount(uid: string) {
    await setDoc(doc(db, "roles", uid), { role: "rejected", verifiedBy: user.email, verifiedAt: serverTimestamp() });
    const wait = all.filter((d) => d.memberUid === uid && d.status === "pending");
    for (let i = 0; i < wait.length; i += 100) {
      const b = writeBatch(db);
      wait.slice(i, i + 100).forEach((d) => b.update(doc(db, "deliveries", d.id), {
        status: "rejected",
        reviewNote: (d.reviewNote || "").trim() || "Rejected because the account wasn't verified.",
        reviewedBy: user.email, reviewedAt: serverTimestamp(), updatedAt: serverTimestamp(),
      }));
      await b.commit();
    }
  }
  function askReject(uid: string, email?: string) {
    const n = all.filter((d) => d.memberUid === uid && d.status === "pending").length;
    return confirm("Reject " + (email || "this account") + "?\n\nThey won't be able to log deliveries" +
      (n ? ", and their " + (n === 1 ? "waiting delivery is" : n + " waiting deliveries are") + " rejected" : "") +
      ". If this is a mistake, you can still verify them later from one of their delivery cards.");
  }
  function remove(d: Delivery) {
    const b = writeBatch(db);
    b.delete(doc(db, "deliveries", d.id));
    for (let i = 0; i < photoCount(d); i++) b.delete(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
    return b.commit();
  }
  const setFlag = (d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean) =>
    updateDoc(doc(db, "deliveries", d.id), { [field]: on, updatedAt: serverTimestamp() });
  const saveEdit = (d: Delivery, data: DeliveryData) =>
    updateDoc(doc(db, "deliveries", d.id), { ...data, updatedAt: serverTimestamp() });
  async function loadPhotos(d: Delivery): Promise<string[]> {
    const n = photoCount(d);
    const snaps = await Promise.all(Array.from({ length: n }, (_, i) => getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i)))));
    const urls = snaps.filter((snap) => snap.exists()).map((snap) => snap.data().dataUrl as string);
    if (urls.length) photos.current[d.id] = urls;
    return urls;
  }

  const actions: CardActions = {
    setStatus, verify, rejectAccount, askReject, remove, setFlag, saveEdit, loadPhotos,
    photosOf: (id) => photos.current[id],
    draftOf: (d) => (drafts[d.id] !== undefined ? drafts[d.id] : d.reviewNote || ""),
    setDraft: (id, v) => setDrafts((ds) => ({ ...ds, [id]: v })),
    edit: setEditing,
  };

  /* ---------- the list ----------
     The search box narrows whichever status is showing, by box ID, school,
     drop-off site or member email, so a box can be found from its label. */
  const q = search.trim().toLowerCase();
  const matches = (d: Delivery) => [d.boxId, d.fromSchool, d.toSite, d.memberEmail].join(" ").toLowerCase().includes(q);
  const rows = (filter === "all" ? all : all.filter((d) => d.status === filter)).filter((d) => !q || matches(d));

  return (
    <section id="tab-review" role="tabpanel" aria-labelledby="t-review" hidden={hidden}>
      <p className="p-muted p-tabintro">Accept a delivery once the log matches what arrived. Reject it with a note so the member can fix it and log it again.</p>
      {/* New accounts waiting to be verified. */}
      <section id="newMembers" className="newm" aria-label="New accounts to verify" hidden={!loaded || !waiting.length}>
        {loaded && waiting.length ? (
          <>
            <header className="newm-head">
              <h2>New accounts to verify <span className="p-count">{waiting.length}</span></h2>
              <p className="p-muted">They&apos;ve signed in but aren&apos;t verified. They can log deliveries, which wait here and stay off the public log until you verify them. Reject anyone who isn&apos;t one of ours.</p>
            </header>
            <ul className="newm-list">
              {waiting.map((p) => <PersonRow key={p.uid} p={p} verify={verify} rejectAccount={rejectAccount} askReject={askReject} />)}
            </ul>
          </>
        ) : null}
      </section>
      <div className="p-reviewbar">
        <div id="reviewFilters" className="p-tabs" role="group" aria-label="Show deliveries by status">
          {loaded && TABS.map((t) => (
            <button key={t.key} type="button" className="p-tab" aria-pressed={filter === t.key ? "true" : "false"} onClick={() => setFilter(t.key)}>
              {t.label + " "}<span className="p-count">{count(t.key)}</span>
            </button>
          ))}
        </div>
        <label className="p-search"><span className="vh">Find a delivery</span>
          <input type="search" id="reviewSearch" placeholder="Find by box ID, school, site or email" autoComplete="off" spellCheck={false}
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      <div id="queue" className="d-list" aria-live="polite">
        {loadErr ? <p className="p-msg is-err">{loadErr}</p>
          : !loaded ? null
          : !rows.length ? (
            <p className="p-muted p-empty">
              {q ? "No delivery here matches “" + search.trim() + "”." + (filter === "all" ? "" : " Try the All filter.")
                : filter === "pending" ? "Nothing waiting. New deliveries show up here as soon as members log them." : "No deliveries here."}
            </p>
          ) : rows.map((d) => d.id === editing
            ? <EditCard key={d.id + ":edit"} d={d} a={actions} />
            : <ViewCard key={d.id} d={d} a={actions} held={!isVerified(d.memberUid)} gone={rejected.has(d.memberUid)} />)}
      </div>
    </section>
  );
}

interface CardActions {
  setStatus(d: Delivery, s: Delivery["status"]): Promise<void>;
  verify(uid: string): Promise<void>;
  rejectAccount(uid: string): Promise<void>;
  askReject(uid: string, email?: string): boolean;
  remove(d: Delivery): Promise<void>;
  setFlag(d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean): Promise<void>;
  saveEdit(d: Delivery, data: DeliveryData): Promise<void>;
  loadPhotos(d: Delivery): Promise<string[]>;
  photosOf(id: string): string[] | undefined;
  draftOf(d: Delivery): string;
  setDraft(id: string, v: string): void;
  edit(id: string | null): void;
}

function PersonRow({ p, verify, rejectAccount, askReject }: {
  p: Waiting; verify: (uid: string) => Promise<void>; rejectAccount: (uid: string) => Promise<void>; askReject: (uid: string, email?: string) => boolean;
}) {
  const { busy, msg, run } = useRun();
  const bits = [p.email];
  if (p.createdAt && p.createdAt.toDate) bits.push("joined " + fmtTime(p.createdAt));
  bits.push(p.deliveries === 1 ? "1 delivery logged" : p.deliveries + " deliveries logged");
  return (
    <li className="newm-row">
      <span className="avatar" aria-hidden="true">{initials({ displayName: p.name, email: p.email })}</span>
      <div className="newm-who"><b>{p.name || p.email || "Unnamed account"}</b><span>{bits.join(" · ")}</span></div>
      <div className="newm-acts">
        <button type="button" className="btn-sm solid" disabled={busy}
          onClick={() => { if (askVerify(p.email)) run(() => verify(p.uid), "Verified."); }}>Verify</button>
        <button type="button" className="btn-sm danger" disabled={busy}
          onClick={() => { if (askReject(p.uid, p.email)) run(() => rejectAccount(p.uid), "Rejected."); }}>Reject</button>
      </div>
      <MsgP msg={msg} />
    </li>
  );
}

function PhotoBlock({ d, a }: { d: Delivery; a: CardActions }) {
  const n = photoCount(d);
  const [urls, setUrls] = useState<string[] | undefined>(() => a.photosOf(d.id));
  const [state, setState] = useState<"idle" | "loading" | "missing" | "error">("idle");
  if (!n) return <p className="p-muted d-nophoto">No photo attached.</p>;
  /* Photos load on request, not with the list, so opening Review doesn't
     download every photo ever taken. */
  async function load() {
    setState("loading");
    try {
      const got = await a.loadPhotos(d);
      if (!got.length) { setState("missing"); return; }
      setUrls(got);
    } catch { setState("error"); }
  }
  const label = state === "loading" ? (n === 1 ? "Loading photo…" : "Loading photos…")
    : state === "missing" ? (n === 1 ? "Photo is missing" : "Photos are missing")
    : state === "error" ? "Couldn't load. Try again"
    : n === 1 ? "Show photo" : "Show " + n + " photos";
  return (
    <div className="d-photo">
      {urls
        // eslint-disable-next-line @next/next/no-img-element
        ? urls.map((url, i) => <img key={i} src={url} alt={"Photo " + (i + 1) + " of delivery from " + d.fromSchool} />)
        : <button type="button" className="p-link" disabled={state === "loading" || state === "missing"} onClick={load}>{label}</button>}
    </div>
  );
}

function ViewCard({ d, a, held, gone }: { d: Delivery; a: CardActions; held: boolean; gone: boolean }) {
  const { busy, msg, run } = useRun();
  const note = a.draftOf(d);
  const btn = (label: string, cls: string, fn: () => void) => (
    <button key={label} type="button" className={"btn-sm " + cls} disabled={busy} onClick={fn}>{label}</button>
  );
  /* An unverified account's delivery can be rejected or deleted, but not
     accepted until the account is verified. */
  const acts: React.ReactNode[] = [];
  if (held) {
    acts.push(btn("Verify account", "solid", () => { if (askVerify(d.memberEmail)) run(() => a.verify(d.memberUid), "Verified."); }));
    if (!gone) acts.push(btn("Reject account", "danger", () => { if (a.askReject(d.memberUid, d.memberEmail)) run(() => a.rejectAccount(d.memberUid), "Account rejected."); }));
  } else if (d.status !== "accepted") acts.push(btn("Accept", "solid", () => run(() => a.setStatus(d, "accepted"), "Accepted.")));
  if (d.status !== "rejected") acts.push(btn("Reject", "danger", () => {
    if (!note.trim() && !confirm("Reject without a note? The member won't know why.")) return;
    run(() => a.setStatus(d, "rejected"), "Rejected.");
  }));
  if (d.status !== "pending") acts.push(btn("Move back to waiting", "", () => run(() => a.setStatus(d, "pending"), "Moved back to waiting.")));
  acts.push(btn("Edit details", "", () => a.edit(d.id)));
  acts.push(btn("Delete", "quiet", () => {
    if (!confirm("Delete this delivery and its photos for good? This can't be undone.")) return;
    run(() => a.remove(d), "Deleted.");
  }));

  const reviewed = d.reviewedBy ? " · reviewed by " + d.reviewedBy + " " + fmtTime(d.reviewedAt) : "";
  const many = photoCount(d) > 1;
  return (
    <article className="d-card d-admin">
      <header className="d-head"><StatusPill status={d.status} />
        {held ? <span className="d-status s-held">{gone ? "Rejected account" : "Unverified account"}</span> : null}
        <span className="p-muted">{d.memberEmail + ", logged " + fmtTime(d.createdAt) + reviewed}</span>
      </header>
      {held ? <p className="d-held-note">{gone
        ? "An admin rejected this account, so it can't log deliveries and this one is off the public log. Verify the account if that was a mistake."
        : "This account isn't verified yet, so the delivery is off the public log. Verify the account to accept it, or reject it if it isn't one of ours."}</p> : null}
      <div className="d-split"><DeliveryDetails d={d} /><PhotoBlock d={d} a={a} /></div>
      {/* Whether the photos go on the public delivery log once the delivery
          is accepted. On unless an admin turns it off. */}
      {d.hasPhoto ? (
        <label className="d-pubphoto">
          <input type="checkbox" checked={d.photoPublic !== false} disabled={busy}
            onChange={(e) => { const on = e.currentTarget.checked; run(() => a.setFlag(d, "photoPublic", on), on ? "The photos will show on the public log once accepted." : "The photos stay private."); }} />
          <span><b>{many ? "Show these photos on the public log" : "Show this photo on the public log"}</b>
            {" once it's accepted. Turn this off if " + (many ? "any of them shows" : "it shows") + " a person or anything private."}</span>
        </label>
      ) : null}
      {/* Temperature logs are private until an admin publishes one here. Then
          its public log entry gets the readings too (syncPublicLog). */}
      {!d.temps || !d.temps.length ? <p className="p-muted d-notemps">No temperature log.</p> : (
        <label className="d-pubphoto">
          <input type="checkbox" checked={!!d.tempsPublic} disabled={busy}
            onChange={(e) => { const on = e.currentTarget.checked; run(() => a.setFlag(d, "tempsPublic", on), on ? "The temperature log is on the public delivery log." : "The temperature log is private again."); }} />
          <span><b>Show the temperature log on the public log</b>{" (" + d.temps.length + " readings). Off until you turn it on."}</span>
        </label>
      )}
      <textarea rows={2} maxLength={1000} placeholder="Note for the member (optional). Say why if you reject." aria-label="Note for the member"
        value={note} onChange={(e) => a.setDraft(d.id, e.target.value)} />
      <div className="p-actions">{acts}</div>
      <MsgP msg={msg} />
    </article>
  );
}

/* If someone else changes a delivery while you're editing it, your open form
   is kept rather than wiped (the fields read their values once). */
function EditCard({ d, a }: { d: Delivery; a: CardActions }) {
  const { busy, msg, setMsg, run } = useRun();
  const fields = useRef<FieldsHandle>(null);
  const [initial] = useState(d);
  async function save() {
    let data: DeliveryData;
    try { data = fields.current!.read(); } catch (err) { setMsg({ text: errMessage(err), kind: "err" }); return; }
    if (await run(() => a.saveEdit(d, data), "Saved.")) a.edit(null);
  }
  return (
    <article className="d-card d-admin is-editing" data-id={d.id}>
      <header className="d-head"><b>Editing</b><span className="p-muted">{"Logged by " + d.memberEmail}</span></header>
      <div><DeliveryFields ref={fields} values={initial} /></div>
      <div className="p-actions">
        <button type="button" className="btn-sm solid" disabled={busy} onClick={save}>Save changes</button>
        <button type="button" className="btn-sm" disabled={busy} onClick={() => a.edit(null)}>Cancel</button>
      </div>
      <MsgP msg={msg} />
    </article>
  );
}
