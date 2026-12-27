"use client";

import Mascot from "@/components/site/Mascot";
import {
  errCode,
  initials,
  roleLabel,
  toMillis,
  type Delivery,
  type PortalContext,
  type Role,
  photoCount,
} from "@/lib/portal/deliveries";
import { collection, doc, onSnapshot, query, where, type QuerySnapshot } from "firebase/firestore";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import DeliveryDetails, { DeliverySummary, detailsId } from "./DeliveryDetails";
import DeliveryPhotos, { usePhotoLoader } from "./DeliveryPhotos";
import DirectionsTab, { type Trip } from "./DirectionsTab";
import HaulToday from "./HaulToday";
import LogTab, { type LogHandle } from "./LogTab";
import ReviewTab from "./ReviewTab";
import SchoolsTab from "./SchoolsTab";
import { Fold, PortalIcon, StatusPill } from "./ui";

type Tab = "log" | "schools" | "directions" | "mine" | "review";
const TABS: { id: Tab; label: string; short: string }[] = [
  { id: "log", label: "Log a delivery", short: "Log" },
  { id: "schools", label: "Schools", short: "Schools" },
  { id: "directions", label: "Directions", short: "Directions" },
  { id: "mine", label: "My deliveries", short: "Deliveries" },
  { id: "review", label: "Review", short: "Review" },
];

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
  const [school, setSchool] = useState<string | null>(null);
  const [openMine, setOpenMine] = useState<string | null>(null);
  const logTab = useRef<LogHandle>(null);
  const loadPhotos = usePhotoLoader(context.db);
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
     The tab lives in the URL (#log, #schools, #directions, #mine, #review), so the back button
     works and a link like /members#review opens straight to that tab. */
  const showTab = useCallback(
    (want: string) => {
      let id = want as Tab;
      if (!TABS.some((t) => t.id === id) || (id === "review" && !isAdmin)) id = "log";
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

  // On a narrow phone the tabs can scroll sideways, so keep the current one in view.
  useEffect(() => {
    document.getElementById("t-" + tab)?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [tab]);

  // Only admins see Review (the rules are what really stop anyone else).
  const tabs = TABS.filter((t) => t.id !== "review" || isAdmin);
  /* The arrow keys move between tabs, as screen readers announce for a tab
     list; Tab goes on into the page. */
  function onTabKey(e: React.KeyboardEvent) {
    const at = tabs.findIndex((t) => t.id === tab),
      last = tabs.length - 1;
    const to = {
      ArrowRight: at === last ? 0 : at + 1,
      ArrowLeft: at ? at - 1 : last,
      Home: 0,
      End: last,
    }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    showTab(tabs[to].id);
    document.getElementById("t-" + tabs[to].id)?.focus({ preventScroll: true });
  }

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
                  ? "Your deliveries have moved into review and show on the public delivery log."
                  : "You can log deliveries now. They're on hold, and off the public delivery log, until an admin verifies you."}
              </span>
            </div>
          </>
        ) : null}
      </div>

      <HaulToday
        context={live}
        onOpen={(id) => {
          setSchool(id);
          showTab("schools");
        }}
      />

      <div className="p-tabbar" role="tablist" aria-label="Member portal" onKeyDown={onTabKey}>
        {tabs.map((t) => {
          const count = t.id === "mine" ? rows.length : t.id === "review" ? pending : 0;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={"t-" + t.id}
              aria-controls={"tab-" + t.id}
              aria-selected={tab === t.id}
              tabIndex={tab === t.id ? 0 : -1}
              onClick={() => showTab(t.id)}
            >
              <span className="tab-long">{t.label}</span>
              <span className="tab-short">{t.short}</span>
              {count ? (
                <span className={"p-badge" + (t.id === "review" ? " is-alert" : "")}>
                  {count}
                  {t.id === "review" ? <span className="vh"> waiting</span> : null}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      <LogTab
        ref={logTab}
        context={live}
        hidden={tab !== "log"}
        loadPhotos={loadPhotos}
        onSeeMine={() => showTab("mine")}
        onDirections={(t) => {
          setAsked(t);
          showTab("directions");
        }}
      />

      <SchoolsTab context={live} hidden={tab !== "schools"} picked={school} onPick={setSchool} />

      <DirectionsTab
        hidden={tab !== "directions"}
        verified={verified || isAdmin}
        trip={trip}
        onTrip={setAsked}
        onLog={() => showTab("log")}
      />

      <section id="tab-mine" role="tabpanel" aria-labelledby="t-mine" hidden={tab !== "mine"}>
        {rows.length ? (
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
        ) : null}
        <div id="mine" className="d-list">
          {mineErr ? (
            <p className="p-msg is-err">{mineErr}</p>
          ) : !mine ? (
            <p className="p-muted p-empty">Loading your deliveries…</p>
          ) : !rows.length ? (
            <div className="p-emptystate">
              <Mascot className="p-empty-mascot" state="idle" blink />
              <h3>No deliveries yet</h3>

              <button type="button" className="btn-sm solid" onClick={() => showTab("log")}>
                Log a delivery
              </button>
            </div>
          ) : (
            rows.map((d) => (
              <article
                key={d.id}
                className={"d-card is-" + d.status + (openMine === d.id ? " is-open" : "")}
              >
                <DeliverySummary
                  list="mine"
                  d={d}
                  open={openMine === d.id}
                  onToggle={() => setOpenMine(openMine === d.id ? null : d.id)}
                  pills={
                    !verified && d.status === "pending" ? (
                      <span className="d-status s-held">On hold until you&apos;re verified</span>
                    ) : (
                      <StatusPill status={d.status} />
                    )
                  }
                />
                {d.reviewNote ? (
                  <p className="d-review">
                    <b>Reviewer: </b>
                    {d.reviewNote}
                  </p>
                ) : null}
                <Fold open={openMine === d.id}>
                  <div className="d-open" id={detailsId("mine", d.id)}>
                    <div className={"d-split" + (photoCount(d) === 1 ? " has-photo" : "")}>
                      <DeliveryDetails d={d} />
                      <DeliveryPhotos d={d} load={loadPhotos} />
                    </div>
                  </div>
                </Fold>
                {d.status === "rejected" ? (
                  <div className="p-actions">
                    <button
                      type="button"
                      className="btn-sm"
                      onClick={() => {
                        showTab("log");
                        logTab.current?.redo(d);
                      }}
                    >
                      Fix and log again
                    </button>
                  </div>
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
