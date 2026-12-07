"use client";
/* ============================================================================
   The member portal (port of portal.js gate + members.js).
   Signs people in with Google, looks up their role (roles/{uid}) and opens
   the portal: "Log a delivery", "My deliveries", and for admins "Review".
   Anyone who isn't rejected gets in; an account an admin hasn't verified
   yet logs deliveries that wait in Review, off the public log.
   ============================================================================ */
import { useEffect, useMemo, useRef, useState } from "react";
import { collection, doc, getDoc, onSnapshot, query, serverTimestamp, setDoc, where, type Firestore, type QuerySnapshot } from "firebase/firestore";
import type { User } from "firebase/auth";
import { getDb } from "@/lib/firebase";
import { getAuthLazy, type LazyAuth } from "@/lib/firebase-auth";
import Mascot from "@/components/site/Mascot";
import DeliveryDetails from "./DeliveryDetails";
import LogTab from "./LogTab";
import ReviewTab from "./ReviewTab";
import {
  errCode, fmtTime, initials, rememberMember, roleLabel, toMillis,
  type Delivery, type PortalCtx, type Role,
} from "./shared";
import { CopyButton, NO_MSG, PIcon, StatusPill, type Say } from "./ui";

type View =
  | { kind: "loading"; text: string }
  | { kind: "problem"; text: string }
  | { kind: "signin" }
  | { kind: "denied"; user: User; rejected: boolean }
  | { kind: "app" };

const Spin = ({ text }: { text: string }) => (
  <div className="auth auth-solo">
    <div className="auth-card auth-status" role="status"><span className="p-spin" /><p>{text}</p></div>
  </div>
);

export default function Portal() {
  const [view, setView] = useState<View>({ kind: "loading", text: "Loading…" });
  const [ctx, setCtx] = useState<PortalCtx | null>(null);
  const fbRef = useRef<{ fb: LazyAuth; db: Firestore } | null>(null);
  const current = useRef<User | null>(null);

  /* members/{uid}: the name and email admins verify people from. Saved the
     first time someone opens the portal. Returns false if the database
     refuses it (older firestore.rules). */
  async function saveProfile(db: Firestore, user: User) {
    const ref = doc(db, "members", user.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, { name: (user.displayName || "").slice(0, 200), email: user.email, createdAt: serverTimestamp() });
      }
      return true;
    } catch { return false; }
  }

  // Looks up the role and opens the portal if it's enough. Returns true if it opened.
  async function check(user: User, quiet: boolean): Promise<boolean> {
    const f = fbRef.current;
    if (!f) return false;
    if (!quiet) setView({ kind: "loading", text: "Checking your access…" });
    let role: Role = null;
    try {
      const snap = await getDoc(doc(f.db, "roles", user.uid));
      role = snap.exists() ? (snap.data().role as Role) : null;
    } catch { role = null; }
    if (current.current !== user) return false;   // signed out (or in as someone else) meanwhile

    const verified = role === "member" || role === "admin";
    let ok = verified;
    // Rejected by an admin: no way in, not even as unverified.
    if (role === "rejected") {
      rememberMember(false);
      if (!quiet) setView({ kind: "denied", user, rejected: true });
      return false;
    }
    /* Not verified yet: still let them in to log deliveries, which wait for
       an admin. Saving their profile doubles as the check that the database
       allows it; if it refuses (older rules), they get the "waiting for
       approval" screen instead. Verified members get a profile too, in the
       background, so admins see everyone's name. */
    if (!ok) ok = await saveProfile(f.db, user);
    else saveProfile(f.db, user);
    if (current.current !== user) return false;
    if (!ok) {
      rememberMember(false);
      if (!quiet) setView({ kind: "denied", user, rejected: false });
      return false;
    }
    rememberMember(true);
    setCtx({ db: f.db, fb: f.fb, user, role, verified });
    setView({ kind: "app" });
    return true;
  }
  const checkRef = useRef(check);
  checkRef.current = check;

  useEffect(() => {
    let cancelled = false;
    let off: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, rej) => {
      timer = setTimeout(() => rej(new Error("Firebase did not load. Check your connection and reload.")), 8000);
    });
    Promise.race([getAuthLazy(), timeout]).then((fb) => {
      clearTimeout(timer);
      if (cancelled) return;
      fbRef.current = { fb, db: getDb() };
      off = fb.onAuthStateChanged(fb.auth, async (user) => {
        current.current = user;
        setCtx(null);
        if (!user) { rememberMember(false); setView({ kind: "signin" }); return; }
        await checkRef.current(user, false);
      });
    }).catch((err: Error) => { if (!cancelled) setView({ kind: "problem", text: err.message }); });
    return () => { cancelled = true; clearTimeout(timer); if (off) off(); };
  }, []);

  const signOut = () => { const f = fbRef.current; if (f) f.fb.signOut(f.fb.auth); };

  return (
    <main id="main" className="wrap portal-main portal-wide">
      {/* Sign-in, "checking", and "waiting for approval" screens. */}
      <div id="gate" hidden={view.kind === "app"}>
        {view.kind === "loading" ? <Spin text={view.text} />
          : view.kind === "problem" ? <Problem text={view.text} />
          : view.kind === "signin" ? <SignIn getFb={() => fbRef.current?.fb || null} />
          : view.kind === "denied" ? <Denied user={view.user} rejected={view.rejected} onSignOut={signOut} recheck={() => check(view.user, true)} />
          : null}
      </div>
      <div id="app" hidden={view.kind !== "app" || !ctx}>
        {view.kind === "app" && ctx ? <App key={ctx.user.uid} ctx={ctx} onSignOut={signOut} /> : null}
      </div>
    </main>
  );
}

function Problem({ text }: { text: string }) {
  return (
    <div className="auth auth-solo">
      <div className="auth-card auth-main">
        <h1 className="auth-h">The portal didn&apos;t load</h1>
        <p className="auth-p">{text}</p>
        <div className="p-actions"><button type="button" className="btn-sm solid" onClick={() => location.reload()}>Reload</button></div>
      </div>
    </div>
  );
}

function SignIn({ getFb }: { getFb: () => LazyAuth | null }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Say>(NO_MSG);
  async function go() {
    setBusy(true);
    setMsg(NO_MSG);
    try {
      const fb = getFb() || await getAuthLazy();
      await fb.signInWithPopup(fb.auth, new fb.GoogleAuthProvider());
      // onAuthStateChanged takes it from here.
    } catch (err) {
      setBusy(false);
      const code = errCode(err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setMsg(NO_MSG);
      } else if (code === "auth/popup-blocked") {
        setMsg({ text: "Your browser blocked the sign-in window. Allow popups for this site, then try again.", kind: "err" });
      } else if (code === "auth/unauthorized-domain") {
        setMsg({ text: "This website isn't on Firebase's list of allowed domains yet. An admin needs to add it.", kind: "err" });
      } else {
        console.error(err);
        setMsg({ text: "Sign-in didn't work (" + code + "). If you used a school account, try a personal Gmail.", kind: "err" });
      }
    }
  }
  const point = (ic: "clock" | "tag" | "shield", title: string, text: string) => (
    <li><PIcon name={ic} cls="auth-ico" /><div><b>{title}</b><span>{text}</span></div></li>
  );
  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-side">
          <Mascot className="auth-mascot" state="idle" blink />
          <p className="auth-kicker">Stock The Block</p>
          <h1 className="auth-title">Member portal</h1>
          <p className="auth-lede">Where our volunteers log deliveries and follow every box from school to fridge.</p>
          <ul className="auth-points">
            {point("clock", "Log a delivery in a minute", "Pick the school and the fridge from the list, then add what was in the box.")}
            {point("tag", "Every box gets a tracking ID", "The portal assigns it, so every delivery can be traced.")}
            {point("shield", "Checked before it counts", "An admin reviews each delivery before it's added to the public numbers.")}
          </ul>
        </div>
        <div className="auth-main">
          <h2 className="auth-h">Sign in</h2>
          <p className="auth-p">Use your Google account to open the portal.</p>
          <button type="button" className="g-btn" disabled={busy} onClick={go}>
            <PIcon name="google" cls="g-logo" /><span>{busy ? "Opening Google…" : "Continue with Google"}</span>
          </button>
          <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">{msg.text}</p>
          <div className="auth-rule" />
          <p className="auth-fine"><b>First time here? </b>You can log deliveries as soon as you sign in. An admin verifies new accounts, and your deliveries are confirmed once you&apos;re verified.</p>
          <p className="auth-fine"><PIcon name="lock" cls="auth-lock" />We get your name and email from Google, never your password. Members must be 13 or older. <a href="/privacy#collect-members">Privacy Policy</a></p>
        </div>
      </div>
      <p className="auth-back"><a href="/">← Back to the public site</a></p>
    </div>
  );
}

/* Signed in, but no role yet (the database refused the profile) or
   rejected. Shows where they are in the approval, the ID an admin needs,
   and a way to check again without reloading. */
function Denied({ user, rejected, onSignOut, recheck }: { user: User; rejected: boolean; onSignOut: () => void; recheck: () => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Say>(NO_MSG);
  async function again() {
    setBusy(true);
    setMsg({ text: "Checking…", kind: "" });
    const ok = await recheck();
    if (!ok) { setBusy(false); setMsg({ text: "Not approved yet. Try again once an admin says you're in.", kind: "" }); }
  }
  const uid = (
    <div className="uid">
      <div className="uid-text"><span className="uid-l">Your member ID</span><code>{user.uid}</code></div>
      <CopyButton text={user.uid} />
    </div>
  );
  return (
    <div className="auth auth-solo">
      <div className="auth-card auth-main">
        <div className="acct">
          <span className="avatar">{initials(user)}</span>
          <div><b>{user.displayName || "Signed in"}</b><span>{user.email}</span></div>
        </div>
        {rejected ? (
          <>
            <h1 className="auth-h">This account can&apos;t use the portal</h1>
            <p className="auth-p">An admin didn&apos;t approve this account, so it can&apos;t log deliveries. If you&apos;re part of Stock The Block, ask an admin to verify you, then press Check again.</p>
            {uid}
          </>
        ) : (
          <>
            <h1 className="auth-h">You&apos;re almost in</h1>
            <p className="auth-p">An admin needs to approve your account before you can log deliveries.</p>
            <ol className="steps">
              <li className="is-done"><span className="step-dot"><PIcon name="check" /></span>Signed in with Google</li>
              <li className="is-now"><span className="step-dot" />An admin approves your account</li>
              <li><span className="step-dot" />You start logging deliveries</li>
            </ol>
            {uid}
            <p className="auth-fine">Send this ID to a Stock The Block admin. Once they&apos;ve added you, press Check again.</p>
          </>
        )}
        <div className="p-actions">
          <button type="button" className="btn-sm solid" disabled={busy} onClick={again}>Check again</button>
          <button type="button" className="btn-sm" onClick={onSignOut}>Sign out</button>
        </div>
        <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">{msg.text}</p>
      </div>
    </div>
  );
}

type Tab = "log" | "mine" | "review";

/* ---------- the signed-in portal ---------- */
function App({ ctx, onSignOut }: { ctx: PortalCtx; onSignOut: () => void }) {
  const isAdmin = ctx.role === "admin";
  const [role, setRole] = useState<Role>(ctx.role);
  const [verified, setVerified] = useState(ctx.verified);
  /* Not verified yet: a notice at the top saying what that means. It turns
     into a "you're verified" note the moment an admin verifies the account,
     and is gone on the next visit. */
  const [note, setNote] = useState<null | "waiting" | "done">(ctx.verified ? null : "waiting");
  const [tab, setTab] = useState<Tab>("log");
  const [mine, setMine] = useState<Delivery[] | null>(null);
  const [mineErr, setMineErr] = useState("");
  const [pending, setPending] = useState(0);
  const live = useMemo(() => ({ ...ctx, role, verified }), [ctx, role, verified]);
  const { db, user } = ctx;

  // Listens for this account's role to appear, i.e. an admin verifying it.
  useEffect(() => {
    if (ctx.verified) return;
    let done = false;
    return onSnapshot(doc(db, "roles", user.uid), (snap) => {
      const r = snap.exists() ? (snap.data().role as Role) : null;
      // Rejected while the portal is open: reload, and the sign-in check says so.
      if (r === "rejected") { location.reload(); return; }
      if (done || (r !== "member" && r !== "admin")) return;
      done = true;
      setVerified(true);
      setRole(r);
      setNote("done");
    }, () => {});
  }, [ctx.verified, db, user.uid]);

  /* My deliveries, live. Sorted here instead of with orderBy() in the
     query: combining where() and orderBy() on different fields needs a
     composite index, and for one member's list, sorting in the browser is free. */
  useEffect(() => onSnapshot(query(collection(db, "deliveries"), where("memberUid", "==", user.uid)), (snap: QuerySnapshot) => {
    setMineErr("");
    setMine(snap.docs
      .map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) }) as Delivery)
      .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt)));
  }, (err) => {
    console.error(err);
    setMineErr("Couldn't load your deliveries: " + errCode(err));
  }), [db, user.uid]);

  /* ---------- tabs ----------
     The tab lives in the URL (#log, #mine, #review), so the back button
     works and a link like /members#review opens straight to that tab. */
  const showTab = (want: string) => {
    let id = want as Tab;
    if (!["log", "mine", "review"].includes(id) || (id === "review" && !isAdmin)) id = "log";
    setTab(id);
    if (location.hash !== "#" + id) history.replaceState(history.state, "", "#" + id);
  };
  const showTabRef = useRef(showTab);
  showTabRef.current = showTab;
  useEffect(() => {
    showTabRef.current(location.hash.slice(1));
    const onHash = () => showTabRef.current(location.hash.slice(1));
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, []);

  const first = (user.displayName || "").split(" ")[0];
  const rows = mine || [];
  const liveRows = rows.filter((d) => d.status !== "rejected");
  const lbs = liveRows.reduce((sum, d) => sum + (Number(d.weightLbs) || 0), 0);
  const n = (x: number) => x.toLocaleString("en-US");
  const unverified = role !== "admin" && role !== "member";

  return (
    <>
      <header className="dash-head">
        <div className="dash-id">
          <span className="avatar avatar-lg" aria-hidden="true">{initials(user)}</span>
          <div className="dash-name">
            <p className="dash-kicker">Member portal</p>
            <h1 id="hello">{first ? "Hi, " + first : "Hi"}</h1>
            <p className="dash-who"><span>{user.email}</span>{" "}<span className={"role-badge" + (unverified ? " is-unverified" : "")}>{roleLabel(role)}</span></p>
          </div>
        </div>
        <button type="button" className="btn-sm" onClick={onSignOut}>Sign out</button>
      </header>

      <div id="verifyNote" className={"verify-note" + (note === "done" ? " is-done" : "")} role="status" hidden={!note}>
        {note ? (
          <>
            <PIcon name={note === "done" ? "check" : "shield"} cls="verify-ico" />
            <div className="verify-text">
              <b>{note === "done" ? "You're verified" : "Your account isn't verified yet"}</b>
              <span>{note === "done"
                ? "An admin verified your account. Your deliveries have moved into review and will show on the public delivery log."
                : "You can log deliveries now. They're on hold until an admin verifies your account, and they won't show on the public delivery log until then. Once you're verified, they're reviewed and confirmed like everyone else's."}</span>
            </div>
          </>
        ) : null}
      </div>

      <section className="dash-stats" aria-label="Your deliveries so far">
        <div className="stat"><p className="stat-n" id="stDeliveries">{n(rows.length)}</p><p className="stat-l">Deliveries logged</p></div>
        <div className="stat"><p className="stat-n" id="stLbs">{n(Math.round(lbs * 10) / 10)}</p><p className="stat-l">Pounds of food moved</p></div>
        <div className="stat"><p className="stat-n" id="stAccepted">{n(rows.filter((d) => d.status === "accepted").length)}</p><p className="stat-l">Accepted</p></div>
        <div className="stat"><p className="stat-n" id="stPending">{n(rows.filter((d) => d.status === "pending").length)}</p><p className="stat-l">Waiting for review</p></div>
      </section>

      <div className="p-tabbar" role="tablist" aria-label="Member portal">
        <button type="button" role="tab" id="t-log" aria-controls="tab-log" aria-selected={tab === "log" ? "true" : "false"} onClick={() => showTab("log")}>Log a delivery</button>
        <button type="button" role="tab" id="t-mine" aria-controls="tab-mine" aria-selected={tab === "mine" ? "true" : "false"} onClick={() => showTab("mine")}>My deliveries <span id="mineCount" className="p-badge">{rows.length ? String(rows.length) : ""}</span></button>
        {/* Only admins see Review (the rules are what really stop anyone else). */}
        <button type="button" role="tab" id="t-review" aria-controls="tab-review" aria-selected={tab === "review" ? "true" : "false"} hidden={!isAdmin} onClick={() => showTab("review")}>Review <span id="pendingCount" className="p-badge is-alert" title="Waiting for review">{pending ? String(pending) : ""}</span></button>
      </div>

      <LogTab ctx={live} hidden={tab !== "log"} onSeeMine={() => showTab("mine")} />

      <section id="tab-mine" role="tabpanel" aria-labelledby="t-mine" hidden={tab !== "mine"}>
        <div id="mine" className="d-list">
          {mineErr ? <p className="p-msg is-err">{mineErr}</p>
            : !mine ? null
            : !rows.length ? (
              <div className="p-emptystate">
                <Mascot className="p-empty-mascot" state="idle" blink />
                <h3>No deliveries yet</h3>
                <p className="p-muted">Deliveries you log show up here with their box ID and review status.</p>
                <button type="button" className="btn-sm solid" onClick={() => showTab("log")}>Log a delivery</button>
              </div>
            ) : rows.map((d) => (
              <article key={d.id} className="d-card">
                <header className="d-head">
                  {!verified && d.status === "pending" ? <span className="d-status s-held">On hold until you&apos;re verified</span> : <StatusPill status={d.status} />}
                  <span className="p-muted">{"Logged " + fmtTime(d.createdAt)}</span>
                </header>
                <DeliveryDetails d={d} />
                {d.reviewNote ? <p className="d-review"><b>Reviewer: </b>{d.reviewNote}</p> : null}
              </article>
            ))}
        </div>
      </section>

      {isAdmin ? <ReviewTab ctx={live} hidden={tab !== "review"} onPending={setPending} /> : null}
    </>
  );
}
