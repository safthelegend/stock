import { getApp, getApps, initializeApp, type FirebaseApp } from "firebase/app";
import { connectFirestoreEmulator, getFirestore, type Firestore } from "firebase/firestore";
import { firebaseConfig, useEmulators } from "./firebase-config";

/** The one Firebase app (created on first use). */
export function getFirebaseApp(): FirebaseApp {
  return getApps().length ? getApp() : initializeApp(firebaseConfig);
}

const connectedEmulators = new WeakSet<Firestore>();

/** Firestore for the app. */
export function getDb(): Firestore {
  const db = getFirestore(getFirebaseApp());
  if (useEmulators && !connectedEmulators.has(db)) {
    connectFirestoreEmulator(db, "127.0.0.1", 8180);
    connectedEmulators.add(db);
  }
  return db;
}
