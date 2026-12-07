/* ============================================================================
   Firebase (port of public/assets/firebase-init.js). Firestore only.
   Auth lives in lib/firebase-auth.ts and is imported ONLY by the member
   portal / admin, so public pages never bundle or load the auth SDK and never
   store sign-in state (the footer's privacy note depends on that).
   No Analytics, on purpose: the footer promises no trackers.

   Client-only: import from "use client" components, and call getDb() inside
   effects/handlers (never during render or at module top level of a page).
   Import Firestore functions straight from "firebase/firestore":
     import { collection, onSnapshot, query, orderBy } from "firebase/firestore";
     import { getDb } from "@/lib/firebase";
     useEffect(() => onSnapshot(collection(getDb(), "publicLog"), (snap) => ...), []);
   ============================================================================ */
import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { getFirestore, type Firestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyCPqXATeb7eYyphPoyAw6ujskAcYJHPgmY",
  authDomain: "stock-the-block.firebaseapp.com",
  projectId: "stock-the-block",
  storageBucket: "stock-the-block.firebasestorage.app",
  messagingSenderId: "861067109567",
  appId: "1:861067109567:web:d0919639fd44819fad920a",
};

/** The one Firebase app (created on first use). */
export function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

/** Firestore for the app. */
export function getDb(): Firestore {
  return getFirestore(getFirebaseApp());
}
