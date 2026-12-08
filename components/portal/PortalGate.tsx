"use client";

import Mascot from "@/components/site/Mascot";
import { getAuthLazy, type LazyAuth } from "@/lib/firebase-auth";
import { errCode, initials } from "@/lib/portal/deliveries";
import type { User } from "firebase/auth";
import Link from "next/link";
import { useState } from "react";
import { CopyButton, EMPTY_STATUS_MESSAGE, PortalIcon, type StatusMessage } from "./ui";

export const Spin = ({ text }: { text: string }) => (
  <div className="auth auth-solo">
    <div className="auth-card auth-status" role="status">
      <span className="p-spin" />
      <p>{text}</p>
    </div>
  </div>
);

export function Problem({ text }: { text: string }) {
  return (
    <div className="auth auth-solo">
      <div className="auth-card auth-main">
        <h1 className="auth-h">The portal didn&apos;t load</h1>
        <p className="auth-p">{text}</p>
        <div className="p-actions">
          <button type="button" className="btn-sm solid" onClick={() => location.reload()}>
            Reload
          </button>
        </div>
      </div>
    </div>
  );
}

export function SignIn({ getFb }: { getFb: () => LazyAuth | null }) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<StatusMessage>(EMPTY_STATUS_MESSAGE);
  async function go() {
    setBusy(true);
    setMsg(EMPTY_STATUS_MESSAGE);
    try {
      const authClient = getFb() || (await getAuthLazy());
      await authClient.signInWithPopup(authClient.auth, new authClient.GoogleAuthProvider());
      // onAuthStateChanged takes it from here.
    } catch (err) {
      setBusy(false);
      const code = errCode(err);
      if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
        setMsg(EMPTY_STATUS_MESSAGE);
      } else if (code === "auth/popup-blocked") {
        setMsg({
          text: "Your browser blocked the sign-in window. Allow popups for this site, then try again.",
          kind: "err",
        });
      } else if (code === "auth/unauthorized-domain") {
        setMsg({
          text: "This website isn't on Firebase's list of allowed domains yet. An admin needs to add it.",
          kind: "err",
        });
      } else {
        console.error(err);
        setMsg({
          text:
            "Sign-in didn't work (" +
            code +
            "). If you used a school account, try a personal Gmail.",
          kind: "err",
        });
      }
    }
  }
  const point = (ic: "clock" | "tag" | "shield", title: string, text: string) => (
    <li>
      <PortalIcon name={ic} cls="auth-ico" />
      <div>
        <b>{title}</b>
        <span>{text}</span>
      </div>
    </li>
  );
  return (
    <div className="auth">
      <div className="auth-card">
        <div className="auth-side">
          <Mascot className="auth-mascot" state="idle" blink />
          <p className="auth-kicker">Stock The Block</p>
          <h1 className="auth-title">Member portal</h1>
          <p className="auth-lede">
            Where our volunteers log deliveries and follow every box from school to fridge.
          </p>
          <ul className="auth-points">
            {point(
              "clock",
              "Log a delivery in a minute",
              "Pick the school and the fridge from the list, then add what was in the box.",
            )}
            {point(
              "tag",
              "Every box gets a tracking ID",
              "The portal assigns it, so every delivery can be traced.",
            )}
            {point(
              "shield",
              "Checked before it counts",
              "An admin reviews each delivery before it's added to the public numbers.",
            )}
          </ul>
        </div>
        <div className="auth-main">
          <h2 className="auth-h">Sign in</h2>
          <p className="auth-p">Use your Google account to open the portal.</p>
          <button type="button" className="g-btn" disabled={busy} onClick={go}>
            <PortalIcon name="google" cls="g-logo" />
            <span>{busy ? "Opening Google…" : "Continue with Google"}</span>
          </button>
          <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">
            {msg.text}
          </p>
          <div className="auth-rule" />
          <p className="auth-fine">
            <b>First time here? </b>You can log deliveries as soon as you sign in. An admin verifies
            new accounts, and your deliveries are confirmed once you&apos;re verified.
          </p>
          <p className="auth-fine">
            <PortalIcon name="lock" cls="auth-lock" />
            We get your name and email from Google, never your password. Members must be 13 or
            older. <a href="/privacy#collect-members">Privacy Policy</a>
          </p>
        </div>
      </div>
      <p className="auth-back">
        <Link href="/">← Back to the public site</Link>
      </p>
    </div>
  );
}

/* Signed in, but no role yet (the database refused the profile) or
   rejected. Shows where they are in the approval, the ID an admin needs,
   and a way to check again without reloading. */
export function Denied({
  user,
  rejected,
  onSignOut,
  recheck,
}: {
  user: User;
  rejected: boolean;
  onSignOut: () => void;
  recheck: () => Promise<boolean>;
}) {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<StatusMessage>(EMPTY_STATUS_MESSAGE);
  async function again() {
    setBusy(true);
    setMsg({ text: "Checking…", kind: "" });
    const ok = await recheck();
    if (!ok) {
      setBusy(false);
      setMsg({ text: "Not approved yet. Try again once an admin says you're in.", kind: "" });
    }
  }
  const uid = (
    <div className="uid">
      <div className="uid-text">
        <span className="uid-l">Your member ID</span>
        <code>{user.uid}</code>
      </div>
      <CopyButton text={user.uid} />
    </div>
  );
  return (
    <div className="auth auth-solo">
      <div className="auth-card auth-main">
        <div className="acct">
          <span className="avatar">{initials(user)}</span>
          <div>
            <b>{user.displayName || "Signed in"}</b>
            <span>{user.email}</span>
          </div>
        </div>
        {rejected ? (
          <>
            <h1 className="auth-h">This account can&apos;t use the portal</h1>
            <p className="auth-p">
              An admin didn&apos;t approve this account, so it can&apos;t log deliveries. If
              you&apos;re part of Stock The Block, ask an admin to verify you, then press Check
              again.
            </p>
            {uid}
          </>
        ) : (
          <>
            <h1 className="auth-h">You&apos;re almost in</h1>
            <p className="auth-p">
              An admin needs to approve your account before you can log deliveries.
            </p>
            <ol className="steps">
              <li className="is-done">
                <span className="step-dot">
                  <PortalIcon name="check" />
                </span>
                Signed in with Google
              </li>
              <li className="is-now">
                <span className="step-dot" />
                An admin approves your account
              </li>
              <li>
                <span className="step-dot" />
                You start logging deliveries
              </li>
            </ol>
            {uid}
            <p className="auth-fine">
              Send this ID to a Stock The Block admin. Once they&apos;ve added you, press Check
              again.
            </p>
          </>
        )}
        <div className="p-actions">
          <button type="button" className="btn-sm solid" disabled={busy} onClick={again}>
            Check again
          </button>
          <button type="button" className="btn-sm" onClick={onSignOut}>
            Sign out
          </button>
        </div>
        <p className={"p-msg" + (msg.kind ? " is-" + msg.kind : "")} role="status">
          {msg.text}
        </p>
      </div>
    </div>
  );
}
