import { initializeApp, getApps } from "firebase/app";
import { getDatabase, ref, onValue, off } from "firebase/database";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

function getFirebaseApp() {
  if (!firebaseConfig.apiKey || !firebaseConfig.databaseURL) return null;
  if (getApps().length > 0) return getApps()[0];
  return initializeApp(firebaseConfig);
}

export type ProgressData = {
  percent: number;
  stage: "downloading" | "encoding" | "uploading" | "done";
  updatedAt: number;
};

export function subscribeToProgress(
  projectId: number,
  onUpdate: (data: ProgressData | null) => void
): () => void {
  const app = getFirebaseApp();
  if (!app) {
    return () => {};
  }

  const db = getDatabase(app);
  const progressRef = ref(db, `progress/${projectId}`);

  onValue(progressRef, (snapshot) => {
    onUpdate(snapshot.exists() ? (snapshot.val() as ProgressData) : null);
  });

  return () => off(progressRef);
}
