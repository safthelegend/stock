import { getFirebaseApp } from "./firebase";
import { useEmulators } from "./firebase-config";

export async function getAuthLazy() {
  const a = await import("firebase/auth");
  const auth = a.getAuth(getFirebaseApp());
  if (useEmulators && !auth.emulatorConfig) {
    a.connectAuthEmulator(auth, "http://127.0.0.1:9189", { disableWarnings: true });
  }
  return {
    auth,
    onAuthStateChanged: a.onAuthStateChanged,
    signOut: a.signOut,
    GoogleAuthProvider: a.GoogleAuthProvider,
    signInWithPopup: a.signInWithPopup,
  };
}
export type LazyAuth = Awaited<ReturnType<typeof getAuthLazy>>;
