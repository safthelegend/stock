/* ============================================================================
   Firebase Auth: MEMBER PORTAL / ADMIN ONLY. Never import this from a public
   page (it would put the auth SDK in that page's bundle). Even in the
   portal, prefer getAuthLazy(), which loads the SDK with a dynamic import
   the first time it is needed.

     const { auth, onAuthStateChanged, signInWithEmailAndPassword, signOut,
             sendPasswordResetEmail, GoogleAuthProvider, signInWithPopup } =
       await getAuthLazy();
   ============================================================================ */
import { getFirebaseApp } from "./firebase";

export async function getAuthLazy() {
  const a = await import("firebase/auth");
  return {
    auth: a.getAuth(getFirebaseApp()),
    onAuthStateChanged: a.onAuthStateChanged,
    signInWithEmailAndPassword: a.signInWithEmailAndPassword,
    sendPasswordResetEmail: a.sendPasswordResetEmail,
    signOut: a.signOut,
    GoogleAuthProvider: a.GoogleAuthProvider,
    signInWithPopup: a.signInWithPopup,
  };
}
export type LazyAuth = Awaited<ReturnType<typeof getAuthLazy>>;
