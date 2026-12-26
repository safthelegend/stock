"use client";

import {
  errCode,
  photoCount,
  photoDocId,
  type Delivery,
  type DeliveryData,
  type PortalContext,
  type PublicEntry,
} from "@/lib/portal/deliveries";
import { createPublicLogSync } from "@/lib/portal/publicLogSync";
import type { PublicTotals } from "@/lib/publicLog";
import { waitingMembers, type Person, type RolesState } from "@/lib/portal/review";
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type DocumentData,
} from "firebase/firestore";
import { useEffect, useRef, useState } from "react";
import { EditCard, PersonRow, ViewCard, type CardActions } from "./ReviewCards";

type Filter = "pending" | "accepted" | "rejected" | "all";
const TABS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Waiting" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];

export default function ReviewTab({
  context,
  hidden,
  onPending,
}: {
  context: PortalContext;
  hidden: boolean;
  onPending: (n: number) => void;
}) {
  const { db, user } = context;
  const [all, setAll] = useState<Delivery[]>([]); // every delivery, newest first
  const [loaded, setLoaded] = useState(false);
  const [loadErr, setLoadErr] = useState("");
  const [filter, setFilter] = useState<Filter>("pending");
  const [search, setSearch] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({}); // reviewer notes being typed, by delivery id
  const draftsRef = useRef(drafts);
  useEffect(() => {
    draftsRef.current = drafts;
  }, [drafts]);
  const photos = useRef<Record<string, string[]>>({}); // loaded photos, by delivery id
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

  useEffect(() => {
    const { state: syncState, sync: syncPublicLog, stop: stopSync } = createPublicLogSync(db);
    const stop = onSnapshot(
      query(collection(db, "deliveries"), orderBy("createdAt", "desc")),
      (snap) => {
        // Offline, this is an empty copy from the SDK's cache, not "no deliveries".
        if (snap.metadata.fromCache && snap.empty) return;
        const rows = snap.docs.map(
          (d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }) as Delivery,
        );
        syncState.all = rows;
        syncState.loaded = true;
        setAll(rows);
        setLoaded(true);
        setLoadErr("");
        setEditing((e) => (e && !rows.some((d) => d.id === e) ? null : e));
        syncPublicLog();
      },
      (err) => {
        console.error(err);
        setLoadErr("Couldn't load deliveries: " + errCode(err));
      },
    );
    const stopPub = onSnapshot(
      collection(db, "publicLog"),
      (snap) => {
        const pub: Record<string, PublicEntry> = {};
        snap.docs.forEach((d) => {
          pub[d.id] = d.data() as PublicEntry;
        });
        syncState.pub = pub;
        syncPublicLog();
      },
      (err) => console.error("Couldn't read the public delivery log:", err),
    );
    const stopTotals = onSnapshot(
      doc(db, "publicTotals", "log"),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache && !snap.exists()) return;
        const first = syncState.totals === undefined;
        syncState.totals = snap.exists() ? (snap.data() as PublicTotals) : null;
        if (first) syncPublicLog();
      },
      (err) => console.error("Couldn't read the public totals:", err),
    );
    const stopRoles = onSnapshot(
      collection(db, "roles"),
      (snap) => {
        const v = new Set(
          snap.docs
            .filter((d) => ["member", "admin"].includes((d.data() as DocumentData).role))
            .map((d) => d.id),
        );
        const r = new Set(
          snap.docs.filter((d) => (d.data() as DocumentData).role === "rejected").map((d) => d.id),
        );
        syncState.verified = v;
        syncState.rolesState = "ok";
        setVerified(v);
        setRejected(r);
        setRolesState("ok");
        syncPublicLog();
      },
      () => {
        syncState.rolesState = "off";
        setRolesState("off");
        syncPublicLog();
      },
    );
    const stopPeople = onSnapshot(
      collection(db, "members"),
      (snap) => {
        const p: Record<string, Person> = {};
        snap.docs.forEach((d) => {
          p[d.id] = d.data({ serverTimestamps: "estimate" }) as Person;
        });
        setPeople(p);
      },
      () => {
        setPeople({});
      },
    );
    return () => {
      stop();
      stopPub();
      stopTotals();
      stopRoles();
      stopPeople();
      stopSync();
      syncState.all = [];
      syncState.pub = null;
      syncState.totals = undefined;
      syncState.loaded = false;
      syncState.verified = new Set();
      syncState.rolesState = "loading";
    };
  }, [db]);

  /* ---------- new accounts to verify ----------
     Everyone who has opened the portal but isn't verified, plus anyone whose
     delivery is waiting without a profile (they signed up before profiles
     were saved). Rejected accounts aren't listed. Newest first. */
  const waiting = waitingMembers(all, people, verified, rejected, rolesState);
  const count = (k: Filter) =>
    k === "all" ? all.length : all.filter((d) => d.status === k).length;
  const pendingTotal = loaded ? count("pending") + waiting.length : 0;
  const onPendingRef = useRef(onPending);
  useEffect(() => {
    onPendingRef.current = onPending;
  }, [onPending]);
  useEffect(() => {
    if (loaded) onPendingRef.current(pendingTotal);
  }, [loaded, pendingTotal]);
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
    }).then(() => {
      setDrafts((ds) => {
        const n = { ...ds };
        delete n[d.id];
        return n;
      });
    });
  }
  // Verifies an account: gives it the member role. Admin rights are only
  // ever given by hand in the Firebase console.
  function verify(uid: string) {
    return setDoc(doc(db, "roles", uid), {
      role: "member",
      verifiedBy: user.email,
      verifiedAt: serverTimestamp(),
    });
  }
  /* Rejects an account: role "rejected", so it can't log deliveries any more,
     and every delivery it still has waiting is rejected with a note. Not
     permanent: verifying the account later makes it a member. */
  async function rejectAccount(uid: string) {
    await setDoc(doc(db, "roles", uid), {
      role: "rejected",
      verifiedBy: user.email,
      verifiedAt: serverTimestamp(),
    });
    const wait = all.filter((d) => d.memberUid === uid && d.status === "pending");
    for (let i = 0; i < wait.length; i += 100) {
      const b = writeBatch(db);
      wait.slice(i, i + 100).forEach((d) =>
        b.update(doc(db, "deliveries", d.id), {
          status: "rejected",
          reviewNote:
            (d.reviewNote || "").trim() || "Rejected because the account wasn't verified.",
          reviewedBy: user.email,
          reviewedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }),
      );
      await b.commit();
    }
  }
  function askReject(uid: string, email?: string) {
    const n = all.filter((d) => d.memberUid === uid && d.status === "pending").length;
    return confirm(
      "Reject " +
        (email || "this account") +
        "?\n\nThey won't be able to log deliveries" +
        (n
          ? ", and their " +
            (n === 1 ? "waiting delivery is" : n + " waiting deliveries are") +
            " rejected"
          : "") +
        ". If this is a mistake, you can still verify them later from one of their delivery cards.",
    );
  }
  function remove(d: Delivery) {
    const b = writeBatch(db);
    b.delete(doc(db, "deliveries", d.id));
    for (let i = 0; i < photoCount(d); i++)
      b.delete(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
    return b.commit();
  }
  const setFlag = (d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean) =>
    updateDoc(doc(db, "deliveries", d.id), { [field]: on, updatedAt: serverTimestamp() });
  const saveEdit = (d: Delivery, data: DeliveryData) =>
    updateDoc(doc(db, "deliveries", d.id), { ...data, updatedAt: serverTimestamp() });
  async function loadPhotos(d: Delivery): Promise<string[]> {
    const n = photoCount(d);
    const snaps = await Promise.all(
      Array.from({ length: n }, (_, i) => getDoc(doc(db, "deliveryPhotos", photoDocId(d.id, i)))),
    );
    const urls = snaps.filter((snap) => snap.exists()).map((snap) => snap.data().dataUrl as string);
    if (urls.length) photos.current[d.id] = urls;
    return urls;
  }

  const actions: CardActions = {
    setStatus,
    verify,
    rejectAccount,
    askReject,
    remove,
    setFlag,
    saveEdit,
    loadPhotos,
    photosOf: (id) => photos.current[id],
    draftOf: (d) => (drafts[d.id] !== undefined ? drafts[d.id] : d.reviewNote || ""),
    setDraft: (id, v) => setDrafts((ds) => ({ ...ds, [id]: v })),
    edit: setEditing,
  };

  /* ---------- the list ----------
     The search box narrows whichever status is showing, by box ID, school,
     drop-off site or member email, so a box can be found from its label. */
  const q = search.trim().toLowerCase();
  const matches = (d: Delivery) =>
    [d.boxId, d.fromSchool, d.toSite, d.memberEmail].join(" ").toLowerCase().includes(q);
  const rows = (filter === "all" ? all : all.filter((d) => d.status === filter)).filter(
    (d) => !q || matches(d),
  );

  return (
    <section id="tab-review" role="tabpanel" aria-labelledby="t-review" hidden={hidden}>
      <p className="p-muted p-tabintro">
        Accept a delivery once the log matches what arrived. Reject it with a note so the member can
        fix it and log it again.
      </p>
      {/* New accounts waiting to be verified. */}
      <section
        id="newMembers"
        className="newm"
        aria-label="New accounts to verify"
        hidden={!loaded || !waiting.length}
      >
        {loaded && waiting.length ? (
          <>
            <header className="newm-head">
              <h2>
                New accounts to verify <span className="p-count">{waiting.length}</span>
              </h2>
              <p className="p-muted">
                They&apos;ve signed in but aren&apos;t verified. They can log deliveries, which wait
                here and stay off the public log until you verify them. Reject anyone who isn&apos;t
                one of ours.
              </p>
            </header>
            <ul className="newm-list">
              {waiting.map((p) => (
                <PersonRow
                  key={p.uid}
                  p={p}
                  verify={verify}
                  rejectAccount={rejectAccount}
                  askReject={askReject}
                />
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <div className="p-reviewbar">
        <div
          id="reviewFilters"
          className="p-tabs"
          role="group"
          aria-label="Show deliveries by status"
        >
          {loaded &&
            TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                className="p-tab"
                aria-pressed={filter === t.key ? "true" : "false"}
                onClick={() => setFilter(t.key)}
              >
                {t.label + " "}
                <span className="p-count">{count(t.key)}</span>
              </button>
            ))}
        </div>
        <label className="p-search">
          <span className="vh">Find a delivery</span>
          <input
            type="search"
            id="reviewSearch"
            placeholder="Find by box ID, school, site or email"
            autoComplete="off"
            spellCheck={false}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </label>
      </div>
      <div id="queue" className="d-list" aria-live="polite">
        {loadErr ? (
          <p className="p-msg is-err">{loadErr}</p>
        ) : !loaded ? null : !rows.length ? (
          <p className="p-muted p-empty">
            {q
              ? "No delivery here matches “" +
                search.trim() +
                "”." +
                (filter === "all" ? "" : " Try the All filter.")
              : filter === "pending"
                ? "Nothing waiting. New deliveries show up here as soon as members log them."
                : "No deliveries here."}
          </p>
        ) : (
          rows.map((d) =>
            d.id === editing ? (
              <EditCard key={d.id + ":edit"} d={d} a={actions} />
            ) : (
              <ViewCard
                key={d.id}
                d={d}
                a={actions}
                held={!isVerified(d.memberUid)}
                gone={rejected.has(d.memberUid)}
              />
            ),
          )
        )}
      </div>
    </section>
  );
}
