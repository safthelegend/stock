"use client";

import { getDb } from "@/lib/firebase";
import { getAuthLazy, type LazyAuth } from "@/lib/firebase-auth";
import { rememberMember } from "@/lib/memberHint";
import { type PortalContext, type Role } from "@/lib/portal/deliveries";
import type { PortalView } from "@/lib/portal/session";
import type { User } from "firebase/auth";
import { doc, getDoc, serverTimestamp, setDoc, type Firestore } from "firebase/firestore";
import { useCallback, useEffect, useRef, useState } from "react";

export function usePortalSession() {
  const [view, setView] = useState<PortalView>({ kind: "loading", text: "Loading…" });
  const [context, setCtx] = useState<PortalContext | null>(null);
  const firebaseRef = useRef<{ authClient: LazyAuth; db: Firestore } | null>(null);
  const current = useRef<User | null>(null);

  /* members/{uid}: the name and email admins verify people from. Saved the
     first time someone opens the portal. Returns false if the database
     refuses it (older firestore.rules). */
  async function saveProfile(db: Firestore, user: User) {
    const ref = doc(db, "members", user.uid);
    try {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          name: (user.displayName || "").slice(0, 200),
          email: user.email,
          createdAt: serverTimestamp(),
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  // Looks up the role and opens the portal if it's enough. Returns true if it opened.
  const check = useCallback(async (user: User, quiet: boolean): Promise<boolean> => {
    const services = firebaseRef.current;
    if (!services) return false;
    if (!quiet) setView({ kind: "loading", text: "Checking your access…" });
    let role: Role = null;
    try {
      const snap = await getDoc(doc(services.db, "roles", user.uid));
      role = snap.exists() ? (snap.data().role as Role) : null;
    } catch {
      role = null;
    }
    if (current.current !== user) return false; // signed out (or in as someone else) meanwhile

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
    if (!ok) ok = await saveProfile(services.db, user);
    else void saveProfile(services.db, user);
    if (current.current !== user) return false;
    if (!ok) {
      rememberMember(false);
      if (!quiet) setView({ kind: "denied", user, rejected: false });
      return false;
    }
    rememberMember(true);
    setCtx({ db: services.db, authClient: services.authClient, user, role, verified });
    setView({ kind: "app" });
    return true;
  }, []);

  useEffect(() => {
    let cancelled = false;
    let off: (() => void) | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, rej) => {
      timer = setTimeout(
        () => rej(new Error("Firebase did not load. Check your connection and reload.")),
        8000,
      );
    });
    Promise.race([getAuthLazy(), timeout])
      .then((authClient) => {
        clearTimeout(timer);
        if (cancelled) return;
        firebaseRef.current = { authClient, db: getDb() };
        off = authClient.onAuthStateChanged(authClient.auth, async (user) => {
          current.current = user;
          setCtx(null);
          if (!user) {
            rememberMember(false);
            setView({ kind: "signin" });
            return;
          }
          await check(user, false);
        });
      })
      .catch((err: Error) => {
        if (!cancelled) setView({ kind: "problem", text: err.message });
      });
    return () => {
      cancelled = true;
      current.current = null;
      clearTimeout(timer);
      if (off) off();
    };
  }, [check]);

  const signOut = () => {
    const services = firebaseRef.current;
    if (services) services.authClient.signOut(services.authClient.auth);
  };

  return { view, context, check, signOut, getAuth: () => firebaseRef.current?.authClient || null };
}
