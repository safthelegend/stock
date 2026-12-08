"use client";

import CardboardBox, { type CardboardBoxHandle } from "@/components/site/CardboardBox";
import { CONTACT_EMAIL, FORM_MAIL_TO, JOIN_LIMITS, JOIN_ROLES } from "@/lib/data/workWithUs";
import { useEmulators } from "@/lib/firebase-config";
import { useEffect, useRef, useState, type FormEvent } from "react";

// Either saved contact data or delivered email is enough to show confirmation.
interface Payload {
  name: string;
  email: string;
  role: string;
  org: string;
  message: string;
}

async function saveIt(p: Payload): Promise<void> {
  const [{ addDoc, collection, serverTimestamp }, { getDb }] = await Promise.all([
    import("firebase/firestore"),
    import("@/lib/firebase"),
  ]);
  await addDoc(collection(getDb(), "contactSubmissions"), { createdAt: serverTimestamp(), ...p });
}

async function emailIt(p: Payload): Promise<void> {
  if (useEmulators) return;
  const r = await fetch("https://formsubmit.co/ajax/" + FORM_MAIL_TO, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      _subject: "Website message from " + p.name + " (" + p.role + ")",
      _template: "table",
      Name: p.name,
      email: p.email,
      Role: p.role,
      "School or organization": p.org || "—",
      Message: p.message || "—",
    }),
  });
  const j = await r.json();
  if (String(j.success) !== "true") throw new Error(j.message || "Email not sent");
}

export default function JoinForm({ privacyLink }: { privacyLink: React.ReactNode }) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [failed, setFailed] = useState(false);
  const loadedAt = useRef(0);
  const box = useRef<CardboardBoxHandle>(null);
  const alive = useRef(true);

  useEffect(() => {
    loadedAt.current = Date.now();
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  useEffect(() => {
    if (state === "done") box.current?.burst(2600);
  }, [state]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFailed(false);
    const f = e.currentTarget.elements as unknown as Record<string, HTMLInputElement>;
    if (f.website.value || Date.now() - loadedAt.current < 3000) {
      setState("done");
      return;
    }
    const payload: Payload = {
      name: f.name.value.trim(),
      email: f.email.value.trim(),
      role: f.role.value,
      org: f.org.value.trim(),
      message: f.message.value.trim(),
    };
    setState("sending");
    Promise.allSettled([saveIt(payload), emailIt(payload)]).then(([saved, mailed]) => {
      if (mailed.status === "rejected") console.warn("Contact form email not sent:", mailed.reason);
      if (!alive.current) return;
      if (saved.status === "fulfilled" || (!useEmulators && mailed.status === "fulfilled")) {
        setState("done");
        return;
      }
      setState("idle");
      setFailed(true);
    });
  }

  return (
    <div className="join-wrap">
      <div id="formWrap">
        {state === "done" ? (
          <div className="done-card">
            <h3 style={{ fontSize: "19px", fontWeight: 600, margin: 0, color: "var(--brand)" }}>
              Logged. We’ll be in touch.
            </h3>
            <p
              style={{ fontSize: "14px", color: "var(--text)", margin: "8px 0 0", lineHeight: 1.6 }}
            >
              Thanks, expect a reply within a few school days.
            </p>
          </div>
        ) : (
          <form className="join" id="joinForm" onSubmit={onSubmit}>
            <label className="fld">
              <span>Name</span>{" "}
              <input
                data-ff=""
                name="name"
                required
                type="text"
                maxLength={JOIN_LIMITS.name}
                placeholder="Name"
              />
            </label>
            <label className="fld">
              <span>Email</span>{" "}
              <input
                data-ff=""
                name="email"
                required
                type="email"
                maxLength={JOIN_LIMITS.email}
                placeholder="Email"
              />
            </label>
            <label className="fld span2">
              <span>Your role</span>{" "}
              <select data-ff="" name="role">
                {JOIN_ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
            </label>
            <label className="fld span2">
              <span>School or organization</span>{" "}
              <input
                data-ff=""
                name="org"
                type="text"
                maxLength={JOIN_LIMITS.org}
                placeholder="School or organization"
              />
            </label>
            <label className="fld span2">
              <span>Message</span>{" "}
              <textarea
                data-ff=""
                name="message"
                maxLength={JOIN_LIMITS.message}
                placeholder="Anything we should know?"
                rows={3}
              ></textarea>
            </label>
            <div className="hp" aria-hidden="true">
              <label>
                Leave this empty{" "}
                <input name="website" type="text" tabIndex={-1} autoComplete="off" />
              </label>
            </div>
            <button data-ff="" data-ffb="" type="submit" disabled={state === "sending"}>
              {state === "sending" ? "Sending…" : "Get in touch"}
            </button>
            <p
              className="join-notice"
              style={{
                gridColumn: "1 / -1",
                fontSize: "13px",
                lineHeight: 1.55,
                color: "var(--text-secondary)",
                margin: "2px 0 0",
              }}
            >
              We use what you send only to reply to you. See our {privacyLink}. Under 13? Please ask
              a parent, guardian or teacher to contact us for you.
            </p>
            <p
              id="joinFormError"
              hidden={!failed}
              role="alert"
              style={{
                gridColumn: "1 / -1",
                color: "var(--accent-text)",
                fontSize: "14px",
                margin: "4px 0 0",
                lineHeight: 1.5,
              }}
            >
              Something went wrong sending this. Try again in a moment, or email{" "}
              <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>.
            </p>
          </form>
        )}
      </div>
      <div className="join-foot">
        <CardboardBox ref={box} className="join-box" id="joinBox" aria-hidden="true" />
        <p>
          Rather email? <a href={"mailto:" + CONTACT_EMAIL}>{CONTACT_EMAIL}</a>
        </p>
      </div>
    </div>
  );
}
