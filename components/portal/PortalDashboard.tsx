"use client";

import Mascot from "@/components/site/Mascot";
import {
  errCode,
  fmtTime,
  initials,
  roleLabel,
  toMillis,
  type Delivery,
  type PortalContext,
  type Role,
} from "@/lib/portal/deliveries";
import { collection, doc, onSnapshot, query, where, type QuerySnapshot } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useState } from "react";
import DeliveryDetails from "./DeliveryDetails";
import DirectionsTab, { type Trip } from "./DirectionsTab";
import LogTab from "./LogTab";
import ReviewTab from "./ReviewTab";
import { PortalIcon, StatusPill } from "./ui";

type Tab = "log" | "directions" | "mine" | "review";

/* ---------- the signed-in portal ---------- */
export default function PortalDashboard({
  context,
  onSignOut,
}: {
  context: PortalContext;
  onSignOut: () => void;
}) {
  const [role, setRole] = useState<Role>(context.role);
  const isAdmin = role === "admin";
  const [verified, setVerified] = useState(context.verified);
  /* Not verified yet: a notice at the top saying what that means. It turns
     into a "you're verified" note the moment an admin verifies the account,
     and is gone on the next visit. */
  const [note, setNote] = useState<null | "waiting" | "done">(context.verified ? null : "waiting");
  const [tab, setTab] = useState<Tab>("log");
  const [mine, setMine] = useState<Delivery[] | null>(null);
  const [mineErr, setMineErr] = useState("");
  /* Where the Directions tab goes: what was picked, or else this member's
     last trip, since most people make the same one again. */
  const [asked, setAsked] = useState<Trip | null>(null);
  const [pending, setPending] = useState(0);
  const live = useMemo(() => ({ ...context, role, verified }), [context, role, verified]);
  const { db, user } = context;

  // Listens for this account's role to appear, i.e. an admin verifying it.
  useEffect(() => {
    if (context.verified) return;
    let done = false;
    return onSnapshot(
      doc(db, "roles", user.uid),
      (snap) => {
        const r = snap.exists() ? (snap.data().role as Role) : null;
        // Rejected while the portal is open: reload, and the sign-in check says so.
        if (r === "rejected") {
          location.reload();
          return;
        }
        if (done || (r !== "member" && r !== "admin")) return;
        done = true;
        setVerified(true);
        setRole(r);
        setNote("done");
      },
      () => {},
    );
  }, [context.verified, db, user.uid]);

  /* My deliveries, live. Sorted here instead of with orderBy() in the
     query: combining where() and orderBy() on different fields needs a
     composite index, and for one member's list, sorting in the browser is free. */
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, "deliveries"), where("memberUid", "==", user.uid)),
        (snap: QuerySnapshot) => {
          setMineErr("");
          setMine(
            snap.docs
              .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }) as Delivery)
              .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)),
          );
        },
        (err) => {
          console.error(err);
          setMineErr("Couldn't load your deliveries: " + errCode(err));
        },
      ),
    [db, user.uid],
  );

  /* ---------- tabs ----------
     The tab lives in the URL (#log, #directions, #mine, #review), so the back button
     works and a link like /members#review opens straight to that tab. */
  const showTab = useCallback(
    (want: string) => {
      let id = want as Tab;
      if (!["log", "directions", "mine", "review"].includes(id) || (id === "review" && !isAdmin))
        id = "log";
      setTab(id);
      if (location.hash !== "#" + id) history.replaceState(history.state, "", "#" + id);
    },
    [isAdmin],
  );
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Synchronizes the tab with the browser URL.
    showTab(location.hash.slice(1));
    const onHash = () => showTab(location.hash.slice(1));
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, [showTab]);

  const first = (user.displayName || "").split(" ")[0];
  const rows = mine || [];
  const trip = asked || { from: rows[0]?.fromSchool || "", to: rows[0]?.toSite || "" };
  const liveRows = rows.filter((d) => d.status !== "rejected");
  const lbs = liveRows.reduce((sum, d) => sum + (Number(d.weightLbs) || 0), 0);
  const n = (x: number) => x.toLocaleString("en-US");
  const unverified = role !== "admin" && role !== "member";

  return (
    <>
      <header className="dash-head">
        <div className="dash-id">
          <span className="avatar avatar-lg" aria-hidden="true">
            {initials(user)}
          </span>
          <div className="dash-name">
            <p className="dash-kicker">Member portal</p>
            <h1 id="hello">{first ? "Hi, " + first : "Hi"}</h1>
            <p className="dash-who">
              <span>{user.email}</span>{" "}
              <span className={"role-badge" + (unverified ? " is-unverified" : "")}>
                {roleLabel(role)}
              </span>
            </p>
          </div>
        </div>
        <button type="button" className="btn-sm" onClick={onSignOut}>
          Sign out
        </button>
      </header>

      <div
        id="verifyNote"
        className={"verify-note" + (note === "done" ? " is-done" : "")}
        role="status"
        hidden={!note}
      >
        {note ? (
          <>
            <PortalIcon name={note === "done" ? "check" : "shield"} cls="verify-ico" />
            <div className="verify-text">
              <b>{note === "done" ? "You're verified" : "Your account isn't verified yet"}</b>
              <span>
                {note === "done"
                  ? "An admin verified your account. Your deliveries have moved into review and will show on the public delivery log."
                  : "You can log deliveries now. They're on hold until an admin verifies your account, and they won't show on the public delivery log until then. Once you're verified, they're reviewed and confirmed like everyone else's."}
              </span>
            </div>
          </>
        ) : null}
      </div>

      <section className="dash-stats" aria-label="Your deliveries so far">
        <div className="stat">
          <p className="stat-n" id="stDeliveries">
            {n(rows.length)}
          </p>
          <p className="stat-l">Deliveries logged</p>
        </div>
        <div className="stat">
          <p className="stat-n" id="stLbs">
            {n(Math.round(lbs * 10) / 10)}
          </p>
          <p className="stat-l">Pounds of food moved</p>
        </div>
        <div className="stat">
          <p className="stat-n" id="stAccepted">
            {n(rows.filter((d) => d.status === "accepted").length)}
          </p>
          <p className="stat-l">Accepted</p>
        </div>
        <div className="stat">
          <p className="stat-n" id="stPending">
            {n(rows.filter((d) => d.status === "pending").length)}
          </p>
          <p className="stat-l">Waiting for review</p>
        </div>
      </section>

      <div className="p-tabbar" role="tablist" aria-label="Member portal">
        <button
          type="button"
          role="tab"
          id="t-log"
          aria-controls="tab-log"
          aria-selected={tab === "log" ? "true" : "false"}
          onClick={() => showTab("log")}
        >
          Log a delivery
        </button>
        <button
          type="button"
          role="tab"
          id="t-directions"
          aria-controls="tab-directions"
          aria-selected={tab === "directions" ? "true" : "false"}
          onClick={() => showTab("directions")}
        >
          Directions
        </button>
        <button
          type="button"
          role="tab"
          id="t-mine"
          aria-controls="tab-mine"
          aria-selected={tab === "mine" ? "true" : "false"}
          onClick={() => showTab("mine")}
        >
          My deliveries{" "}
          <span id="mineCount" className="p-badge">
            {rows.length ? String(rows.length) : ""}
          </span>
        </button>
        {/* Only admins see Review (the rules are what really stop anyone else). */}
        <button
          type="button"
          role="tab"
          id="t-review"
          aria-controls="tab-review"
          aria-selected={tab === "review" ? "true" : "false"}
          hidden={!isAdmin}
          onClick={() => showTab("review")}
        >
          Review{" "}
          <span id="pendingCount" className="p-badge is-alert" title="Waiting for review">
            {pending ? String(pending) : ""}
          </span>
        </button>
      </div>

      <LogTab
        context={live}
        hidden={tab !== "log"}
        onSeeMine={() => showTab("mine")}
        onDirections={(t) => {
          setAsked(t);
          showTab("directions");
        }}
      />

      <DirectionsTab
        hidden={tab !== "directions"}
        verified={verified || isAdmin}
        trip={trip}
        onTrip={setAsked}
        onLog={() => showTab("log")}
      />

      <section id="tab-mine" role="tabpanel" aria-labelledby="t-mine" hidden={tab !== "mine"}>
        <div id="mine" className="d-list">
          {mineErr ? (
            <p className="p-msg is-err">{mineErr}</p>
          ) : !mine ? null : !rows.length ? (
            <div className="p-emptystate">
              <Mascot className="p-empty-mascot" state="idle" blink />
              <h3>No deliveries yet</h3>
              <p className="p-muted">
                Deliveries you log show up here with their box ID and review status.
              </p>
              <button type="button" className="btn-sm solid" onClick={() => showTab("log")}>
                Log a delivery
              </button>
            </div>
          ) : (
            rows.map((d) => (
              <article key={d.id} className="d-card">
                <header className="d-head">
                  {!verified && d.status === "pending" ? (
                    <span className="d-status s-held">On hold until you&apos;re verified</span>
                  ) : (
                    <StatusPill status={d.status} />
                  )}
                  <span className="p-muted">{"Logged " + fmtTime(d.createdAt)}</span>
                </header>
                <DeliveryDetails d={d} />
                {d.reviewNote ? (
                  <p className="d-review">
                    <b>Reviewer: </b>
                    {d.reviewNote}
                  </p>
                ) : null}
              </article>
            ))
          )}
        </div>
      </section>

      {isAdmin ? (
        <ReviewTab context={live} hidden={tab !== "review"} onPending={setPending} />
      ) : null}
    </>
  );
}
