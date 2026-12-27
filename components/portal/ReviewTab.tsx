"use client";

import {
  errCode,
  errMessage,
  photoCount,
  photoDocId,
  type Delivery,
  type DeliveryData,
  type PortalContext,
  type PublicEntry,
} from "@/lib/portal/deliveries";
import { createPublicLogSync } from "@/lib/portal/publicLogSync";
import type { PublicTotals } from "@/lib/publicLog";
import {
  matchesSearch,
  nextInQueue,
  rejectedMembers,
  waitingMembers,
  type Person,
  type RolesState,
} from "@/lib/portal/review";
import {
  collection,
  doc,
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
import { summaryId } from "./DeliveryDetails";
import { usePhotoLoader } from "./DeliveryPhotos";
import { EditCard, AccountsBox, ViewCard, type CardActions } from "./ReviewCards";
import { finishFolds, PortalIcon } from "./ui";

type Filter = "pending" | "accepted" | "rejected" | "all";
const TABS: { key: Filter; label: string }[] = [
  { key: "pending", label: "Waiting" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
  { key: "all", label: "All" },
];
const STATUS_WORD = { pending: "waiting", accepted: "accepted", rejected: "rejected" };
const NOTICE_MS = 10_000;
const PAGE = 40; // rows shown at a time

/** What just happened, in the bar at the bottom of the screen. */
interface Notice {
  text: string;
  bad?: boolean;
  undo?: () => void;
}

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
  const loadPhotos = usePhotoLoader(db);
  /* The delivery that's open, one at a time. undefined: nobody has chosen
     yet, so Waiting opens its first one. */
  const [open, setOpen] = useState<string | null | undefined>(undefined);
  const [limit, setLimit] = useState(PAGE);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeEl = useRef<HTMLDivElement>(null);
  /* Good news goes away by itself, unless someone is on it (about to press
     Undo). Bad news stays until it's dismissed. */
  useEffect(() => {
    if (!notice || notice.bad) return;
    const timer = setInterval(() => {
      if (!noticeEl.current?.matches(":hover, :focus-within")) setNotice(null);
    }, NOTICE_MS);
    return () => clearInterval(timer);
  }, [notice]);
  const [saving, setSaving] = useState<string[]>([]); // ids being written, deliveries or accounts
  const queue = useRef<HTMLDivElement>(null);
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
  const pendingTotal = loaded
    ? all.filter((d) => d.status === "pending").length + waiting.length
    : 0;
  const onPendingRef = useRef(onPending);
  useEffect(() => {
    onPendingRef.current = onPending;
  }, [onPending]);
  useEffect(() => {
    if (loaded) onPendingRef.current(pendingTotal);
  }, [loaded, pendingTotal]);
  useEffect(() => () => onPendingRef.current(0), []);

  /* ---------- the writes ----------
     Firestore shows a write at once, before the server has answered, so the
     card it came from may be gone by the time it lands. That's why results,
     good or bad, are reported in the notice bar and not in the card. */
  async function act(id: string, write: () => Promise<unknown>, done: Notice): Promise<boolean> {
    setSaving((ids) => [...ids, id]);
    try {
      await write();
      setNotice(done);
      return true;
    } catch (err) {
      console.error(err);
      setNotice({
        bad: true,
        text:
          errCode(err) === "permission-denied"
            ? "Not saved: the database refused it. Check that you're still an admin."
            : "Couldn't save: " + errMessage(err),
      });
      return false;
    } finally {
      setSaving((ids) => ids.filter((x) => x !== id));
    }
  }
  const boxName = (d: Delivery) => (d.boxId ? "box " + d.boxId : "the delivery");
  const writeStatus = (d: Delivery, status: Delivery["status"], note: string) =>
    updateDoc(doc(db, "deliveries", d.id), {
      status,
      reviewNote: note,
      reviewedBy: user.email,
      reviewedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  /* Moves on to the next delivery straight away, so a queue can be worked
     through without scrolling. Only where the decided one leaves the list. */
  function moveOn(d: Delivery) {
    const next = nextInQueue(
      rows.map((r) => r.id),
      d.id,
    );
    setOpen(next);
    focusRow(next);
  }
  // A change was refused or undone, so the delivery is back where it was: open it again.
  function comeBack(d: Delivery) {
    setOpen(d.id);
    focusRow(d.id);
  }
  async function decide(d: Delivery, status: Delivery["status"]) {
    const note = actions.draftOf(d).trim().slice(0, 1000);
    if (filter !== "all") moveOn(d);
    const said = {
      accepted: "Accepted ",
      rejected: "Rejected ",
      pending: "Moved back to waiting: ",
    };
    const ok = await act(d.id, () => writeStatus(d, status, note), {
      text: said[status] + boxName(d) + ".",
      undo: () => {
        void act(d.id, () => writeStatus(d, d.status, d.reviewNote || ""), {
          text: "Undone: " + boxName(d) + " is " + STATUS_WORD[d.status] + " again.",
        }).then((undone) => {
          if (undone) comeBack(d);
        });
      },
    });
    if (!ok) comeBack(d);
    else
      setDrafts((ds) => {
        const n = { ...ds };
        delete n[d.id];
        return n;
      });
  }
  /* The button pressed goes away with the account's row, so the keyboard moves
     to the open delivery if it's theirs, or else back to the accounts. */
  async function decideAccount(uid: string, write: () => Promise<unknown>, text: string) {
    if (!(await act(uid, write, { text })) || document.activeElement !== document.body) return;
    const theirs = all.find((d) => d.id === open)?.memberUid === uid;
    const el =
      (theirs && open && document.getElementById(summaryId("review", open))) ||
      document.getElementById("newMembersTitle") ||
      queue.current;
    el?.focus({ preventScroll: true });
  }
  // Verifies an account: gives it the member role. Admin rights are only
  // ever given by hand in the Firebase console.
  function verify(uid: string, name: string) {
    if (
      !confirm(
        "Verify " +
          name +
          "?\n\nThey become a member. Their deliveries move into review and show on the public delivery log as waiting.",
      )
    )
      return;
    void decideAccount(uid, () => writeVerified(uid), "Verified " + name + ".");
  }
  function writeVerified(uid: string) {
    return setDoc(doc(db, "roles", uid), {
      role: "member",
      verifiedBy: user.email,
      verifiedAt: serverTimestamp(),
    });
  }
  /* Rejects an account: role "rejected", so it can't log deliveries any more,
     and every delivery it still has waiting is rejected with a note. Not
     permanent: verifying the account later makes it a member. */
  async function writeRejected(uid: string) {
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
  function rejectAccount(uid: string, name: string) {
    const n = all.filter((d) => d.memberUid === uid && d.status === "pending").length;
    const sure = confirm(
      "Reject " +
        name +
        "?\n\nThey won't be able to log deliveries" +
        (n
          ? ", and their " +
            (n === 1 ? "waiting delivery is" : n + " waiting deliveries are") +
            " rejected"
          : "") +
        ". If this is a mistake, you can still verify them from Rejected accounts, at the bottom of this page.",
    );
    if (sure) void decideAccount(uid, () => writeRejected(uid), "Rejected " + name + ".");
  }
  function remove(d: Delivery) {
    if (
      !confirm(
        "Delete " +
          boxName(d) +
          " and its photos for good?\n\nThis can't be undone. To only take it off the public log, reject it instead.",
      )
    )
      return;
    moveOn(d);
    void act(d.id, () => writeDelete(d), { text: "Deleted " + boxName(d) + "." }).then((ok) => {
      if (!ok) comeBack(d);
    });
  }
  function writeDelete(d: Delivery) {
    const b = writeBatch(db);
    b.delete(doc(db, "deliveries", d.id));
    for (let i = 0; i < photoCount(d); i++)
      b.delete(doc(db, "deliveryPhotos", photoDocId(d.id, i)));
    return b.commit();
  }
  const setFlag = (d: Delivery, field: "photoPublic" | "tempsPublic", on: boolean) =>
    updateDoc(doc(db, "deliveries", d.id), { [field]: on, updatedAt: serverTimestamp() });
  const saveEdit = async (d: Delivery, data: DeliveryData) => {
    await updateDoc(doc(db, "deliveries", d.id), { ...data, updatedAt: serverTimestamp() });
    setNotice({ text: "Saved the changes to " + boxName(d) + "." });
  };
  /* The row to put the keyboard on once it's on screen: the next delivery
     after a decision, or the list itself when nothing is left. */
  const focusOn = useRef<string | null | undefined>(undefined);
  const focusRow = (id: string | null) => {
    focusOn.current = id;
  };
  useEffect(() => {
    const id = focusOn.current;
    if (id === undefined) return;
    focusOn.current = undefined;
    const el = (id && document.getElementById(summaryId("review", id))) || queue.current;
    if (!el) return;
    el.focus({ preventScroll: true });
    // Moving down the queue is instant: a list still folding would scroll to the wrong place.
    if (queue.current) finishFolds(queue.current);
    (el.closest("article") || el).scrollIntoView({ block: "start" });
  });

  const actions: CardActions = {
    decide,
    verify,
    rejectAccount,
    remove,
    setFlag,
    saveEdit,
    loadPhotos,
    draftOf: (d) => (drafts[d.id] !== undefined ? drafts[d.id] : d.reviewNote || ""),
    setDraft: (id, v) => setDrafts((ds) => ({ ...ds, [id]: v })),
    edit: setEditing,
    closeEdit: (id) => {
      setEditing(null);
      focusRow(id);
    },
    toggle: (id) => setOpen(open === id ? null : id),
  };

  /* ---------- the list ----------
     The search box narrows every status, and the counts follow it, so a box
     can be found from its label whichever list it's in. */
  const nameOf = (d: Delivery) => people[d.memberUid]?.name || d.memberEmail;
  const found = all.filter((d) => matchesSearch(d, nameOf(d), search));
  const rows = filter === "all" ? found : found.filter((d) => d.status === filter);
  const count = (k: Filter) =>
    k === "all" ? found.length : found.filter((d) => d.status === k).length;
  const openAt = rows.findIndex((d) => d.id === open);
  const shown = rows.slice(0, Math.max(limit, openAt + 1));
  const turnedAway = rolesState === "ok" ? rejectedMembers(all, people, rejected) : [];
  if (!hidden && loaded && open === undefined && filter === "pending" && !search && rows.length)
    setOpen(rows[0].id);
  function show(next: Filter) {
    setFilter(next);
    setLimit(PAGE);
    setOpen(next === "pending" && !search ? undefined : null);
  }

  return (
    <section id="tab-review" role="tabpanel" aria-labelledby="t-review" hidden={hidden}>
      {loaded && waiting.length ? (
        <AccountsBox
          id="newMembers"
          title="New accounts"
          people={waiting}
          saving={saving}
          a={actions}
          alert
        />
      ) : null}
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
                onClick={() => show(t.key)}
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
            placeholder="Box ID, school, fridge, person or food"
            autoComplete="off"
            spellCheck={false}
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setLimit(PAGE);
            }}
          />
        </label>
      </div>
      <div
        id="queue"
        className="d-list"
        role="group"
        aria-label="Deliveries"
        tabIndex={-1}
        ref={queue}
      >
        {loadErr ? (
          <p className="p-msg is-err">{loadErr}</p>
        ) : !loaded ? (
          <p className="p-muted p-empty">Loading deliveries…</p>
        ) : !rows.length ? (
          <div className="p-empty">
            <p className="p-muted">
              {search.trim()
                ? "Nothing " +
                  (filter === "all" ? "" : STATUS_WORD[filter] + " ") +
                  "matches “" +
                  search.trim() +
                  "”."
                : filter === "pending"
                  ? "All caught up."
                  : "No deliveries here."}
            </p>
            {search.trim() ? (
              found.length ? (
                <button type="button" className="p-link" onClick={() => show("all")}>
                  {"Show " +
                    (found.length === 1 ? "1 match" : found.length + " matches") +
                    " in All"}
                </button>
              ) : (
                <button type="button" className="p-link" onClick={() => setSearch("")}>
                  Clear the search
                </button>
              )
            ) : null}
          </div>
        ) : (
          shown.map((d) =>
            d.id === editing ? (
              <EditCard key={d.id + ":edit"} d={d} a={actions} />
            ) : (
              <ViewCard
                key={d.id}
                d={d}
                a={actions}
                name={nameOf(d)}
                open={d.id === open}
                held={!isVerified(d.memberUid)}
                gone={rejected.has(d.memberUid)}
                showStatus={filter === "all"}
                saving={saving.includes(d.id)}
              />
            ),
          )
        )}
        {shown.length < rows.length ? (
          <button type="button" className="btn-sm d-more" onClick={() => setLimit(limit + PAGE)}>
            {"Show more (" + (rows.length - shown.length) + " left)"}
          </button>
        ) : null}
      </div>
      {turnedAway.length ? (
        <AccountsBox
          id="rejectedMembers"
          title="Rejected accounts"
          people={turnedAway}
          saving={saving}
          a={actions}
        />
      ) : null}
      {/* Always on the page, so screen readers hear each new message. */}
      <div className="p-notice-wrap" role="status">
        {notice ? (
          <div className={"p-notice" + (notice.bad ? " is-bad" : "")} ref={noticeEl}>
            <span>{notice.text}</span>
            {notice.undo ? (
              <button type="button" className="btn-sm" onClick={notice.undo}>
                Undo
              </button>
            ) : null}
            <button
              type="button"
              className="p-notice-x"
              aria-label="Dismiss"
              onClick={() => setNotice(null)}
            >
              <PortalIcon name="x" />
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
