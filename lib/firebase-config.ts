export const useEmulators = process.env.NEXT_PUBLIC_USE_EMULATORS === "true";
export const firebaseConfig = {
  apiKey: "AIzaSyCPqXATeb7eYyphPoyAw6ujskAcYJHPgmY",
  authDomain: "stock-the-block.firebaseapp.com",
  projectId: useEmulators ? "demo-stock-the-block" : "stock-the-block",
  storageBucket: "stock-the-block.firebasestorage.app",
  messagingSenderId: "861067109567",
  appId: "1:861067109567:web:d0919639fd44819fad920a",
};

export const firestoreRestBase = useEmulators
  ? "http://127.0.0.1:8180/v1/projects/demo-stock-the-block/databases/(default)/documents"
  : "https://firestore.googleapis.com/v1/projects/stock-the-block/databases/(default)/documents";
